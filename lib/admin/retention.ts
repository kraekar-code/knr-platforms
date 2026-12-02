import { and, inArray, lt, ne, notExists, sql } from "drizzle-orm";
import type { CaptureStore } from "./analysis/storage";
import { GOOGLE_DATA_TTL_DAYS } from "./config";
import type { Db } from "./db/client";
import { analyses, businesses, searches, searchResults } from "./db/schema";

/**
 * Deletes what was fetched from Google Maps too long ago: businesses outside the selection, their
 * analyses and captures, and the searches left empty. Selected businesses are the owner's working
 * list and stay until removed from the selection.
 */
export async function purgeExpiredBusinesses(db: Db, store: CaptureStore, now: Date = new Date()): Promise<{ businesses: number; searches: number }> {
  const cutoff = new Date(now.getTime() - GOOGLE_DATA_TTL_DAYS * 24 * 3600 * 1000);
  const expired = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(and(lt(businesses.fetchedAt, cutoff), ne(businesses.status, "selected")));
  if (expired.length === 0) return { businesses: 0, searches: 0 };
  const ids = expired.map((row) => row.id);

  const withCaptures = await db.select({ captures: analyses.captures }).from(analyses).where(inArray(analyses.businessId, ids));
  const keys = withCaptures.flatMap((row) => Object.values(row.captures ?? {}));
  if (keys.length > 0) await store.remove(keys);

  await db.delete(businesses).where(inArray(businesses.id, ids));
  const emptied = await db
    .delete(searches)
    // Only old searches: a search created a moment ago is empty because its results are still being written.
    .where(and(lt(searches.createdAt, cutoff), notExists(db.select({ one: sql`1` }).from(searchResults).where(sql`${searchResults.searchId} = ${searches.id}`))))
    .returning({ id: searches.id });
  return { businesses: ids.length, searches: emptied.length };
}
