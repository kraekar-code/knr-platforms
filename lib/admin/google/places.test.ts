import { describe, expect, it } from "vitest";
import { AdminError } from "../errors";
import { searchPlaces } from "./places";

const KEY = "test-key-123";
const center = { lat: 48.5734, lng: 7.7521 };
const input = { category: "coiffeur", center, radiusKm: 5 };

type RawPlace = Record<string, unknown>;
const place = (n: number, over: RawPlace = {}): RawPlace => ({
  id: `place-${n}`,
  displayName: { text: `Salon ${n}` },
  formattedAddress: `${n} rue des Fleurs, 67000 Strasbourg`,
  location: { latitude: 48.5734 + n * 0.0001, longitude: 7.7521 },
  nationalPhoneNumber: "03 88 00 00 00",
  websiteUri: `https://salon-${n}.fr`,
  rating: 4.5,
  userRatingCount: 10 + n,
  types: ["hair_salon"],
  businessStatus: "OPERATIONAL",
  googleMapsUri: `https://maps.google.com/?cid=${n}`,
  ...over,
});
const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => place(from + i));

function fakeFetch(pages: Array<{ status?: number; body: unknown }>) {
  const calls: Array<{ url: string; headers: Headers; body: Record<string, unknown> }> = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body ?? "{}")) });
    const page = pages[calls.length - 1] ?? { body: {} };
    return new Response(JSON.stringify(page.body), { status: page.status ?? 200 });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}
const codeOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof AdminError) return e.code;
    throw e;
  }
  throw new Error("expected a rejection");
};

describe("searchPlaces", () => {
  it("follows up to three pages and reports the cap", async () => {
    const { fetch, calls } = fakeFetch([
      { body: { places: range(0, 20), nextPageToken: "t1" } },
      { body: { places: range(20, 20), nextPageToken: "t2" } },
      { body: { places: range(40, 20), nextPageToken: "t3" } },
    ]);
    const { places, capped } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places).toHaveLength(60);
    expect(capped).toBe(true);
    expect(calls).toHaveLength(3);
    expect(calls[1].body.pageToken).toBe("t1");
    expect(calls[0].body.textQuery).toBe("coiffeur");
    expect(calls[0].body.languageCode).toBe("fr");
    expect(calls[0].headers.get("x-goog-api-key")).toBe(KEY);
    expect(calls[0].headers.get("x-goog-fieldmask")).toContain("places.websiteUri");
    expect(calls[0].url).not.toContain(KEY);
  });
  it("stops when Google has no more pages", async () => {
    const { fetch, calls } = fakeFetch([{ body: { places: range(0, 7) } }]);
    const { places, capped } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places).toHaveLength(7);
    expect(capped).toBe(false);
    expect(calls).toHaveLength(1);
  });
  it("maps a place to a record with its distance from the centre", async () => {
    const { fetch } = fakeFetch([{ body: { places: [place(1)] } }]);
    const { places } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places[0]).toMatchObject({
      placeId: "place-1",
      name: "Salon 1",
      address: "1 rue des Fleurs, 67000 Strasbourg",
      phone: "03 88 00 00 00",
      websiteUri: "https://salon-1.fr",
      rating: 4.5,
      reviewCount: 11,
      types: ["hair_salon"],
      googleMapsUri: "https://maps.google.com/?cid=1",
    });
    expect(places[0].distanceKm).toBeGreaterThan(0);
    expect(places[0].distanceKm).toBeLessThan(0.1);
  });
  it("drops places outside the radius", async () => {
    const far = place(2, { location: { latitude: 48.5734 + 6.2 / 111.19, longitude: 7.7521 } });
    const { fetch } = fakeFetch([{ body: { places: [place(1), far] } }]);
    const { places } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places.map((p) => p.placeId)).toEqual(["place-1"]);
  });
  it("drops permanently closed businesses and keeps temporarily closed ones", async () => {
    const { fetch } = fakeFetch([
      { body: { places: [place(1, { businessStatus: "CLOSED_PERMANENTLY" }), place(2, { businessStatus: "CLOSED_TEMPORARILY" })] } },
    ]);
    const { places } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places.map((p) => p.placeId)).toEqual(["place-2"]);
  });
  it("accepts a place with no website, rating or phone", async () => {
    const bare = { id: "bare", displayName: { text: "Chez Léa" }, formattedAddress: "2 rue X", location: { latitude: 48.5734, longitude: 7.7521 }, googleMapsUri: "https://maps.google.com/?cid=9" };
    const { fetch } = fakeFetch([{ body: { places: [bare] } }]);
    const { places } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places[0]).toMatchObject({ placeId: "bare", phone: null, websiteUri: null, rating: null, reviewCount: null, types: [] });
  });
  it("skips malformed entries and merges duplicates", async () => {
    const { fetch } = fakeFetch([{ body: { places: [place(1), place(1), { id: "no-location" }, null] } }]);
    const { places } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places.map((p) => p.placeId)).toEqual(["place-1"]);
  });
  it("returns an empty list when Google finds nothing", async () => {
    const { fetch } = fakeFetch([{ body: {} }]);
    expect(await searchPlaces(input, { fetch, apiKey: KEY })).toEqual({ places: [], capped: false });
  });
  it("maps Google's refusals to typed errors", async () => {
    expect(await codeOf(searchPlaces(input, { ...fakeFetch([{ status: 403, body: { error: { status: "PERMISSION_DENIED" } } }]), apiKey: KEY }))).toBe("google_denied");
    expect(await codeOf(searchPlaces(input, { ...fakeFetch([{ status: 400, body: { error: { status: "INVALID_ARGUMENT", message: "API key not valid" } } }]), apiKey: KEY }))).toBe("google_denied");
    expect(await codeOf(searchPlaces(input, { ...fakeFetch([{ status: 429, body: { error: { status: "RESOURCE_EXHAUSTED" } } }]), apiKey: KEY }))).toBe("google_quota");
    expect(await codeOf(searchPlaces(input, { fetch: fakeFetch([]).fetch, apiKey: "" }))).toBe("google_key_missing");
  });
  it("keeps the first pages when a later page fails", async () => {
    const { fetch } = fakeFetch([{ body: { places: range(0, 20), nextPageToken: "t1" } }, { status: 500, body: {} }]);
    const { places, capped } = await searchPlaces(input, { fetch, apiKey: KEY });
    expect(places).toHaveLength(20);
    expect(capped).toBe(false);
  });
  it("rejects a blank category or an out-of-range radius", async () => {
    const { fetch } = fakeFetch([]);
    expect(await codeOf(searchPlaces({ ...input, category: "  " }, { fetch, apiKey: KEY }))).toBe("invalid_input");
    expect(await codeOf(searchPlaces({ ...input, radiusKm: 31 }, { fetch, apiKey: KEY }))).toBe("invalid_input");
    expect(await codeOf(searchPlaces({ ...input, radiusKm: 0 }, { fetch, apiKey: KEY }))).toBe("invalid_input");
  });
});
