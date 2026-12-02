import { describe, expect, it } from "vitest";
import { AdminError } from "../errors";
import { geocode } from "./geocode";

const KEY = "test-key-123";
const reply = (body: unknown, status = 200) => {
  const calls: string[] = [];
  const fetch = (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(JSON.stringify(body), { status });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
};
const code = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof AdminError) return { code: e.code, message: e.message };
    throw e;
  }
  throw new Error("expected a rejection");
};

describe("geocode", () => {
  it("returns one candidate per Google result", async () => {
    const { fetch, calls } = reply({
      status: "OK",
      results: [
        { formatted_address: "67000 Strasbourg, France", geometry: { location: { lat: 48.58, lng: 7.75 } } },
        { formatted_address: "Strasbourg, SK, Canada", geometry: { location: { lat: 51.07, lng: -104.95 } } },
      ],
    });
    expect(await geocode("Strasbourg", { fetch, apiKey: KEY })).toEqual([
      { label: "67000 Strasbourg, France", location: { lat: 48.58, lng: 7.75 } },
      { label: "Strasbourg, SK, Canada", location: { lat: 51.07, lng: -104.95 } },
    ]);
    const url = new URL(calls[0]);
    expect(url.searchParams.get("address")).toBe("Strasbourg");
    expect(url.searchParams.get("language")).toBe("fr");
  });
  it("rejects an unknown place", async () => {
    const { fetch } = reply({ status: "ZERO_RESULTS", results: [] });
    expect((await code(geocode("zzzz", { fetch, apiKey: KEY }))).code).toBe("place_not_found");
  });
  it("rejects a blank query without calling Google", async () => {
    const { fetch, calls } = reply({});
    expect((await code(geocode("   ", { fetch, apiKey: KEY }))).code).toBe("invalid_input");
    expect(calls).toHaveLength(0);
  });
  it("rejects a missing key without calling Google", async () => {
    const { fetch, calls } = reply({});
    expect((await code(geocode("Strasbourg", { fetch, apiKey: "" }))).code).toBe("google_key_missing");
    expect(calls).toHaveLength(0);
  });
  it("maps Google's refusals to typed errors that never contain the key", async () => {
    const denied = await code(geocode("x", { ...reply({ status: "REQUEST_DENIED", error_message: `The key ${KEY} is invalid` }), apiKey: KEY }));
    expect(denied.code).toBe("google_denied");
    expect(denied.message).not.toContain(KEY);
    expect((await code(geocode("x", { ...reply({ status: "OVER_QUERY_LIMIT" }), apiKey: KEY }))).code).toBe("google_quota");
    // Google uses OVER_DAILY_LIMIT for an invalid key or missing billing as well as a self-imposed cap.
    expect((await code(geocode("x", { ...reply({ status: "OVER_DAILY_LIMIT" }), apiKey: KEY }))).code).toBe("google_denied");
  });
  it("treats a network failure as a refusal, without leaking the URL", async () => {
    const fetch = (async () => {
      throw new TypeError(`fetch failed for https://maps.googleapis.com/?key=${KEY}`);
    }) as typeof globalThis.fetch;
    const err = await code(geocode("x", { fetch, apiKey: KEY }));
    expect(err.code).toBe("google_denied");
    expect(err.message).not.toContain(KEY);
  });
});
