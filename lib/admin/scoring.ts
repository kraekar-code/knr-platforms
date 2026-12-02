import { REDESIGN_THRESHOLD, SCORE_BROKEN, SCORE_NO_SITE, SCORE_SOCIAL, WEIGHT_CONTENT, WEIGHT_DESIGN } from "./config";

export type SiteKind = "none" | "social" | "broken" | "website";
export type DesignLabel = "très daté" | "daté" | "correct" | "moderne";
export type ContentLabel = "pauvre" | "correct" | "riche";
export type FilterBucket = "no-site" | "redo" | "ok" | "unknown";

export const DESIGN_LABELS: DesignLabel[] = ["très daté", "daté", "correct", "moderne"];
export const CONTENT_LABELS: ContentLabel[] = ["pauvre", "correct", "riche"];

function assertSubScore(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${name} must be between 0 and 100, got ${value}`);
  }
}

/** How much a website deserves a redesign: 100 means "redo it", 0 means "leave it". */
export function redesignScore(design: number, content: number): number {
  assertSubScore(design, "design");
  assertSubScore(content, "content");
  return Math.round(100 - (WEIGHT_DESIGN * design + WEIGHT_CONTENT * content));
}

export function fixedScore(kind: Exclude<SiteKind, "website">): number {
  if (kind === "none") return SCORE_NO_SITE;
  if (kind === "social") return SCORE_SOCIAL;
  return SCORE_BROKEN;
}

export function filterBucket(kind: SiteKind | null, score: number | null): FilterBucket {
  if (kind === "none" || kind === "social") return "no-site";
  if (kind === "broken") return "redo";
  if (kind === "website" && score !== null) return score >= REDESIGN_THRESHOLD ? "redo" : "ok";
  return "unknown";
}

export type Rankable = { score: number | null; reviewCount: number | null; name: string };

/** Best prospects first: score, then Google review count, then name. Unscored rows go last. */
export function compareForRanking(a: Rankable, b: Rankable): number {
  if (a.score === null || b.score === null) {
    if (a.score !== b.score) return a.score === null ? 1 : -1;
  } else if (a.score !== b.score) {
    return b.score - a.score;
  }
  const reviews = (b.reviewCount ?? -1) - (a.reviewCount ?? -1);
  if (reviews !== 0) return reviews;
  return a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
}
