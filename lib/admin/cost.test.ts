import { describe, expect, it } from "vitest";
import { estimateSearchCostUsd } from "./cost";

describe("estimateSearchCostUsd", () => {
  it("ranges from one results page to three pages plus sixty analyses", () => {
    const { min, max } = estimateSearchCostUsd({ geocode: 0.005, textSearchPage: 0.04, analysis: 0.03 });
    expect(min).toBeCloseTo(0.045, 3);
    expect(max).toBeCloseTo(1.925, 3);
  });

  it("uses the configured prices by default", () => {
    const { min, max } = estimateSearchCostUsd();
    expect(min).toBeGreaterThan(0);
    expect(max).toBeGreaterThan(min);
  });
});
