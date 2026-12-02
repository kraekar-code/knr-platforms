import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "./analysis/storage";
import type { Screenshots } from "./analysis/types";
import type { Db } from "./db/client";
import { analyses, businesses, searches, searchResults } from "./db/schema";
import { createTestDb } from "./db/test-db";
import { purgeExpiredBusinesses } from "./retention";

const NOW = new Date("2026-12-02T10:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 3600 * 1000);
const shots: Screenshots = { desktopTop: new Uint8Array([1]), desktopFull: new Uint8Array([2]), mobileTop: new Uint8Array([3]), mobileFull: new Uint8Array([4]) };

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

async function search(name: string, createdAt: Date = NOW) {
  const [row] = await db.insert(searches).values({ queryLocation: name, resolvedLocation: name, lat: 48, lng: 2, radiusKm: 5, category: "coiffeur", createdAt }).returning();
  return row.id;
}

async function business(name: string, fetchedAt: Date, searchId: string, status: "new" | "selected" | "dismissed" = "new") {
  const [row] = await db
    .insert(businesses)
    .values({ placeId: `place-${name}`, name, address: "1 rue X", lat: 48, lng: 2, googleMapsUri: "https://maps.example", fetchedAt, status })
    .returning();
  await db.insert(searchResults).values({ searchId, businessId: row.id, distanceKm: 1 });
  return row.id;
}

const namesLeft = async () => (await db.select({ name: businesses.name }).from(businesses)).map((b) => b.name).sort();

describe("purgeExpiredBusinesses", () => {
  it("deletes businesses fetched from Google more than 30 days ago, with their analyses", async () => {
    const s = await search("s");
    const old = await business("old", daysAgo(31), s);
    await business("recent", daysAgo(29), s);
    await db.insert(analyses).values({ businessId: old, status: "done", siteKind: "none", redesignScore: 100 });

    expect(await purgeExpiredBusinesses(db, memoryStore(), NOW)).toEqual({ businesses: 1, searches: 0 });
    expect(await namesLeft()).toEqual(["recent"]);
    expect(await db.select().from(analyses)).toHaveLength(0);
  });

  it("keeps a selected business whatever its age", async () => {
    const s = await search("s");
    await business("kept", daysAgo(90), s, "selected");
    await business("dismissed", daysAgo(90), s, "dismissed");
    await purgeExpiredBusinesses(db, memoryStore(), NOW);
    expect(await namesLeft()).toEqual(["kept"]);
  });

  it("deletes a search once none of its businesses is left", async () => {
    const emptied = await search("emptied", daysAgo(40));
    const alive = await search("alive");
    await business("old", daysAgo(40), emptied);
    await business("recent", daysAgo(1), alive);
    expect(await purgeExpiredBusinesses(db, memoryStore(), NOW)).toEqual({ businesses: 1, searches: 1 });
    expect((await db.select().from(searches)).map((r) => r.id)).toEqual([alive]);
  });

  it("deletes the stored captures of what it purges", async () => {
    const store = memoryStore();
    const s = await search("s");
    const old = await business("old", daysAgo(31), s);
    const [analysis] = await db.insert(analyses).values({ businessId: old, status: "done", siteKind: "website", redesignScore: 70 }).returning();
    const keys = await store.save(analysis.id, shots);
    await db.update(analyses).set({ captures: keys });

    await purgeExpiredBusinesses(db, store, NOW);
    expect(await store.read(keys.desktopTop)).toBeNull();
    expect(await store.read(keys.mobileFull)).toBeNull();
  });

  it("leaves alone a search that is still being filled", async () => {
    const filling = await search("just created, results not inserted yet");
    const old = await search("old", daysAgo(40));
    await business("old", daysAgo(40), old);
    await purgeExpiredBusinesses(db, memoryStore(), NOW);
    expect((await db.select().from(searches)).map((r) => r.id)).toEqual([filling]);
  });

  it("does nothing when everything is recent", async () => {
    const s = await search("s");
    await business("recent", daysAgo(2), s);
    expect(await purgeExpiredBusinesses(db, memoryStore(), NOW)).toEqual({ businesses: 0, searches: 0 });
  });
});
