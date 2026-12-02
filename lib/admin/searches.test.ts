import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { currentAnalysis } from "./db/analyses";
import type { Db } from "./db/client";
import { analyses, businesses, searchResults } from "./db/schema";
import { createTestDb } from "./db/test-db";
import { AdminError } from "./errors";
import type { PlaceRecord } from "./google/places";
import { createSearch, getRanking, getSelection, listSearches, type SearchInput, setBusinessStatus } from "./searches";

const input: SearchInput = {
  queryLocation: "67000",
  resolvedLocation: "67000 Strasbourg, France",
  center: { lat: 48.5734, lng: 7.7521 },
  radiusKm: 5,
  category: "coiffeur",
};
const place = (n: number, over: Partial<PlaceRecord> = {}): PlaceRecord => ({
  placeId: `place-${n}`,
  name: `Salon ${n}`,
  address: `${n} rue des Fleurs`,
  location: { lat: 48.57, lng: 7.75 },
  phone: null,
  websiteUri: `https://salon-${n}.fr`,
  rating: 4.2,
  reviewCount: 10 * n,
  types: ["hair_salon"],
  googleMapsUri: `https://maps.google.com/?cid=${n}`,
  distanceKm: n,
  ...over,
});
const found = (places: PlaceRecord[], capped = false) => ({ searchPlaces: async () => ({ places, capped }) });
const day = (d: number) => new Date(Date.UTC(2026, 11, d, 12));

