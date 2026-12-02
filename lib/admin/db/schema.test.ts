import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { currentAnalysis } from "./analyses";
import type { Db } from "./client";
import { analyses, businesses, searches, searchResults } from "./schema";
import { createTestDb } from "./test-db";

const business = (placeId: string) => ({
  placeId,
  name: "Salon Martine",
  address: "1 rue des Fleurs, 67000 Strasbourg",
  lat: 48.57,
  lng: 7.75,
  googleMapsUri: "https://maps.google.com/?cid=1",
  fetchedAt: new Date("2026-12-01T10:00:00Z"),
});

describe("prospecting schema", () => {
  let db: Db;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("refuses two businesses with the same Google place id", async () => {
    await db.insert(businesses).values(business("place-1"));
    await expect(db.insert(businesses).values(business("place-1"))).rejects.toThrow();
  });

  it("gives a new business the status 'new' and no optional fields", async () => {
    const [row] = await db.insert(businesses).values(business("place-1")).returning();
    expect(row.status).toBe("new");
    expect(row.websiteUri).toBeNull();
    expect(row.types).toEqual([]);
  });

  it("treats the most recent analysis as the current one", async () => {
    const [b] = await db.insert(businesses).values(business("place-1")).returning();
    await db.insert(analyses).values({ businessId: b.id, status: "done", redesignScore: 40, createdAt: new Date("2026-11-01T00:00:00Z") });
    const [second] = await db
      .insert(analyses)
      .values({ businessId: b.id, status: "queued", createdAt: new Date("2026-12-01T00:00:00Z") })
      .returning();
    const current = await currentAnalysis(db, b.id);
    expect(current?.id).toBe(second.id);
    expect(current?.reasons).toEqual([]);
  });

  it("has no current analysis for a business never analysed", async () => {
    const [b] = await db.insert(businesses).values(business("place-1")).returning();
    expect(await currentAnalysis(db, b.id)).toBeNull();
  });

  it("deleting a search removes its results but keeps the businesses", async () => {
    const [b] = await db.insert(businesses).values(business("place-1")).returning();
    const [s] = await db
      .insert(searches)
      .values({ queryLocation: "67000", resolvedLocation: "67000 Strasbourg", lat: 48.57, lng: 7.75, radiusKm: 5, category: "coiffeur" })
      .returning();
    await db.insert(searchResults).values({ searchId: s.id, businessId: b.id, distanceKm: 1.2 });
    await db.delete(searches).where(eq(searches.id, s.id));
    expect(await db.select().from(searchResults)).toHaveLength(0);
    expect(await db.select().from(businesses)).toHaveLength(1);
  });
});
