import { describe, expect, it } from "vitest";
import { CAPTURE_NAMES, isCaptureName, memoryStore } from "./storage";
import type { Screenshots } from "./types";

const shots: Screenshots = {
  desktopTop: new Uint8Array([1, 2, 3]), desktopFull: new Uint8Array([4, 5]),
  mobileTop: new Uint8Array([6]), mobileFull: new Uint8Array([7, 8, 9, 10]),
};

describe("memoryStore", () => {
  it("returns the same bytes as JPEG for every capture", async () => {
    const store = memoryStore();
    const keys = await store.save("an-1", shots);
    for (const name of CAPTURE_NAMES) {
      const found = await store.read(keys[name]);
      expect(found?.contentType).toBe("image/jpeg");
      expect(found?.body).toEqual(shots[name]);
    }
  });

  it("returns null for an unknown key", async () => {
    expect(await memoryStore().read("captures/an-1/desktopTop.jpg")).toBeNull();
  });

  it("builds keys that hold the analysis id and cannot be guessed from the name", async () => {
    const store = memoryStore();
    const first = await store.save("an-1", shots);
    const second = await store.save("an-1", shots);
    expect(first.desktopTop).toContain("an-1");
    expect(first.desktopTop).not.toBe(second.desktopTop);
    expect(first.desktopTop).toMatch(/desktopTop-[A-Za-z0-9_-]{16,}\.jpg$/);
  });
});

describe("isCaptureName", () => {
  it("accepts the four capture names only", () => {
    expect(CAPTURE_NAMES.every(isCaptureName)).toBe(true);
    expect(isCaptureName("../secret")).toBe(false);
  });
});
