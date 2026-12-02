import { describe, expect, it } from "vitest";
import { applyView, progress, siteCell, whyCell } from "./ranking-view";
import type { RankingAnalysis, RankingRow } from "./searches";

function analysis(over: Partial<RankingAnalysis>): RankingAnalysis {
  return {
    id: "an", status: "done", siteKind: "website", score: 50, designScore: 50, contentScore: 50, designLabel: "correct",
    contentLabel: "correct", reasons: [], facts: null, captures: null, failureCode: null, failureDetail: null, finalUrl: null, finishedAt: null,
    ...over,
  };
}

function row(name: string, over: Partial<RankingRow> & { a?: Partial<RankingAnalysis> | null } = {}): RankingRow {
  const { a, ...rest } = over;
  return {
    businessId: name, name, address: "1 rue X", phone: null, websiteUri: null, rating: null, reviewCount: null,
    googleMapsUri: "https://maps.example", distanceKm: 1, status: "new", analysis: a === null ? null : analysis(a ?? {}), bucket: "ok",
    ...rest,
  };
}

const names = (rows: RankingRow[]) => rows.map((r) => r.name);

describe("applyView", () => {
  const rows = [
    row("Correct", { bucket: "ok", a: { score: 30 } }),
    row("Refaire 60", { bucket: "redo", a: { score: 60 }, reviewCount: 5 }),
    row("Sans site", { bucket: "no-site", a: { score: 100, siteKind: "none" } }),
    row("Refaire 80", { bucket: "redo", a: { score: 80 } }),
    row("Refaire 60 bis", { bucket: "redo", a: { score: 60 }, reviewCount: 40 }),
    row("Échec", { bucket: "unknown", a: { status: "failed", score: null } }),
  ];

  it("keeps one bucket, best prospects first", () => {
    expect(names(applyView(rows, "redo", "score"))).toEqual(["Refaire 80", "Refaire 60 bis", "Refaire 60"]);
  });

  it("puts unscored businesses last when showing everything", () => {
    expect(names(applyView(rows, "all", "score"))).toEqual(["Sans site", "Refaire 80", "Refaire 60 bis", "Refaire 60", "Correct", "Échec"]);
  });

  it("sorts by review count, businesses without a count last", () => {
    const view = applyView([row("a", { reviewCount: 3 }), row("b"), row("c", { reviewCount: 120 }), row("d", { reviewCount: 0 })], "all", "reviews");
    expect(names(view)).toEqual(["c", "a", "d", "b"]);
  });

  it("sorts by name without regard to accents or case", () => {
    const view = applyView([row("zoé", { bucket: "no-site" }), row("Élan", { bucket: "no-site" }), row("eden", { bucket: "no-site" }), row("Autre", { bucket: "ok" })], "no-site", "name");
    expect(names(view)).toEqual(["eden", "Élan", "zoé"]);
  });

  it("does not reorder the rows it was given", () => {
    const before = names(rows);
    applyView(rows, "all", "name");
    expect(names(rows)).toEqual(before);
  });
});

describe("progress", () => {
  it("counts done and failed as analysed, queued and running as pending", () => {
    const rows = [
      row("a"), row("b"), row("c", { a: { status: "failed" } }), row("d", { a: { status: "running" } }), row("e", { a: { status: "queued" } }),
    ];
    expect(progress(rows)).toEqual({ total: 5, analyzed: 3, pending: 2 });
  });

  it("does not wait for a business that has no analysis at all", () => {
    expect(progress([row("a", { a: null })])).toEqual({ total: 1, analyzed: 0, pending: 0 });
  });
});

describe("siteCell", () => {
  it("names each kind of site", () => {
    expect(siteCell(row("a", { a: { siteKind: "none" } }))).toBe("Pas de site");
    expect(siteCell(row("a", { websiteUri: "https://www.facebook.com/salon", a: { siteKind: "social" } }))).toBe("Page facebook.com");
    expect(siteCell(row("a", { websiteUri: "https://salon-martine.fr", a: { siteKind: "broken" } }))).toBe("En panne");
    expect(siteCell(row("a", { websiteUri: "https://www.salon-martine.fr/accueil?x=1", a: { siteKind: "website" } }))).toBe("salon-martine.fr");
  });

  it("names the social page a site redirects to", () => {
    const r = row("a", { websiteUri: "https://salon-martine.fr", a: { siteKind: "social", finalUrl: "https://www.instagram.com/salon" } });
    expect(siteCell(r)).toBe("Page instagram.com");
  });

  it("falls back on the address Google gave while the analysis is not done", () => {
    expect(siteCell(row("a", { websiteUri: "https://www.salon-martine.fr/", a: { status: "queued", siteKind: null } }))).toBe("salon-martine.fr");
    expect(siteCell(row("a", { websiteUri: null, a: { status: "queued", siteKind: null } }))).toBe("Pas de site");
  });
});

describe("whyCell", () => {
  it("joins the reasons", () => {
    expect(whyCell(row("a", { a: { reasons: ["a", "b"] } }))).toBe("a, b");
  });

  it("says when the analysis is still running or waiting", () => {
    expect(whyCell(row("a", { a: { status: "running" } }))).toBe("Analyse en cours…");
    expect(whyCell(row("a", { a: { status: "queued" } }))).toBe("Analyse en cours…");
  });

  it("explains a failure", () => {
    expect(whyCell(row("a", { a: { status: "failed", failureDetail: "Le site n'a pas répondu à temps." } }))).toBe("Le site n'a pas répondu à temps.");
  });
});
