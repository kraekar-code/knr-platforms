import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "../db/client";
import { createTestDb } from "../db/test-db";
import { isLoginBlocked, recordLoginAttempt } from "./rate-limit";

const at = (min: number) => new Date(Date.UTC(2026, 11, 2, 10, min));

describe("login rate limit", () => {
  let db: Db;
  beforeEach(async () => {
    db = await createTestDb();
  });
  const fail = async (ip: string, n: number, when: Date) => {
    for (let i = 0; i < n; i++) await recordLoginAttempt(db, ip, false, when);
  };

  it("blocks an IP after 5 failures in 15 minutes", async () => {
    await fail("1.1.1.1", 4, at(0));
    expect(await isLoginBlocked(db, "1.1.1.1", at(1))).toBe(false);
    await fail("1.1.1.1", 1, at(1));
    expect(await isLoginBlocked(db, "1.1.1.1", at(2))).toBe(true);
  });
  it("forgets failures older than the window", async () => {
    await fail("1.1.1.1", 5, at(0));
    expect(await isLoginBlocked(db, "1.1.1.1", at(16))).toBe(false);
  });
  it("counts each IP separately and ignores successes", async () => {
    await fail("1.1.1.1", 5, at(0));
    for (let i = 0; i < 6; i++) await recordLoginAttempt(db, "2.2.2.2", true, at(0));
    expect(await isLoginBlocked(db, "2.2.2.2", at(1))).toBe(false);
  });
});
