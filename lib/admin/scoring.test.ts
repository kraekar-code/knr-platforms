import { describe, expect, it } from "vitest";
import { compareForRanking, filterBucket, fixedScore, redesignScore } from "./scoring";

describe("redesignScore", () => {
  it("weights design 60% and content 40%, inverted", () => {
    expect(redesignScore(20, 30)).toBe(76);
    expect(redesignScore(100, 100)).toBe(0);
    expect(redesignScore(0, 0)).toBe(100);
    expect(redesignScore(55, 50)).toBe(47);
  });
  it("rejects sub-scores outside 0–100", () => {
    expect(() => redesignScore(140, 50)).toThrow();
    expect(() => redesignScore(50, -1)).toThrow();
    expect(() => redesignScore(Number.NaN, 50)).toThrow();
  });
});

describe("fixedScore", () => {
  it("gives the spec's fixed scores", () => {
    expect(fixedScore("none")).toBe(100);
    expect(fixedScore("social")).toBe(95);
    expect(fixedScore("broken")).toBe(90);
  });
});

describe("filterBucket", () => {
  it("groups categories into the three filters", () => {
    expect(filterBucket("none", 100)).toBe("no-site");
    expect(filterBucket("social", 95)).toBe("no-site");
    expect(filterBucket("broken", 90)).toBe("redo");
    expect(filterBucket("website", 50)).toBe("redo");
    expect(filterBucket("website", 49)).toBe("ok");
    expect(filterBucket("website", null)).toBe("unknown");
    expect(filterBucket(null, null)).toBe("unknown");
  });
});

describe("compareForRanking", () => {
  it("sorts by score, then reviews, then name, unscored last", () => {
    const rows = [
      { name: "B", score: 78, reviewCount: 10 },
      { name: "A", score: 78, reviewCount: 95 },
      { name: "C", score: null, reviewCount: 500 },
      { name: "D", score: 100, reviewCount: null },
    ]
      .sort(compareForRanking)
      .map((r) => r.name);
    expect(rows).toEqual(["D", "A", "B", "C"]);
  });
  it("falls back to name when score and reviews tie", () => {
    const rows = [
      { name: "Zoé", score: 50, reviewCount: 3 },
      { name: "Éric", score: 50, reviewCount: 3 },
    ]
      .sort(compareForRanking)
      .map((r) => r.name);
    expect(rows).toEqual(["Éric", "Zoé"]);
  });
});
