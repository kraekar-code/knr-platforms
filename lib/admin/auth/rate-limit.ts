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
