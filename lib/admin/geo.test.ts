import { describe, expect, it } from "vitest";
import { boundingBox, haversineKm } from "./geo";

const stras = { lat: 48.5734, lng: 7.7521 };
const kehl = { lat: 48.5713, lng: 7.8156 };

describe("haversineKm", () => {
  it("measures the distance between two points", () => {
    expect(haversineKm(stras, kehl)).toBeCloseTo(4.7, 0);
    expect(haversineKm(stras, stras)).toBe(0);
  });
});

describe("boundingBox", () => {
  it("contains the circle of the given radius", () => {
    const box = boundingBox(stras, 5);
    expect(haversineKm(stras, { lat: box.high.lat, lng: stras.lng })).toBeCloseTo(5, 1);
    expect(haversineKm(stras, { lat: stras.lat, lng: box.high.lng })).toBeCloseTo(5, 1);
    expect(box.low.lng).toBeLessThan(stras.lng);
    expect(box.low.lat).toBeLessThan(stras.lat);
  });
});
