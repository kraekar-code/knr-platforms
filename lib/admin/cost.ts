import { MAX_RESULTS, PRICES_USD } from "./config";

const PAGE_SIZE = 20;

/**
 * What one search can cost: at least the geocoding and one page of results, at most every page
 * and an analysis for each business found.
 */
export function estimateSearchCostUsd(prices: typeof PRICES_USD = PRICES_USD): { min: number; max: number } {
  const pages = MAX_RESULTS / PAGE_SIZE;
  return {
    min: prices.geocode + prices.textSearchPage,
    max: prices.geocode + pages * prices.textSearchPage + MAX_RESULTS * prices.analysis,
  };
}
