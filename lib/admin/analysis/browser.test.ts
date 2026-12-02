import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { capturePage, createCapturePage } from "./browser";

const hasBrowser = Boolean(process.env.CHROMIUM_PATH);

const PAGES: Record<string, string> = {
  "/simple": `<!doctype html><html><head><title>Salon Martine</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
    <body><h1>Salon Martine</h1><p>Nos horaires : du lundi au samedi.</p>
    <img src="/pixel.png" width="320" height="160"><img src="/pixel.png" width="40" height="40"><footer>© 2014</footer></body></html>`,
  "/framed": `<!doctype html><html><head><title>Cadre</title></head><body><p>Bonjour</p><iframe src="/to-blocked"></iframe></body></html>`,
  "/wide": `<!doctype html><html><head><title>Large</title></head><body><div style="width:1200px;height:50px;background:#ccc">large</div></body></html>`,
};
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

describe.skipIf(!hasBrowser)("capturePage (real Chromium)", () => {
  let server: Server;
  let base: string;
  const hits: Record<string, number> = {};
  const capture = createCapturePage({ allowPrivateHosts: true });

  beforeAll(async () => {
    server = createServer((req, res) => {
      const path = req.url ?? "/";
      hits[path] = (hits[path] ?? 0) + 1;
      if (path === "/pixel.png") return res.writeHead(200, { "content-type": "image/png" }).end(PIXEL);
      if (path === "/down") return res.writeHead(503, { "content-type": "text/html" }).end("<h1>Service Unavailable</h1>");
      if (path === "/redirect") return res.writeHead(302, { location: "/simple" }).end();
      if (path === "/to-blocked") return res.writeHead(302, { location: `http://127.0.0.2:${(server.address() as AddressInfo).port}/secret` }).end();
      if (path === "/secret") return res.writeHead(200, { "content-type": "text/html" }).end("<h1>Interne</h1>");
      const html = PAGES[path];
      if (!html) return res.writeHead(404).end("not found");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
    });
    await new Promise<void>((resolve) => server.listen(0, "0.0.0.0", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("captures a simple page at both sizes with its facts", async () => {
    const result = await capture(`${base}/simple`);
    if (!result.ok) throw new Error(`capture failed: ${result.reason} ${result.detail}`);
    expect(result.finalUrl).toBe(`${base}/simple`);
    for (const shot of Object.values(result.screenshots)) {
      expect(shot.byteLength).toBeGreaterThan(1000);
      expect([shot[0], shot[1]]).toEqual([0xff, 0xd8]); // JPEG
    }
    expect(Object.keys(result.screenshots).sort()).toEqual(["desktopFull", "desktopTop", "mobileFull", "mobileTop"]);
    expect(result.facts).toMatchObject({ imageCount: 2, largeImageCount: 1, hasViewportMeta: true, mobileHorizontalOverflow: false, copyrightYear: 2014, title: "Salon Martine", https: false });
    expect(result.visibleText).toContain("Nos horaires");
  }, 60_000);

  it("notices a page too wide for a phone", async () => {
    const result = await capture(`${base}/wide`);
    if (!result.ok) throw new Error(`capture failed: ${result.reason}`);
    expect(result.facts.mobileHorizontalOverflow).toBe(true);
    expect(result.facts.hasViewportMeta).toBe(false);
  }, 60_000);

  it("reports the address it ended on after a redirect", async () => {
    const result = await capture(`${base}/redirect`);
    expect(result.ok && result.finalUrl).toBe(`${base}/simple`);
  }, 60_000);

  it("tries twice before calling a server error a breakage", async () => {
    const result = await capture(`${base}/down`);
    expect(result).toMatchObject({ ok: false, reason: "http5xx" });
    expect(hits["/down"]).toBe(2);
  }, 60_000);

  it("refuses local and private addresses", async () => {
    const before = hits["/simple"] ?? 0;
    expect(await capturePage(`${base}/simple`)).toMatchObject({ ok: false, reason: "other" });
    expect(await capturePage("http://localhost:3000/")).toMatchObject({ ok: false, reason: "other" });
    expect(await capturePage("http://192.168.1.10/")).toMatchObject({ ok: false, reason: "other" });
    expect(await capturePage("http://169.254.169.254/latest/meta-data")).toMatchObject({ ok: false, reason: "other" });
    expect(hits["/simple"] ?? 0).toBe(before);
  });

  it("reads nothing from a private address reached by redirect", async () => {
    // The test server answers on 127.0.0.1 (allowed here) and on 127.0.0.2 (blocked here).
    const guarded = createCapturePage({ isBlockedHost: (host) => host === "127.0.0.2" });
    expect(await guarded(`${base}/to-blocked`)).toEqual({ ok: false, reason: "other", detail: "Redirection vers une adresse privée refusée.", finalUrl: null });
  }, 60_000);

  it("reads nothing from a private address shown in a frame by redirect", async () => {
    const guarded = createCapturePage({ isBlockedHost: (host) => host === "127.0.0.2" });
    expect(await guarded(`${base}/framed`)).toMatchObject({ ok: false, reason: "other", detail: "Redirection vers une adresse privée refusée." });
  }, 60_000);

  it("refuses anything that is not http or https", async () => {
    expect(await capturePage("file:///etc/passwd")).toMatchObject({ ok: false, reason: "other" });
    expect(await capturePage("javascript:alert(1)")).toMatchObject({ ok: false, reason: "other" });
    expect(await capturePage("pas une url")).toMatchObject({ ok: false, reason: "other" });
  });
});
