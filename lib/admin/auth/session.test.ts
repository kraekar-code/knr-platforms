import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, unauthorizedResponse, verifySessionToken } from "./session";

describe("session token", () => {
  beforeEach(() => vi.stubEnv("SESSION_SECRET", "a-test-secret-of-at-least-32-characters!"));
  afterEach(() => vi.unstubAllEnvs());

  it("is valid for seven days", async () => {
    const t = await createSessionToken("a@b.fr", new Date("2026-12-02T00:00:00Z"));
    expect(await verifySessionToken(t, new Date("2026-12-08T23:00:00Z"))).toEqual({ email: "a@b.fr" });
    expect(await verifySessionToken(t, new Date("2026-12-09T00:00:01Z"))).toBeNull();
  });
  it("rejects a tampered or missing token", async () => {
    const t = await createSessionToken("a@b.fr");
    expect(await verifySessionToken(t.slice(0, -2) + (t.endsWith("xx") ? "yy" : "xx"))).toBeNull();
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("")).toBeNull();
    expect(await verifySessionToken("not.a.jwt")).toBeNull();
  });
  it("rejects a token signed with another secret", async () => {
    const t = await createSessionToken("a@b.fr");
    vi.stubEnv("SESSION_SECRET", "another-secret-of-at-least-32-characters");
    expect(await verifySessionToken(t)).toBeNull();
  });
  it("refuses to sign with a missing or short secret", async () => {
    vi.stubEnv("SESSION_SECRET", "short");
    await expect(createSessionToken("a@b.fr")).rejects.toThrow();
    expect(await verifySessionToken("anything")).toBeNull();
  });
});

describe("unauthorizedResponse", () => {
  it("is a 401 JSON body", async () => {
    const res = unauthorizedResponse();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthorized", message: "Votre session a expiré. Reconnectez-vous." });
  });
});
