import { desc, eq } from "drizzle-orm";
import type { Db } from "./client";
import { analyses } from "./schema";

export type AnalysisRow = typeof analyses.$inferSelect;

/** A business's current analysis is its most recent one. */
export async function currentAnalysis(db: Db, businessId: string): Promise<AnalysisRow | null> {
  const [row] = await db.select().from(analyses).where(eq(analyses.businessId, businessId)).orderBy(desc(analyses.createdAt)).limit(1);
  return row ?? null;
}