describe("createSearch", () => {
  let db: Db;
  beforeEach(async () => {
    db = await createTestDb();
  });
  const businessId = async (placeId: string) => (await db.select().from(businesses).where(eq(businesses.placeId, placeId)))[0].id;
  const finish = async (placeId: string, finishedAt: Date, over: Partial<typeof analyses.$inferInsert> = {}) => {
    const id = await businessId(placeId);
    const current = await currentAnalysis(db, id);
    await db
      .update(analyses)
      .set({ status: "done", siteKind: "website", redesignScore: 70, designScore: 20, contentScore: 45, finishedAt, ...over })
      .where(eq(analyses.id, current!.id));
  };

  it("stores the businesses, links them and queues one analysis each", async () => {
    const res = await createSearch(db, input, { ...found([place(1), place(2), place(3)], true), now: day(1) });
    expect(res.count).toBe(3);
    expect(res.capped).toBe(true);
    expect(await db.select().from(businesses)).toHaveLength(3);
    expect(await db.select().from(searchResults)).toHaveLength(3);
    const queued = await db.select().from(analyses);
    expect(queued).toHaveLength(3);
    expect(queued.every((a) => a.status === "queued")).toBe(true);
  });

  it("never duplicates a business found again", async () => {
    await createSearch(db, input, { ...found([place(1), place(2), place(3)]), now: day(1) });
    const second = await createSearch(db, input, { ...found([place(2), place(3), place(4)]), now: day(2) });
    expect(second.count).toBe(3);
    expect(await db.select().from(businesses)).toHaveLength(4);
    expect(await db.select().from(searchResults)).toHaveLength(6);
  });

  it("keeps a business's status and refreshes its Google data", async () => {
    await createSearch(db, input, { ...found([place(1)]), now: day(1) });
    await setBusinessStatus(db, [await businessId("place-1")], "selected");
    await createSearch(db, input, { ...found([place(1, { reviewCount: 99, websiteUri: null })]), now: day(2) });
    const [b] = await db.select().from(businesses);
    expect(b.status).toBe("selected");
    expect(b.reviewCount).toBe(99);
    expect(b.websiteUri).toBeNull();
    expect(b.fetchedAt).toEqual(day(2));
  });

  it("reuses an analysis younger than 30 days and redoes an older one", async () => {
    await createSearch(db, input, { ...found([place(1), place(2)]), now: day(1) });
    await finish("place-1", day(5)); // 10 days before the second search
    await finish("place-2", new Date(Date.UTC(2026, 10, 14, 12))); // 31 days before it
    await createSearch(db, input, { ...found([place(1), place(2)]), now: day(15) });
    const all = await db.select().from(analyses);
    expect(all).toHaveLength(3);
    expect((await currentAnalysis(db, await businessId("place-1")))?.status).toBe("done");
    expect((await currentAnalysis(db, await businessId("place-2")))?.status).toBe("queued");
  });

  it("does not queue twice while an analysis is still waiting", async () => {
    await createSearch(db, input, { ...found([place(1)]), now: day(1) });
    await createSearch(db, input, { ...found([place(1)]), now: day(1) });
    expect(await db.select().from(analyses)).toHaveLength(1);
  });

  it("gives a failed analysis another chance on the next search", async () => {
    await createSearch(db, input, { ...found([place(1)]), now: day(1) });
    await finish("place-1", day(1), { status: "failed", redesignScore: null, failureCode: "timeout" });
    await createSearch(db, input, { ...found([place(1)]), now: day(2) });
    expect((await currentAnalysis(db, await businessId("place-1")))?.status).toBe("queued");
  });

  it("refuses a search with no result, and stores nothing", async () => {
    await expect(createSearch(db, input, found([]))).rejects.toMatchObject({ code: "no_results" });
    await expect(createSearch(db, input, found([]))).rejects.toBeInstanceOf(AdminError);
    expect(await listSearches(db)).toHaveLength(0);
  });

  describe("reading back", () => {
    let searchId: string;
    beforeEach(async () => {
      const places = [
        place(1, { name: "Daté", reviewCount: 48 }),
        place(2, { name: "Moderne", reviewCount: 130 }),
        place(3, { name: "Chez Léa", websiteUri: null, reviewCount: 212 }),
        place(4, { name: "Bloqué", reviewCount: 500 }),
        place(5, { name: "En attente", reviewCount: 5 }),
      ];
      ({ searchId } = await createSearch(db, input, { ...found(places), now: day(1) }));
      await finish("place-1", day(1), { redesignScore: 91, designScore: 5, contentScore: 15, designLabel: "très daté", contentLabel: "pauvre", reasons: ["Pas adapté mobile"] });
      await finish("place-2", day(1), { redesignScore: 34, designScore: 70, contentScore: 60 });
      await finish("place-3", day(1), { siteKind: "none", redesignScore: 100, designScore: null, contentScore: null, reasons: ["Aucun site web"] });
      await finish("place-4", day(1), { status: "failed", siteKind: "website", redesignScore: null, failureCode: "blocked", failureDetail: "Le site bloque les robots." });
    });

    it("ranks by score, with unscored businesses last", async () => {
      const ranking = await getRanking(db, searchId);
      expect(ranking?.rows.map((r) => r.name)).toEqual(["Chez Léa", "Daté", "Moderne", "Bloqué", "En attente"]);
      expect(ranking?.rows.map((r) => r.bucket)).toEqual(["no-site", "redo", "ok", "unknown", "unknown"]);
      const dated = ranking!.rows[1];
      expect(dated.analysis).toMatchObject({ status: "done", score: 91, designScore: 5, contentScore: 15, designLabel: "très daté", contentLabel: "pauvre", reasons: ["Pas adapté mobile"] });
      expect(dated.distanceKm).toBe(1);
      expect(ranking!.rows[3].analysis).toMatchObject({ status: "failed", score: null, failureCode: "blocked" });
    });

    it("hides dismissed businesses unless asked", async () => {
      const ranking = await getRanking(db, searchId);
      await setBusinessStatus(db, [ranking!.rows[1].businessId], "dismissed");
      expect((await getRanking(db, searchId))?.rows.map((r) => r.name)).not.toContain("Daté");
      expect((await getRanking(db, searchId, { includeDismissed: true }))?.rows.map((r) => r.name)).toContain("Daté");
    });

    it("summarises each search with its progress", async () => {
      const [summary] = await listSearches(db);
      expect(summary).toMatchObject({ id: searchId, resolvedLocation: "67000 Strasbourg, France", radiusKm: 5, category: "coiffeur", count: 5, analyzed: 4, capped: false });
      expect((await getRanking(db, searchId))?.search).toMatchObject({ count: 5, analyzed: 4 });
    });

    it("lists the most recent search first", async () => {
      const later = await createSearch(db, { ...input, category: "restaurant" }, { ...found([place(9)]), now: day(3) });
      expect((await listSearches(db)).map((s) => s.id)).toEqual([later.searchId, searchId]);
    });

    it("returns null for an unknown or malformed search id", async () => {
      expect(await getRanking(db, "00000000-0000-4000-8000-000000000000")).toBeNull();
      expect(await getRanking(db, "pas-un-uuid")).toBeNull();
    });

    it("collects selected businesses across searches", async () => {
      const ranking = await getRanking(db, searchId);
      const ids = [ranking!.rows[2].businessId, ranking!.rows[0].businessId];
      expect(await setBusinessStatus(db, ids, "selected")).toBe(2);
      expect((await getSelection(db)).map((r) => r.name)).toEqual(["Chez Léa", "Moderne"]);
      expect(await setBusinessStatus(db, [], "selected")).toBe(0);
    });
  });
});
