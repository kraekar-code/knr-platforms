import { adminError } from "../errors";
import type { LatLng } from "../geo";

export type FetchLike = typeof fetch;
export type GeoCandidate = { label: string; location: LatLng };
export type GoogleDeps = { fetch?: FetchLike; apiKey?: string };

const ENDPOINT = "https://maps.googleapis.com/maps/api/geocode/json";

export function googleApiKey(deps: GoogleDeps | undefined): string {
  const key = deps?.apiKey ?? process.env.GOOGLE_MAPS_API_KEY ?? "";
  if (!key) throw adminError("google_key_missing");
  return key;
}

/** Turns "67000" or "Strasbourg" into coordinates. Several candidates mean the owner must choose. */
export async function geocode(query: string, deps?: GoogleDeps): Promise<GeoCandidate[]> {
  const address = query.trim();
  if (!address) throw adminError("invalid_input");
  const key = googleApiKey(deps);
  const url = new URL(ENDPOINT);
  url.searchParams.set("address", address);
  url.searchParams.set("language", "fr");
  url.searchParams.set("key", key);

  let body: { status?: string; results?: unknown[] };
  try {
    const res = await (deps?.fetch ?? fetch)(url);
    body = await res.json();
  } catch {
    // The thrown error can carry the request URL, and the URL carries the key: never rethrow it.
    throw adminError("google_denied");
  }

  switch (body.status) {
    case "OK":
      break;
    case "ZERO_RESULTS":
      throw adminError("place_not_found");
    case "OVER_QUERY_LIMIT":
      throw adminError("google_quota");
    case "INVALID_REQUEST":
      throw adminError("invalid_input");
    default:
      throw adminError("google_denied");
  }

  const candidates: GeoCandidate[] = [];
  for (const raw of body.results ?? []) {
    const r = raw as { formatted_address?: unknown; geometry?: { location?: { lat?: unknown; lng?: unknown } } };
    const lat = r.geometry?.location?.lat;
    const lng = r.geometry?.location?.lng;
    if (typeof r.formatted_address === "string" && typeof lat === "number" && typeof lng === "number") {
      candidates.push({ label: r.formatted_address, location: { lat, lng } });
    }
  }
  if (candidates.length === 0) throw adminError("place_not_found");
  return candidates;
}
