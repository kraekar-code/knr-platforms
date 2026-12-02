import type { CaptureFailure, PageFacts } from "./types";

type HtmlFacts = Omit<PageFacts, "imageCount" | "largeImageCount" | "mobileHorizontalOverflow">;

const BUILDERS: Array<{ name: string; generator: RegExp; markup?: RegExp }> = [
  { name: "WordPress", generator: /wordpress/i, markup: /\/wp-(content|includes)\//i },
  { name: "Wix", generator: /wix\.com/i, markup: /static\.wixstatic\.com|static\.parastorage\.com/i },
  { name: "Squarespace", generator: /squarespace/i, markup: /static1?\.squarespace\.com/i },
  { name: "Jimdo", generator: /jimdo/i, markup: /jimdo(static|cdn)?\.com|assets\.jimstatic\.com/i },
  { name: "Webflow", generator: /webflow/i, markup: /assets\.website-files\.com|data-wf-site=/i },
  { name: "Shopify", generator: /shopify/i, markup: /cdn\.shopify\.com/i },
  { name: "Joomla", generator: /joomla/i },
  { name: "Drupal", generator: /drupal/i },
  { name: "PrestaShop", generator: /prestashop/i },
  { name: "Weebly", generator: /weebly/i, markup: /editmysite\.com/i },
  { name: "GoDaddy", generator: /godaddy|starfield/i, markup: /img1\.wsimg\.com/i },
];

function metaContent(html: string, name: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (new RegExp(`\\bname\\s*=\\s*["']?${name}["']?`, "i").test(tag)) {
      return /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.slice(1).find((v) => v !== undefined) ?? "";
    }
  }
  return null;
}

function detectBuilder(html: string): string | null {
  const generator = metaContent(html, "generator");
  if (generator) {
    const byGenerator = BUILDERS.find((b) => b.generator.test(generator));
    if (byGenerator) return byGenerator.name;
  }
  return BUILDERS.find((b) => b.markup?.test(html))?.name ?? null;
}

function copyrightYear(text: string): number | null {
  const thisYear = new Date().getFullYear();
  let latest: number | null = null;
  // "© 2014", "Copyright 2012-2016", "&copy; 2019": the last year of each notice.
  for (const match of text.matchAll(/(?:©|&copy;|\(c\)|copyright)\s*(?:\d{4}\s*[-–—]\s*)?(\d{4})/gi)) {
    const year = Number(match[1]);
    if (year >= 1995 && year <= thisYear + 1 && (latest === null || year > latest)) latest = year;
  }
  return latest;
}

/** Everything that can be read from the markup and the visible text, without a browser. */
export function extractFactsFromHtml(input: { html: string; visibleText: string; url: string }): HtmlFacts {
  const { html, visibleText, url } = input;
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1].replace(/\s+/g, " ").trim() || null;
  return {
    textLength: visibleText.length,
    hasViewportMeta: metaContent(html, "viewport") !== null,
    hasAbout: /à propos|a propos|qui sommes|notre histoire|notre équipe|about us/i.test(visibleText),
    hasServicesOrMenu: /nos services|prestations|tarifs|la carte|notre carte|nos menus|nos soins|nos produits|our services/i.test(visibleText),
    hasHours: /horaires|heures d['’]ouverture|ouvert (du|le|de)|opening hours/i.test(visibleText),
    hasContact: /contact|téléphone|\btél\b|(?:\+33|0)\s?[1-9](?:[ .]?\d{2}){4}|[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(visibleText) || /href\s*=\s*["']?(mailto|tel):/i.test(html),
    copyrightYear: copyrightYear(visibleText) ?? copyrightYear(html),
    builder: detectBuilder(html),
    https: url.toLowerCase().startsWith("https://"),
    title,
  };
}

const CHALLENGE = /just a moment|attention required|verify (that )?you are (a )?human|checking your browser|access denied|are you a robot|captcha|pardon our interruption|request blocked|accès refusé/i;
const PARKING = /domaine (est )?à vendre|domain (is|may be) for sale|buy this domain|acheter ce (nom de )?domaine|this domain (name )?(has expired|is parked)|domaine (a expiré|expiré|en parking)|parked (free|domain)|site en construction chez|sedo(parking)?\.com|hugedomains/i;
/** A real page that merely mentions a domain for sale is longer than a parking page. */
const PARKING_MAX_TEXT = 600;

/** Why a page load cannot be analysed, or null when the page is a normal one. */
export function classifyFailure(input: { errorMessage?: string; status?: number; visibleText?: string; title?: string }): CaptureFailure | null {
  const { errorMessage, status } = input;
  const text = input.visibleText ?? "";
  const title = input.title ?? "";

  if (errorMessage) {
    if (/ERR_NAME_NOT_RESOLVED|ENOTFOUND|ERR_NAME_RESOLUTION_FAILED/i.test(errorMessage)) return "dns";
    if (/timeout|TIMED_OUT/i.test(errorMessage)) return "timeout";
    return "other";
  }
  // A challenge page often comes with a 403 or a 503: it is a refusal, whatever the status.
  if (CHALLENGE.test(title) || (text.length < PARKING_MAX_TEXT && CHALLENGE.test(text))) return "blocked";
  if (status === 401 || status === 403 || status === 429) return "blocked";
  if (status !== undefined && status >= 500) return "http5xx";
  if (text.length < PARKING_MAX_TEXT && (PARKING.test(text) || PARKING.test(title))) return "parking";
  if (status !== undefined && status >= 400) return "other";
  return null;
}

/** Proven breakage makes a prospect; a refusal or a timeout proves nothing. */
export function isBroken(reason: CaptureFailure): boolean {
  return reason === "dns" || reason === "parking" || reason === "http5xx";
}
