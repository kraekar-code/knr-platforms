import { jwtVerify, SignJWT } from "jose";
import { SESSION_DAYS } from "../config";
import { ERROR_MESSAGES } from "../errors";

export const SESSION_COOKIE = "knr_admin";
export const SESSION_MAX_AGE_S = SESSION_DAYS * 24 * 3600;
export type Session = { email: string };

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(email: string, now: Date = new Date()): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_S)
    .sign(secretKey());
}

export async function verifySessionToken(token: string | undefined, now: Date = new Date()): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"], currentDate: now });
    return typeof payload.email === "string" ? { email: payload.email } : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  };
}

/** The signed-in account, read from the request cookie. Server components and route handlers only. */
export async function getSession(): Promise<Session | null> {
  const { cookies } = await import("next/headers");
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** For pages: sends an anonymous visitor to the login screen. */
export async function requirePageSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  const { redirect } = await import("next/navigation");
  return redirect("/admin/login");
}

export function unauthorizedResponse(): Response {
  return Response.json({ error: "unauthorized", message: ERROR_MESSAGES.unauthorized }, { status: 401 });
}
