import { ANALYSIS_TTL_DAYS } from "../config";
import { type AnalysisRow, currentAnalyses } from "../db/analyses";
import type { Db } from "../db/client";
import { analyses } from "../db/schema";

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
