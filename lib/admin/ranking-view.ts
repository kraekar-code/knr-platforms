import { compareForRanking } from "./scoring";
import type { RankingRow } from "./searches";
import { hostOf } from "./site-kind";

export type RankingFilter = "all" | "no-site" | "redo" | "ok";
export type RankingSort = "score" | "reviews" | "name";

const doneScore = (row: RankingRow) => (row.analysis?.status === "done" ? row.analysis.score : null);
const byName = (a: RankingRow, b: RankingRow) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" });

const SORTS: Record<RankingSort, (a: RankingRow, b: RankingRow) => number> = {
  score: (a, b) =>
    compareForRanking({ name: a.name, reviewCount: a.reviewCount, score: doneScore(a) }, { name: b.name, reviewCount: b.reviewCount, score: doneScore(b) }),
  reviews: (a, b) => (b.reviewCount ?? -1) - (a.reviewCount ?? -1) || byName(a, b),
  name: byName,
};

/** The rows of a ranking as the user asked to see them. Returns a new array. */
export function applyView(rows: RankingRow[], filter: RankingFilter, sort: RankingSort): RankingRow[] {
  const kept = filter === "all" ? rows : rows.filter((row) => row.bucket === filter);
  return [...kept].sort(SORTS[sort]);
}

export function progress(rows: RankingRow[]): { total: number; analyzed: number; pending: number } {
  let analyzed = 0;
  let pending = 0;
  for (const { analysis } of rows) {
    if (analysis?.status === "done" || analysis?.status === "failed") analyzed += 1;
    else if (analysis) pending += 1;
  }
  return { total: rows.length, analyzed, pending };
}

export function isPending(row: RankingRow): boolean {
  return row.analysis?.status === "queued" || row.analysis?.status === "running";
}

/** What the "Site" column says about a business. */
export function siteCell(row: RankingRow): string {
  const kind = row.analysis?.status === "done" ? row.analysis.siteKind : null;
  if (kind === "none") return "Pas de site";
  if (kind === "social") return `Page ${hostOf(row.analysis?.finalUrl) ?? hostOf(row.websiteUri) ?? "sociale"}`;
  if (kind === "broken") return "En panne";
  return hostOf(row.websiteUri) ?? "Pas de site";
}

/** What the "Pourquoi" column says: the reasons, or where the analysis stands. */
export function whyCell(row: RankingRow): string {
  const analysis = row.analysis;
  if (!analysis) return "Pas encore analysé";
  if (analysis.status === "queued" || analysis.status === "running") return "Analyse en cours…";
  if (analysis.status === "failed") return analysis.failureDetail ?? "L'analyse a échoué. Réessayez.";
  return analysis.reasons.join(", ");
}
