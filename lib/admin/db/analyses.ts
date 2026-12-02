import { desc, eq, inArray } from "drizzle-orm";
import type { Db } from "./client";
import { analyses } from "./schema";

export type AnalysisRow = typeof analyses.$inferSelect;

/** A business's current analysis is its most recent one. */
export async function currentAnalysis(db: Db, businessId: string): Promise<AnalysisRow | null> {
  const [row] = await db.select().from(analyses).where(eq(analyses.businessId, businessId)).orderBy(desc(analyses.createdAt)).limit(1);
  return row ?? null;
}

/** The current analysis of each given business, keyed by business id. */
export async function currentAnalyses(db: Db, businessIds: string[]): Promise<Map<string, AnalysisRow>> {
  if (businessIds.length === 0) return new Map();
  const rows = await db
    .selectDistinctOn([analyses.businessId])
    .from(analyses)
    .where(inArray(analyses.businessId, businessIds))
    .orderBy(analyses.businessId, desc(analyses.createdAt));
  return new Map(rows.map((row) => [row.businessId, row]));
}
