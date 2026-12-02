import { randomBytes } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import type { Screenshots } from "./types";

export const CAPTURE_NAMES = ["desktopTop", "desktopFull", "mobileTop", "mobileFull"] as const;
export type CaptureName = (typeof CAPTURE_NAMES)[number];

export function isCaptureName(value: string): value is CaptureName {
  return (CAPTURE_NAMES as readonly string[]).includes(value);
}

export type CaptureStore = {
  /** Stores the four captures of an analysis and returns their storage keys. */
  save(analysisId: string, shots: Screenshots): Promise<Record<CaptureName, string>>;
  read(key: string): Promise<{ body: ReadableStream | Uint8Array; contentType: string } | null>;
  remove(keys: string[]): Promise<void>;
};

const CONTENT_TYPE = "image/jpeg";

/** Keys carry a random part so that knowing an analysis id is not enough to name its files. */
function captureKey(analysisId: string, name: CaptureName): string {
  return `captures/${analysisId}/${name}-${randomBytes(16).toString("base64url")}.jpg`;
}

async function saveWith(
  analysisId: string,
  shots: Screenshots,
  write: (key: string, bytes: Uint8Array) => Promise<void>,
): Promise<Record<CaptureName, string>> {
  const entries = await Promise.all(
    CAPTURE_NAMES.map(async (name) => {
      const key = captureKey(analysisId, name);
      await write(key, shots[name]);
      return [name, key] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<CaptureName, string>;
}

/** Private Vercel Blob store: files are readable only with the server-side token. */
export const blobStore: CaptureStore = {
  save: (analysisId, shots) =>
    saveWith(analysisId, shots, async (key, bytes) => {
      await put(key, Buffer.from(bytes), { access: "private", contentType: CONTENT_TYPE, addRandomSuffix: false });
    }),
  async read(key) {
    const found = await get(key, { access: "private" });
    if (!found || found.statusCode !== 200) return null;
    return { body: found.stream, contentType: found.blob.contentType };
  },
  async remove(keys) {
    if (keys.length > 0) await del(keys);
  },
};

export function memoryStore(): CaptureStore {
  const files = new Map<string, Uint8Array>();
  return {
    save: (analysisId, shots) => saveWith(analysisId, shots, async (key, bytes) => void files.set(key, bytes)),
    async read(key) {
      const body = files.get(key);
      return body ? { body, contentType: CONTENT_TYPE } : null;
    },
    async remove(keys) {
      for (const key of keys) files.delete(key);
    },
  };
}
