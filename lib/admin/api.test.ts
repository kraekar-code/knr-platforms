import { describe, expect, it } from "vitest";
import { z } from "zod";
import { adminRoute } from "./api";
import { AdminError } from "./errors";

const req = () => new Request("https://knrplatforms.com/api/admin/x");
const ctx = { params: Promise.resolve({}) };
const signedIn = { getSession: async () => ({ email: "a@b.fr" }) };
const signedOut = { getSession: async () => null };

describe("adminRoute", () => {
  it("answers 401 JSON without a session and never runs the handler", async () => {
    let ran = false;
    const route = adminRoute(async () => {
      ran = true;
      return Response.json({ ok: true });
    }, signedOut);
    const res = await route(req(), ctx);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("unauthorized");
    expect(ran).toBe(false);
  });
  it("runs the handler with a session", async () => {
    const route = adminRoute(async () => Response.json({ ok: true }), signedIn);
    expect(await (await route(req(), ctx)).json()).toEqual({ ok: true });
  });
  it("turns an AdminError into its status and code", async () => {
    const route = adminRoute(async () => {
      throw new AdminError("google_quota", "Quota atteint");
    }, signedIn);
    const res = await route(req(), ctx);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "google_quota", message: "Quota atteint" });
  });
  it("turns a validation error into 400 invalid_input", async () => {
    const route = adminRoute(async () => {
      z.object({ radiusKm: z.number() }).parse({});
      return Response.json({});
    }, signedIn);
    const res = await route(req(), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("invalid_input");
  });
  it("hides unexpected errors behind a 500", async () => {
    const route = adminRoute(async () => {
      throw new Error("postgres://user:secret@host exploded");
    }, signedIn);
    const res = await route(req(), ctx);
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret");
  });
});
