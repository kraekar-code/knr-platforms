import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { currentAnalysis } from "../db/analyses";
import type { Db } from "../db/client";
import { analyses, businesses } from "../db/schema";
import { createTestDb } from "../db/test-db";
import type { AnalysisOutcome, AnalyzeDeps } from "./analyze";
import { claimNext, enqueueAnalysis, requeueStale, runNext } from "./queue";
import { memoryStore } from "./storage";
import type { PageFacts } from "./types";

const NOW = new Date("2026-12-02T10:00:00Z");
const minutesAgo = (n: number) => new Date(NOW.getTime() - n * 60_000);

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

async function business(name: string, websiteUri: string | null = null) {
  const [row] = await db
    .insert(businesses)
    .values({ placeId: `place-${name}`, name, address: "1 rue X", lat: 48, lng: 2, websiteUri, reviewCount: 12, googleMapsUri: "https://maps.example", fetchedAt: NOW })
    .returning();
  return row.id;
}

async function queued(businessId: string, createdAt: Date) {
  const [row] = await db.insert(analyses).values({ businessId, status: "queued", createdAt }).returning();
  return row.id;
}

const neverUsed: AnalyzeDeps = {
  capturePage: async () => { throw new Error("capturePage should not run"); },
  judgeSite: async () => { throw new Error("judgeSite should not run"); },
  store: memoryStore(),
};

describe("claimNext", () => {
  it("claims the oldest queued analysis and marks it running", async () => {
    const b = await business("a");
    await queued(b, minutesAgo(1));
    const oldest = await queued(await business("b"), minutesAgo(3));
    await queued(await business("c"), minutesAgo(2));

    const claimed = await claimNext(db, NOW);
    expect(claimed?.analysisId).toBe(oldest);
    const [row] = await db.select().from(analyses).where(eq(analyses.id, oldest));
    expect(row.status).toBe("running");
    expect(row.startedAt).toEqual(NOW);
  });

  it("never hands the same analysis to two concurrent callers", async () => {
    for (const name of ["a", "b", "c"]) await queued(await business(name), minutesAgo(1));
    const claims = await Promise.all(Array.from({ length: 5 }, () => claimNext(db, NOW)));
    const ids = claims.filter((c) => c !== null).map((c) => c.analysisId);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it("returns null on an empty queue", async () => {
    expect(await claimNext(db, NOW)).toBeNull();
  });
});

describe("requeueStale", () => {
  it("puts back an analysis stuck running for more than five minutes, and only that one", async () => {
    const stuck = await queued(await business("a"), minutesAgo(10));
    const fresh = await queued(await business("b"), minutesAgo(10));
    await db.update(analyses).set({ status: "running", startedAt: minutesAgo(6) }).where(eq(analyses.id, stuck));
    await db.update(analyses).set({ status: "running", startedAt: minutesAgo(2) }).where(eq(analyses.id, fresh));

    expect(await requeueStale(db, NOW)).toBe(1);
    const rows = await db.select().from(analyses);
    expect(rows.find((r) => r.id === stuck)).toMatchObject({ status: "queued", startedAt: null });
    expect(rows.find((r) => r.id === fresh)).toMatchObject({ status: "running" });
  });
});

describe("an analysis that keeps killing its worker", () => {
  it("is given up as a timeout after its second run instead of being retried forever", async () => {
    const id = await queued(await business("a", "https://slow.example"), minutesAgo(30));
    expect((await claimNext(db, minutesAgo(20)))?.analysisId).toBe(id);
    expect(await requeueStale(db, minutesAgo(14))).toBe(1);
    expect((await claimNext(db, minutesAgo(13)))?.analysisId).toBe(id);

    expect(await requeueStale(db, NOW)).toBe(0);
    const [row] = await db.select().from(analyses).where(eq(analyses.id, id));
    expect(row).toMatchObject({ status: "failed", failureCode: "timeout", failureDetail: "Le site n'a pas répondu à temps.", finishedAt: NOW });
    expect(await claimNext(db, NOW)).toBeNull();
  });
});

describe("runNext", () => {
  it("does nothing on an empty queue", async () => {
    expect(await runNext(db, neverUsed, NOW)).toEqual({ processed: false, remaining: 0 });
  });

  it("writes a fixed-score outcome and reports what is left", async () => {
    const first = await queued(await business("a"), minutesAgo(2));
    await queued(await business("b"), minutesAgo(1));

    expect(await runNext(db, neverUsed, NOW)).toEqual({ processed: true, remaining: 1 });
    const [row] = await db.select().from(analyses).where(eq(analyses.id, first));
    expect(row).toMatchObject({
      status: "done", siteKind: "none", redesignScore: 100, reasons: ["Aucun site web", "12 avis Google"],
      designScore: null, failureCode: null, finishedAt: NOW,
    });
  });

  it("writes every field of a judged website", async () => {
    const facts = { textLength: 10, title: "T" } as PageFacts;
    const outcome: AnalysisOutcome = {
      status: "done", siteKind: "website", score: 76, designScore: 20, contentScore: 30, designLabel: "très daté", contentLabel: "pauvre",
      reasons: ["r1", "r2"], facts, captures: { desktopTop: "k1", desktopFull: "k2", mobileTop: "k3", mobileFull: "k4" },
      finalUrl: "https://salon.example/",
    };
    const id = await queued(await business("a", "https://salon.example"), minutesAgo(1));
    await runNext(db, neverUsed, NOW, async () => outcome);
    const [row] = await db.select().from(analyses).where(eq(analyses.id, id));
    expect(row).toMatchObject({
      status: "done", siteKind: "website", redesignScore: 76, designScore: 20, contentScore: 30, designLabel: "très daté",
      contentLabel: "pauvre", reasons: ["r1", "r2"], facts, captures: outcome.captures, finalUrl: "https://salon.example/", finishedAt: NOW,
    });
  });

  it("writes a failure without any score", async () => {
    const id = await queued(await business("a", "https://salon.example"), minutesAgo(1));
    await runNext(db, neverUsed, NOW, async () => ({ status: "failed", failureCode: "blocked", failureDetail: "Bloqué", finalUrl: null }));
    const [row] = await db.select().from(analyses).where(eq(analyses.id, id));
    expect(row).toMatchObject({ status: "failed", failureCode: "blocked", failureDetail: "Bloqué", redesignScore: null, siteKind: null, finishedAt: NOW });
  });

  it("records an unexpected crash as a failure and keeps the queue moving", async () => {
    const first = await queued(await business("a"), minutesAgo(2));
    const second = await queued(await business("b"), minutesAgo(1));
    const result = await runNext(db, neverUsed, NOW, async () => { throw new Error("boom"); });
    expect(result).toEqual({ processed: true, remaining: 1 });
    const [row] = await db.select().from(analyses).where(eq(analyses.id, first));
    expect(row).toMatchObject({ status: "failed", failureCode: "error" });
    expect((await claimNext(db, NOW))?.analysisId).toBe(second);
  });
});

describe("enqueueAnalysis", () => {
  it("queues a new analysis when forced, even for a business analysed yesterday", async () => {
    const b = await business("a");
    await db.insert(analyses).values({ businessId: b, status: "done", siteKind: "none", redesignScore: 100, createdAt: minutesAgo(1440), finishedAt: minutesAgo(1440) });
    expect(await enqueueAnalysis(db, b, { now: NOW })).toBe("reused");
    expect(await enqueueAnalysis(db, b, { force: true, now: NOW })).toBe("queued");
    expect(await currentAnalysis(db, b)).toMatchObject({ status: "queued" });
  });
});
