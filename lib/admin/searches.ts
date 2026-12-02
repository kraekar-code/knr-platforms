import { desc, eq, inArray, sql } from "drizzle-orm";
import { enqueueAnalyses } from "./analysis/queue";
import { type AnalysisRow, currentAnalyses } from "./db/analyses";
import type { Db } from "./db/client";
import { type AnalysisStatus, businesses, type BusinessStatus, searches, searchResults } from "./db/schema";
import { adminError } from "./errors";
import type { LatLng } from "./geo";
import { searchPlaces as googleSearchPlaces } from "./google/places";
import { compareForRanking, type ContentLabel, type DesignLabel, filterBucket, type FilterBucket, type SiteKind } from "./scoring";

export type SearchInput = { queryLocation: string; resolvedLocation: string; center: LatLng; radiusKm: number; category: string };

export type SearchSummary = {
  id: string;
  resolvedLocation: string;
  radiusKm: number;
  category: string;
  createdAt: Date;
  count: number;
  analyzed: number;
  capped: boolean;
};

export type RankingAnalysis = {
  id: string;
  status: AnalysisStatus;
  siteKind: SiteKind | null;
  score: number | null;
  designScore: number | null;
  contentScore: number | null;
  designLabel: DesignLabel | null;
  contentLabel: ContentLabel | null;
  reasons: string[];
  facts: unknown;
  captures: Record<string, string> | null;
  failureCode: string | null;
  failureDetail: string | null;
  finalUrl: string | null;
  finishedAt: Date | null;
};

export type RankingRow = {
  businessId: string;
  name: string;
  address: string;
  phone: string | null;
  websiteUri: string | null;
  rating: number | null;
  reviewCount: number | null;
  googleMapsUri: string;
  /** Distance from the search centre; null outside the context of one search. */
  distanceKm: number | null;
  status: BusinessStatus;
  analysis: RankingAnalysis | null;
  bucket: FilterBucket;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

/** Runs a Google search, stores what it finds and queues the analyses that are due. */
export async function createSearch(
  db: Db,
  input: SearchInput,
  deps: { searchPlaces?: typeof googleSearchPlaces; now?: Date } = {},
): Promise<{ searchId: string; count: number; capped: boolean }> {
  const now = deps.now ?? new Date();
  const { places, capped } = await (deps.searchPlaces ?? googleSearchPlaces)({
    category: input.category,
    center: input.center,
    radiusKm: input.radiusKm,
  });
  if (places.length === 0) throw adminError("no_results");

  // One row per Google place, ever: a place found again keeps its status and gets fresh Google data.
  const stored = await db
    .insert(businesses)
    .values(
      places.map((p) => ({
        placeId: p.placeId,
        name: p.name,
        address: p.address,
        lat: p.location.lat,
        lng: p.location.lng,
        phone: p.phone,
        websiteUri: p.websiteUri,
        rating: p.rating,
        reviewCount: p.reviewCount,
        types: p.types,
        googleMapsUri: p.googleMapsUri,
        fetchedAt: now,
        createdAt: now,
      })),
    )
    .onConflictDoUpdate({
      target: businesses.placeId,
      set: {
        name: sql`excluded.name`,
        address: sql`excluded.address`,
        lat: sql`excluded.lat`,
        lng: sql`excluded.lng`,
        phone: sql`excluded.phone`,
        websiteUri: sql`excluded.website_uri`,
        rating: sql`excluded.rating`,
        reviewCount: sql`excluded.review_count`,
        types: sql`excluded.types`,
        googleMapsUri: sql`excluded.google_maps_uri`,
        fetchedAt: sql`excluded.fetched_at`,
      },
    })
    .returning({ id: businesses.id, placeId: businesses.placeId });
  const idByPlace = new Map(stored.map((row) => [row.placeId, row.id]));

  const [search] = await db
    .insert(searches)
    .values({
      queryLocation: input.queryLocation,
      resolvedLocation: input.resolvedLocation,
      lat: input.center.lat,
      lng: input.center.lng,
      radiusKm: input.radiusKm,
      category: input.category.trim(),
      capped,
      createdAt: now,
    })
    .returning({ id: searches.id });

  await db.insert(searchResults).values(places.map((p) => ({ searchId: search.id, businessId: idByPlace.get(p.placeId)!, distanceKm: p.distanceKm })));
  await enqueueAnalyses(db, [...idByPlace.values()], { now });

  return { searchId: search.id, count: places.length, capped };
}

function toRankingAnalysis(row: AnalysisRow | undefined): RankingAnalysis | null {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    siteKind: row.siteKind,
    score: row.redesignScore,
    designScore: row.designScore,
    contentScore: row.contentScore,
    designLabel: row.designLabel as DesignLabel | null,
    contentLabel: row.contentLabel as ContentLabel | null,
    reasons: row.reasons,
    facts: row.facts,
    captures: row.captures,
    failureCode: row.failureCode,
    failureDetail: row.failureDetail,
    finalUrl: row.finalUrl,
    finishedAt: row.finishedAt,
  };
}

