import { and, count, eq, gt } from "drizzle-orm";
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MIN } from "../config";
import type { Db } from "../db/client";
import { loginAttempts } from "../db/schema";

export async function isLoginBlocked(db: Db, ip: string, now: Date = new Date()): Promise<boolean> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MIN * 60_000);
  const [row] = await db
    .select({ failures: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.succeeded, false), gt(loginAttempts.createdAt, since)));
  return (row?.failures ?? 0) >= LOGIN_MAX_FAILURES;
}

export async function recordLoginAttempt(db: Db, ip: string, succeeded: boolean, now: Date = new Date()): Promise<void> {
  await db.insert(loginAttempts).values({ ip, succeeded, createdAt: now });
}

/**
 * Counts an attempt as failed before the password is even looked at, so attempts sent all at once
 * each see the others. Returns null when this attempt is over the limit (and then leaves no trace,
 * so hammering does not extend the lockout), otherwise the id to settle with settleLoginAttempt.
 */
export async function openLoginAttempt(db: Db, ip: string, now: Date = new Date()): Promise<string | null> {
  const [attempt] = await db.insert(loginAttempts).values({ ip, succeeded: false, createdAt: now }).returning({ id: loginAttempts.id });
  const since = new Date(now.getTime() - LOGIN_WINDOW_MIN * 60_000);
  const [row] = await db
    .select({ failures: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.succeeded, false), gt(loginAttempts.createdAt, since)));
  if ((row?.failures ?? 0) <= LOGIN_MAX_FAILURES) return attempt.id;
  await db.delete(loginAttempts).where(eq(loginAttempts.id, attempt.id));
  return null;
}

export async function settleLoginAttempt(db: Db, attemptId: string, succeeded: boolean): Promise<void> {
  if (succeeded) await db.update(loginAttempts).set({ succeeded: true }).where(eq(loginAttempts.id, attemptId));
}
