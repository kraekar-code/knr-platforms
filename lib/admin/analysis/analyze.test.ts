import { describe, expect, it, vi } from "vitest";
import { analyzeBusiness, type AnalyzeDeps } from "./analyze";
import { JudgeInvalidError, type Judgement } from "./judge";
import { CAPTURE_NAMES, memoryStore } from "./storage";
import type { CaptureResult, PageFacts, Screenshots } from "./types";

const facts: PageFacts = {
  textLength: 900, imageCount: 4, largeImageCount: 1, hasViewportMeta: true, mobileHorizontalOverflow: false,
  hasAbout: true, hasServicesOrMenu: true, hasHours: false, hasContact: true, copyrightYear: 2014,
  builder: null, https: true, title: "Salon Martine",
};
const screenshots: Screenshots = {
  desktopTop: new Uint8Array([1]), desktopFull: new Uint8Array([2]), mobileTop: new Uint8Array([3]), mobileFull: new Uint8Array([4]),
};
const okCapture = (finalUrl: string): CaptureResult => ({ ok: true, finalUrl, facts, visibleText: "Bienvenue", screenshots });
const judgement: Judgement = {
  design: 20, imagesQuality: 25, textQuality: 35, content: 30, designLabel: "très daté", contentLabel: "pauvre",
  reasons: ["Mise en page figée", "Peu de photos"],
};

function deps(capture: CaptureResult | Error, judge: Judgement | Error = judgement) {
  const store = memoryStore();
  const save = vi.spyOn(store, "save");
  const capturePage = vi.fn(async () => {
    if (capture instanceof Error) throw capture;
    return capture;
  });
  const judgeSite = vi.fn(async () => {
    if (judge instanceof Error) throw judge;
    return judge;
  });
  return { capturePage, judgeSite, store, save } satisfies AnalyzeDeps & { save: unknown };
}

const site = (websiteUri: string | null, reviewCount: number | null = null) => ({ name: "Salon Martine", websiteUri, reviewCount });

describe("analyzeBusiness", () => {
  it("scores a business without a website 100 and never opens a browser", async () => {
    const d = deps(okCapture("https://x.example"));
    expect(await analyzeBusiness(site(null, 212), "an-1", d)).toEqual({
      status: "done", siteKind: "none", score: 100, reasons: ["Aucun site web", "212 avis Google"], finalUrl: null,
    });
    expect(d.capturePage).not.toHaveBeenCalled();
  });

  it("leaves the review count out when there are no reviews", async () => {
    const outcome = await analyzeBusiness(site(null, 0), "an-1", deps(okCapture("https://x.example")));
    expect(outcome).toMatchObject({ reasons: ["Aucun site web"] });
  });

  it("scores a social page 95 without opening it", async () => {
    const d = deps(okCapture("https://x.example"));
    expect(await analyzeBusiness(site("https://www.facebook.com/salonmartine"), "an-1", d)).toEqual({
      status: "done", siteKind: "social", score: 95, reasons: ["Seulement une page facebook.com"], finalUrl: null,
    });
    expect(d.capturePage).not.toHaveBeenCalled();
  });

  it("treats a site that redirects to a social page as a social page", async () => {
    const d = deps(okCapture("https://www.facebook.com/salonmartine"));
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "done", siteKind: "social", score: 95, reasons: ["Seulement une page facebook.com"],
      finalUrl: "https://www.facebook.com/salonmartine",
    });
    expect(d.judgeSite).not.toHaveBeenCalled();
    expect(d.save).not.toHaveBeenCalled();
  });

  it("treats a site that redirects to a social page as social even when that page blocks robots", async () => {
    const d = deps({ ok: false, reason: "blocked", detail: "HTTP 429", finalUrl: "https://www.instagram.com/salonmartine/" });
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "done", siteKind: "social", score: 95, reasons: ["Seulement une page instagram.com"],
      finalUrl: "https://www.instagram.com/salonmartine/",
    });
  });

  it("says so when the Anthropic key is refused", async () => {
    const refused = Object.assign(new Error("401 invalid x-api-key"), { status: 401 });
    const d = deps(okCapture("https://salon-martine.fr/"), refused);
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toMatchObject({
      status: "failed", failureCode: "error", failureDetail: "Anthropic a refusé la clé. Vérifiez ANTHROPIC_API_KEY dans les variables d'environnement Vercel.",
    });
  });

  it.each([
    ["dns", "Site en panne : domaine introuvable"],
    ["parking", "Site en panne : page de parking"],
    ["http5xx", "Site en panne : erreur serveur"],
  ] as const)("scores a broken site (%s) 90", async (reason, text) => {
    const d = deps({ ok: false, reason, detail: "x", finalUrl: null });
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "done", siteKind: "broken", score: 90, reasons: [text], finalUrl: null,
    });
  });

  it("fails without a score when the site blocks robots", async () => {
    const d = deps({ ok: false, reason: "blocked", detail: "403", finalUrl: "https://salon-martine.fr/" });
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "failed", failureCode: "blocked", failureDetail: "Le site bloque les robots. Ouvrez-le à la main pour le juger.",
      finalUrl: "https://salon-martine.fr/",
    });
  });

  it("fails without a score on a timeout", async () => {
    const d = deps({ ok: false, reason: "timeout", detail: "x", finalUrl: null });
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "failed", failureCode: "timeout", failureDetail: "Le site n'a pas répondu à temps.", finalUrl: null,
    });
  });

  it("fails as an error on any other capture failure", async () => {
    const d = deps({ ok: false, reason: "other", detail: "HTTP 404", finalUrl: null });
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toMatchObject({ status: "failed", failureCode: "error" });
  });

  it("scores a judged website and stores its four captures", async () => {
    const d = deps(okCapture("https://salon-martine.fr/accueil"));
    const outcome = await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d);
    expect(outcome).toMatchObject({
      status: "done", siteKind: "website", score: 76, designScore: 20, contentScore: 30,
      designLabel: "très daté", contentLabel: "pauvre", reasons: judgement.reasons, facts, finalUrl: "https://salon-martine.fr/accueil",
    });
    if (outcome.status !== "done" || outcome.siteKind !== "website") throw new Error("unexpected outcome");
    expect(Object.keys(outcome.captures).sort()).toEqual([...CAPTURE_NAMES].sort());
    expect(await d.store.read(outcome.captures.mobileFull)).toMatchObject({ body: screenshots.mobileFull });
  });

  it("fails as judge_invalid and stores nothing when the judgement is unusable", async () => {
    const d = deps(okCapture("https://salon-martine.fr/"), new JudgeInvalidError("design: trop grand"));
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toEqual({
      status: "failed", failureCode: "judge_invalid", failureDetail: "Le jugement automatique a échoué.", finalUrl: "https://salon-martine.fr/",
    });
    expect(d.save).not.toHaveBeenCalled();
  });

  it("fails as an error when the judge call itself breaks", async () => {
    const d = deps(okCapture("https://salon-martine.fr/"), new Error("529 overloaded"));
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toMatchObject({ status: "failed", failureCode: "error" });
  });

  it("fails as an error when the browser itself breaks", async () => {
    const d = deps(new Error("browser crashed"));
    expect(await analyzeBusiness(site("https://salon-martine.fr"), "an-1", d)).toMatchObject({ status: "failed", failureCode: "error", finalUrl: null });
  });
});
