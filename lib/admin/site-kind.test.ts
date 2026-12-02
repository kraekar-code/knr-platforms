import { describe, expect, it } from "vitest";
import { classifyWebsiteUri } from "./site-kind";

describe("classifyWebsiteUri", () => {
  it("treats a missing or unusable URI as no site", () => {
    expect(classifyWebsiteUri(null)).toBe("none");
    expect(classifyWebsiteUri(undefined)).toBe("none");
    expect(classifyWebsiteUri("")).toBe("none");
    expect(classifyWebsiteUri("pas une url")).toBe("none");
    expect(classifyWebsiteUri("ftp://example.com")).toBe("none");
  });
  it("recognises social networks and directories", () => {
    expect(classifyWebsiteUri("https://www.facebook.com/salonmartine")).toBe("social");
    expect(classifyWebsiteUri("http://m.facebook.com/x")).toBe("social");
    expect(classifyWebsiteUri("https://fr-fr.facebook.com/x")).toBe("social");
    expect(classifyWebsiteUri("https://linktr.ee/x")).toBe("social");
    expect(classifyWebsiteUri("https://www.tripadvisor.fr/Restaurant_x")).toBe("social");
    expect(classifyWebsiteUri("https://www.tripadvisor.co.uk/Restaurant_x")).toBe("social");
    expect(classifyWebsiteUri("https://salon.business.site")).toBe("social");
  });
  it("treats everything else as a website", () => {
    expect(classifyWebsiteUri("https://salon-martine.fr")).toBe("website");
    expect(classifyWebsiteUri("https://notfacebook.com")).toBe("website");
    expect(classifyWebsiteUri("https://tripadvisor.evil.example")).toBe("website");
  });
});
