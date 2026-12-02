import { z } from "zod";
import type { Db } from "../db/client";
import { verifyCredentials } from "./password";
import { openLoginAttempt, settleLoginAttempt } from "./rate-limit";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "./session";

const Body = z.object({ email: z.string().max(320), password: z.string().max(1024) });

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function serializeCookie(name: string, value: string, o: ReturnType<typeof sessionCookieOptions>): string {
  const parts = [`${name}=${value}`, `Path=${o.path}`, `Max-Age=${o.maxAge}`, "HttpOnly", `SameSite=${o.sameSite}`];
  if (o.secure) parts.push("Secure");
  return parts.join("; ");
}

/** POST /api/admin/login. One message for every wrong credential, so the form reveals nothing. */
export async function handleLogin(request: Request, db: Db, now: Date = new Date()): Promise<Response> {
  const ip = clientIp(request);
  const attemptId = await openLoginAttempt(db, ip, now);
  if (!attemptId) {
    return Response.json({ error: "Trop de tentatives. Réessayez dans quelques minutes." }, { status: 429 });
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  const ok = body.success && verifyCredentials(body.data.email, body.data.password);
  await settleLoginAttempt(db, attemptId, ok);
  if (!ok || !body.success) {
    return Response.json({ error: "Identifiants incorrects." }, { status: 401 });
  }
  const token = await createSessionToken(body.data.email.trim().toLowerCase(), now);
  return Response.json({ ok: true }, { headers: { "set-cookie": serializeCookie(SESSION_COOKIE, token, sessionCookieOptions()) } });
}

export function handleLogout(): Response {
  const cleared = serializeCookie(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return Response.json({ ok: true }, { headers: { "set-cookie": cleared } });
}