type BusinessRow = typeof businesses.$inferSelect;

async function toRankingRows(db: Db, rows: Array<{ business: BusinessRow; distanceKm: number | null }>): Promise<RankingRow[]> {
  const current = await currentAnalyses(
    db,
    rows.map((r) => r.business.id),
  );
  return rows
    .map(({ business, distanceKm }): RankingRow => {
      const analysis = toRankingAnalysis(current.get(business.id));
      const done = analysis?.status === "done";
      return {
        businessId: business.id,
        name: business.name,
        address: business.address,
        phone: business.phone,
        websiteUri: business.websiteUri,
        rating: business.rating,
        reviewCount: business.reviewCount,
        googleMapsUri: business.googleMapsUri,
        distanceKm,
        status: business.status,
        analysis,
        bucket: done ? filterBucket(analysis.siteKind, analysis.score) : "unknown",
      };
    })
    .sort((a, b) => compareForRanking(rankable(a), rankable(b)));
}

const rankable = (row: RankingRow) => ({
  name: row.name,
  reviewCount: row.reviewCount,
  score: row.analysis?.status === "done" ? row.analysis.score : null,
});

const isAnalyzed = (row: RankingRow) => row.analysis?.status === "done" || row.analysis?.status === "failed";

function summarize(search: typeof searches.$inferSelect, rows: RankingRow[]): SearchSummary {
  return {
    id: search.id,
    resolvedLocation: search.resolvedLocation,
    radiusKm: search.radiusKm,
    category: search.category,
    createdAt: search.createdAt,
    count: rows.length,
    analyzed: rows.filter(isAnalyzed).length,
    capped: search.capped,
  };
}

async function rowsOfSearch(db: Db, searchId: string): Promise<RankingRow[]> {
  const found = await db
    .select({ business: businesses, distanceKm: searchResults.distanceKm })
    .from(searchResults)
    .innerJoin(businesses, eq(businesses.id, searchResults.businessId))
    .where(eq(searchResults.searchId, searchId));
  return toRankingRows(db, found);
}

export async function listSearches(db: Db): Promise<SearchSummary[]> {
  const all = await db.select().from(searches).orderBy(desc(searches.createdAt));
  return Promise.all(all.map(async (search) => summarize(search, await rowsOfSearch(db, search.id))));
}

export async function getRanking(
  db: Db,
  searchId: string,
  opts: { includeDismissed?: boolean } = {},
): Promise<{ search: SearchSummary; rows: RankingRow[] } | null> {
  if (!isUuid(searchId)) return null;
  const [search] = await db.select().from(searches).where(eq(searches.id, searchId));
  if (!search) return null;
  const rows = await rowsOfSearch(db, searchId);
  return {
    search: summarize(search, rows),
    rows: opts.includeDismissed ? rows : rows.filter((row) => row.status !== "dismissed"),
  };
}

/** Every selected business, whatever search found it. The starting point of the design proposals. */
export async function getSelection(db: Db): Promise<RankingRow[]> {
  const selected = await db.select().from(businesses).where(eq(businesses.status, "selected"));
  return toRankingRows(
    db,
    selected.map((business) => ({ business, distanceKm: null })),
  );
}

export async function setBusinessStatus(db: Db, businessIds: string[], status: BusinessStatus): Promise<number> {
  const ids = businessIds.filter(isUuid);
  if (ids.length === 0) return 0;
  const updated = await db.update(businesses).set({ status }).where(inArray(businesses.id, ids)).returning({ id: businesses.id });
  return updated.length;
}
