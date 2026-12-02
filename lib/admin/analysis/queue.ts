import { and, count, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { ANALYSIS_TTL_DAYS, MAX_ANALYSIS_ATTEMPTS, STALE_RUNNING_MIN } from "../config";
import { type AnalysisRow, currentAnalyses } from "../db/analyses";
import type { Db } from "../db/client";
import { analyses, businesses } from "../db/schema";
import { type AnalysisOutcome, type AnalyzeDeps, analyzeBusiness } from "./analyze";

const DAY_MS = 24 * 3600 * 1000;

/** True when a business's current analysis makes a new one pointless. */
function isReusable(current: AnalysisRow | undefined, force: boolean, now: Date): boolean {
  if (!current) return false;
  if (current.status === "queued" || current.status === "running") return true;
  if (force || current.status !== "done") return false;
  const finished = current.finishedAt ?? current.createdAt;
  return now.getTime() - finished.getTime() < ANALYSIS_TTL_DAYS * DAY_MS;
}

/** Queues an analysis for each business that needs one. Returns the ids actually queued. */
export async function enqueueAnalyses(db: Db, businessIds: string[], opts: { force?: boolean; now?: Date } = {}): Promise<string[]> {
  const now = opts.now ?? new Date();
  const current = await currentAnalyses(db, businessIds);
  const toQueue = businessIds.filter((id) => !isReusable(current.get(id), opts.force ?? false, now));
  if (toQueue.length > 0) {
    await db.insert(analyses).values(toQueue.map((businessId) => ({ businessId, status: "queued" as const, createdAt: now })));
  }
  return toQueue;
}

export async function enqueueAnalysis(db: Db, businessId: string, opts: { force?: boolean; now?: Date } = {}): Promise<"queued" | "reused"> {
  return (await enqueueAnalyses(db, [businessId], opts)).length > 0 ? "queued" : "reused";
}

type Claim = { analysisId: string; businessId: string };

/**
 * Takes the oldest queued analysis, in one statement so that two concurrent callers can never
 * get the same one.
 */
export async function claimNext(db: Db, now: Date = new Date()): Promise<Claim | null> {
  const result = await db.execute(sql`
    UPDATE analyses SET status = 'running', started_at = ${now.toISOString()}, attempts = attempts + 1
    WHERE id = (
      SELECT id FROM analyses WHERE status = 'queued'
      ORDER BY created_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    RETURNING id, business_id
  `);
  const [row] = (result as unknown as { rows: { id: string; business_id: string }[] }).rows;
  return row ? { analysisId: row.id, businessId: row.business_id } : null;
}

/**
 * Deals with the analyses whose worker died mid-run: back in the queue the first time, given up
 * as a timeout after that, so a site that always outlives the function is not paid for forever.
 * Returns how many went back in the queue.
 */
export async function requeueStale(db: Db, now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - STALE_RUNNING_MIN * 60_000);
  const stale = and(eq(analyses.status, "running"), lt(analyses.startedAt, cutoff));
  await db
    .update(analyses)
    .set({ status: "failed", failureCode: "timeout", failureDetail: "Le site n'a pas répondu à temps.", finishedAt: now })
    .where(and(stale, gte(analyses.attempts, MAX_ANALYSIS_ATTEMPTS)));
  const rows = await db
    .update(analyses)
    .set({ status: "queued", startedAt: null })
    .where(stale)
    .returning({ id: analyses.id });
  return rows.length;
}

function toColumns(outcome: AnalysisOutcome) {
  if (outcome.status === "failed") {
    return { status: "failed" as const, failureCode: outcome.failureCode, failureDetail: outcome.failureDetail, finalUrl: outcome.finalUrl };
  }
  const base = { status: "done" as const, siteKind: outcome.siteKind, redesignScore: outcome.score, reasons: outcome.reasons, finalUrl: outcome.finalUrl };
  if (outcome.siteKind !== "website") return base;
  return {
    ...base,
    designScore: outcome.designScore,
    contentScore: outcome.contentScore,
    designLabel: outcome.designLabel,
    contentLabel: outcome.contentLabel,
    facts: outcome.facts,
    captures: outcome.captures,
  };
}

/** Runs one analysis from the queue, if any. A crash becomes a failed analysis, never a stuck queue. */
export async function runNext(
  db: Db,
  deps: AnalyzeDeps,
  fixedNow?: Date,
  analyze: typeof analyzeBusiness = analyzeBusiness,
): Promise<{ processed: boolean; remaining: number }> {
  const now = fixedNow ?? new Date();
  await requeueStale(db, now);
  const claim = await claimNext(db, now);
  if (claim) {
    let outcome: AnalysisOutcome;
    try {
      const [business] = await db
        .select({ name: businesses.name, websiteUri: businesses.websiteUri, reviewCount: businesses.reviewCount })
        .from(businesses)
        .where(eq(businesses.id, claim.businessId));
      if (!business) throw new Error(`business ${claim.businessId} not found`);
      outcome = await analyze(business, claim.analysisId, deps);
    } catch (error) {
      console.error("[analysis] run crashed", claim.analysisId, error);
      outcome = { status: "failed", failureCode: "error", failureDetail: "L'analyse a échoué. Réessayez.", finalUrl: null };
    }
    // The clock is read again: an analysis takes long enough for `now` to be stale.
    const finishedAt = fixedNow ?? new Date();
    await db.update(analyses).set({ ...toColumns(outcome), finishedAt }).where(eq(analyses.id, claim.analysisId));
  }
  const [{ remaining }] = await db
    .select({ remaining: count() })
    .from(analyses)
    .where(inArray(analyses.status, ["queued", "running"]));
  return { processed: claim !== null, remaining };
}
