import { describe, expect, it } from "vitest";
import { classifyFailure, extractFactsFromHtml, isBroken } from "./facts";

const page = (head: string, body: string) => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;

describe("extractFactsFromHtml", () => {
  it("reads the signals of a dated WordPress site", () => {
    const html = page(
      '<title> Salon Martine </title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="generator" content="WordPress 4.2">',
      "<h2>Nos horaires</h2><p>Du lundi au samedi</p><h2>Contact</h2><footer>© 2014 Salon Martine</footer>",
    );
    const facts = extractFactsFromHtml({ html, visibleText: "Nos horaires Du lundi au samedi Contact © 2014 Salon Martine", url: "https://salon-martine.fr/" });
    expect(facts).toMatchObject({ hasViewportMeta: true, copyrightYear: 2014, builder: "WordPress", hasHours: true, hasContact: true, https: true, title: "Salon Martine" });
    expect(facts.textLength).toBe("Nos horaires Du lundi au samedi Contact © 2014 Salon Martine".length);
  });
  it("detects other site builders, or none", () => {
    const facts = (head: string, body = "") => extractFactsFromHtml({ html: page(head, body), visibleText: "", url: "https://x.fr" });
    expect(facts('<meta name="generator" content="Wix.com Website Builder">').builder).toBe("Wix");
    expect(facts("", '<img src="https://static.wixstatic.com/media/a.jpg">').builder).toBe("Wix");
    expect(facts("", '<link href="/wp-content/themes/x/style.css">').builder).toBe("WordPress");
    expect(facts('<meta content="Jimdo" name="generator">').builder).toBe("Jimdo");
    expect(facts("<title>Rien</title>").builder).toBeNull();
  });
  it("takes the copyright year, not the oldest year on the page", () => {
    const f = (text: string) => extractFactsFromHtml({ html: page("", text), visibleText: text, url: "https://x.fr" }).copyrightYear;
    expect(f("Maison fondée depuis 1987 … © 2019 Garage Muller")).toBe(2019);
    expect(f("Copyright 2012-2016 Tous droits réservés")).toBe(2016);
    expect(f("Depuis 1987, à votre service")).toBeNull();
    expect(f("© 9999 n'importe quoi")).toBeNull();
  });
  it("notices missing basics", () => {
    const facts = extractFactsFromHtml({ html: page("", "<p>Bienvenue</p>"), visibleText: "Bienvenue", url: "http://vieux-site.fr" });
    expect(facts).toMatchObject({ hasViewportMeta: false, hasAbout: false, hasServicesOrMenu: false, hasHours: false, hasContact: false, https: false, title: null, copyrightYear: null });
  });
  it("finds about, services and contact sections", () => {
    const text = "Qui sommes-nous ? Nos prestations et tarifs. Appelez le 03 88 12 34 56.";
    const facts = extractFactsFromHtml({ html: page("", text), visibleText: text, url: "https://x.fr" });
    expect(facts).toMatchObject({ hasAbout: true, hasServicesOrMenu: true, hasContact: true });
  });
});

describe("classifyFailure", () => {
  it("recognises proven breakage", () => {
    expect(classifyFailure({ errorMessage: "page.goto: net::ERR_NAME_NOT_RESOLVED at https://x.fr" })).toBe("dns");
    expect(classifyFailure({ status: 503 })).toBe("http5xx");
    expect(classifyFailure({ status: 500 })).toBe("http5xx");
    expect(classifyFailure({ status: 200, visibleText: "Ce domaine est à vendre" })).toBe("parking");
    expect(classifyFailure({ status: 200, title: "x.fr", visibleText: "This domain is for sale. Buy it now." })).toBe("parking");
  });
  it("recognises a site that refuses robots", () => {
    expect(classifyFailure({ status: 403 })).toBe("blocked");
    expect(classifyFailure({ status: 429 })).toBe("blocked");
    expect(classifyFailure({ status: 200, title: "Just a moment..." })).toBe("blocked");
    expect(classifyFailure({ status: 200, title: "Attention Required! | Cloudflare" })).toBe("blocked");
    expect(classifyFailure({ status: 200, visibleText: "Verify you are human by completing the action below." })).toBe("blocked");
    // A challenge page is often served with a 5xx: it is a refusal, not a breakage.
    expect(classifyFailure({ status: 503, title: "Just a moment..." })).toBe("blocked");
  });
  it("recognises timeouts and other failures", () => {
    expect(classifyFailure({ errorMessage: "page.goto: Timeout 20000ms exceeded." })).toBe("timeout");
    expect(classifyFailure({ errorMessage: "net::ERR_CONNECTION_REFUSED" })).toBe("other");
    expect(classifyFailure({ status: 404 })).toBe("other");
  });
  it("lets a normal page through, even one that mentions a sale", () => {
    expect(classifyFailure({ status: 200, visibleText: "Bienvenue au salon. Découvrez nos prestations et prenez rendez-vous." })).toBeNull();
    const long = "Bienvenue chez nous. ".repeat(60) + "Notre ancien nom de domaine est à vendre.";
    expect(classifyFailure({ status: 200, visibleText: long })).toBeNull();
  });
});

describe("isBroken", () => {
  it("counts only proven breakage as broken", () => {
    expect(["dns", "parking", "http5xx"].map((r) => isBroken(r as never))).toEqual([true, true, true]);
    expect(["blocked", "timeout", "other"].map((r) => isBroken(r as never))).toEqual([false, false, false]);
  });
});
