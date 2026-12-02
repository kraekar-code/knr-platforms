import { MAX_RESULTS, RADIUS_MAX_KM, RADIUS_MIN_KM } from "../config";
import { adminError } from "../errors";
import { boundingBox, haversineKm, type LatLng } from "../geo";
import { type GoogleDeps, googleApiKey } from "./geocode";

export type PlaceRecord = {
  placeId: string;
  name: string;
  address: string;
  location: LatLng;
  phone: string | null;
  websiteUri: string | null;
  rating: number | null;
  reviewCount: number | null;
  types: string[];
  googleMapsUri: string;
  distanceKm: number;
};

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const PAGE_SIZE = 20;
const MAX_PAGES = MAX_RESULTS / PAGE_SIZE;

// Only what the back office shows. websiteUri, phone and ratings put the request in Google's
// "Text Search Enterprise" price tier; adding fields here can raise the price of every search.
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.types",
  "places.businessStatus",
  "places.googleMapsUri",
  "nextPageToken",
].join(",");

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

function toRecord(raw: unknown, center: LatLng): (PlaceRecord & { closed: boolean }) | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const loc = p.location as { latitude?: unknown; longitude?: unknown } | undefined;
  const placeId = str(p.id);
  const name = str((p.displayName as { text?: unknown } | undefined)?.text);
  const lat = num(loc?.latitude);
  const lng = num(loc?.longitude);
  if (!placeId || !name || lat === null || lng === null) return null;
  const location = { lat, lng };
  return {
    placeId,
    name,
    address: str(p.formattedAddress) ?? "",
    location,
    phone: str(p.nationalPhoneNumber),
    websiteUri: str(p.websiteUri),
    rating: num(p.rating),
    reviewCount: num(p.userRatingCount),
    types: Array.isArray(p.types) ? p.types.filter((t): t is string => typeof t === "string") : [],
    googleMapsUri: str(p.googleMapsUri) ?? `https://www.google.com/maps/place/?q=place_id:${placeId}`,
    distanceKm: Math.round(haversineKm(center, location) * 100) / 100,
    closed: p.businessStatus === "CLOSED_PERMANENTLY",
  };
}

/** Businesses of one kind inside a circle, from Google Maps. At most 60, Google's own limit. */
export async function searchPlaces(
  input: { category: string; center: LatLng; radiusKm: number },
  deps?: GoogleDeps,
): Promise<{ places: PlaceRecord[]; capped: boolean }> {
  const category = input.category.trim();
  if (!category || !(input.radiusKm >= RADIUS_MIN_KM && input.radiusKm <= RADIUS_MAX_KM)) throw adminError("invalid_input");
  const key = googleApiKey(deps);
  const doFetch = deps?.fetch ?? fetch;

  // Text Search only restricts to a rectangle: ask for the circle's bounding box, then cut the corners.
  const box = boundingBox(input.center, input.radiusKm);
  const baseBody = {
    textQuery: category,
    languageCode: "fr",
    pageSize: PAGE_SIZE,
    locationRestriction: {
      rectangle: {
        low: { latitude: box.low.lat, longitude: box.low.lng },
        high: { latitude: box.high.lat, longitude: box.high.lng },
      },
    },
  };

  const byId = new Map<string, PlaceRecord>();
  let received = 0;
  let pageToken: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    let res: Response;
    let body: { places?: unknown[]; nextPageToken?: unknown; error?: { status?: string } };
    try {
      res = await doFetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELD_MASK },
        body: JSON.stringify(pageToken ? { ...baseBody, pageToken } : baseBody),
      });
      body = await res.json().catch(() => ({}));
    } catch {
      if (page > 0) break;
      throw adminError("google_denied");
    }
    if (!res.ok) {
      // A later page failing still leaves a usable search: keep what Google already returned.
      if (page > 0) break;
      throw adminError(res.status === 429 || body.error?.status === "RESOURCE_EXHAUSTED" ? "google_quota" : "google_denied");
    }

    const raws = Array.isArray(body.places) ? body.places : [];
    received += raws.length;
    for (const raw of raws) {
      const record = toRecord(raw, input.center);
      if (!record || record.closed || record.distanceKm > input.radiusKm || byId.has(record.placeId)) continue;
      const { closed: _closed, ...place } = record;
      byId.set(place.placeId, place);
    }

    pageToken = str(body.nextPageToken);
    if (!pageToken) break;
  }

  return { places: [...byId.values()], capped: received >= MAX_RESULTS };
}
