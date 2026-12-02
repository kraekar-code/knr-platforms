import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "../db/client";
import { createTestDb } from "../db/test-db";
import { handleLogin } from "./login";
import { hashPassword } from "./password";
import { verifySessionToken } from "./session";

const post = (body: unknown, ip = "9.9.9.9") =>
  new Request("https://knrplatforms.com/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("POST /api/admin/login", () => {
  let db: Db;
  beforeEach(async () => {
    db = await createTestDb();
    vi.stubEnv("SESSION_SECRET", "a-test-secret-of-at-least-32-characters!");
    vi.stubEnv("ADMIN_EMAIL", "owner@example.fr");
    vi.stubEnv("ADMIN_PASSWORD_HASH", hashPassword("s3cret-pass"));
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sets a session cookie for the right credentials", async () => {
    const res = await handleLogin(post({ email: "owner@example.fr", password: "s3cret-pass" }), db);
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("knr_admin=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain(`Max-Age=${7 * 24 * 3600}`);
    const token = /knr_admin=([^;]+)/.exec(cookie)?.[1];
    expect(await verifySessionToken(token)).toEqual({ email: "owner@example.fr" });
  });

  it("answers the same way for a wrong email and a wrong password", async () => {
    const a = await handleLogin(post({ email: "owner@example.fr", password: "nope" }), db);
    const b = await handleLogin(post({ email: "other@example.fr", password: "s3cret-pass" }), db);
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.headers.get("set-cookie")).toBeNull();
    const bodyA = await a.text();
    expect(bodyA).toBe(await b.text());
    expect(JSON.parse(bodyA)).toEqual({ error: "Identifiants incorrects." });
  });

  it("blocks the sixth failed attempt from one IP, even with the right password", async () => {
    for (let i = 0; i < 5; i++) await handleLogin(post({ email: "owner@example.fr", password: "nope" }), db);
    const res = await handleLogin(post({ email: "owner@example.fr", password: "s3cret-pass" }), db);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "Trop de tentatives. Réessayez dans quelques minutes." });
    const other = await handleLogin(post({ email: "owner@example.fr", password: "s3cret-pass" }, "8.8.8.8"), db);
    expect(other.status).toBe(200);
  });

  it("holds the limit against attempts sent all at once", async () => {
    const answers = await Promise.all(Array.from({ length: 30 }, () => handleLogin(post({ email: "owner@example.fr", password: "wrong" }), db)));
    expect(answers.filter((res) => res.status === 401).length).toBeLessThanOrEqual(5);
  });

  it("does not let blocked attempts extend the lockout", async () => {
    const t0 = new Date("2026-12-02T10:00:00Z");
    for (let i = 0; i < 8; i += 1) await handleLogin(post({ email: "owner@example.fr", password: "wrong" }), db, new Date(t0.getTime() + i * 60_000));
    const later = new Date(t0.getTime() + 20 * 60_000); // the five counted failures are now older than the window
    expect((await handleLogin(post({ email: "owner@example.fr", password: "s3cret-pass" }), db, later)).status).toBe(200);
  });

  it("treats a malformed body as wrong credentials", async () => {
    expect((await handleLogin(post("not json"), db)).status).toBe(401);
    expect((await handleLogin(post({ email: 3 }), db)).status).toBe(401);
  });
});
