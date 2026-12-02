import { isIP } from "node:net";
import type { Browser, BrowserContext, Page } from "playwright-core";
import { FULLPAGE_MAX_HEIGHT, PAGE_TIMEOUT_MS, VIEWPORT_DESKTOP, VIEWPORT_MOBILE, VISIBLE_TEXT_MAX_CHARS } from "../config";
import { classifyFailure, extractFactsFromHtml } from "./facts";
import type { CaptureFailure, CapturePage, CaptureResult } from "./types";

const USER_AGENT_DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const USER_AGENT_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const SETTLE_MS = 800;
const JPEG_QUALITY = 70;

/** Hosts a public website can never legitimately be: this machine, a private network, cloud metadata. */
export function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (isIP(host) === 4) {
    const [a, b] = host.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  if (isIP(host) === 6) return host === "::1" || host === "::" || /^f[cd]/.test(host) || /^fe[89ab]/.test(host) || host.startsWith("::ffff:");
  return !host.includes(".");
}

type HostCheck = (hostname: string) => boolean;

function parsePublicUrl(raw: string, isBlockedHost: HostCheck): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (isBlockedHost(url.hostname)) return null;
  return url;
}

const isAllowedUrl = (url: string, isBlockedHost: HostCheck) => /^(data|blob|about):/.test(url) || parsePublicUrl(url, isBlockedHost) !== null;

async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import("playwright-core");
  if (process.env.CHROMIUM_PATH) {
    return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
  }
  // On Vercel there is no installed browser: @sparticuz/chromium ships one built for serverless.
  const { default: serverless } = await import("@sparticuz/chromium");
  return chromium.launch({ args: serverless.args, executablePath: await serverless.executablePath(), headless: true });
}

type Failure = Extract<CaptureResult, { ok: false }>;
const failure = (reason: CaptureFailure, detail: string, finalUrl: string | null = null): Failure => ({ ok: false, reason, detail, finalUrl });

async function openPage(context: BrowserContext, url: string, isBlockedHost: HostCheck): Promise<{ page: Page; status: number | undefined } | Failure> {
  const page = await context.newPage();
  // The route guard is not consulted for the hops of a redirect, so every address a document
  // passed through or ended on (frames included) is checked here, before anything is read.
  const visited: string[] = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest()) visited.push(request.url());
  });
  try {
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT_MS });
    await page.waitForLoadState("load", { timeout: PAGE_TIMEOUT_MS / 2 }).catch(() => {});
    await page.waitForTimeout(SETTLE_MS);
    const addresses = [...visited, ...page.frames().map((frame) => frame.url())];
    if (addresses.some((address) => address !== "" && !isAllowedUrl(address, isBlockedHost))) {
      await page.close().catch(() => {});
      return failure("other", "Redirection vers une adresse privée refusée.");
    }
    return { page, status: response?.status() };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await page.close().catch(() => {});
    return failure(classifyFailure({ errorMessage: message }) ?? "other", message.split("\n")[0].slice(0, 200));
  }
}

async function shoot(page: Page, width: number): Promise<{ top: Uint8Array; full: Uint8Array }> {
  const top = await page.screenshot({ type: "jpeg", quality: JPEG_QUALITY });
  const pageHeight = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0));
  const height = Math.max(1, Math.min(pageHeight, FULLPAGE_MAX_HEIGHT));
  const full = await page.screenshot({ type: "jpeg", quality: JPEG_QUALITY, fullPage: true, clip: { x: 0, y: 0, width, height } });
  return { top, full };
}

async function captureOnce(browser: Browser, url: string, isBlockedHost: HostCheck): Promise<CaptureResult> {
  const guard = async (context: BrowserContext) => {
    // A public page must not make this browser reach into a private network, by redirect or by resource.
    await context.route("**/*", (route) => {
      const url = route.request().url();
      return isAllowedUrl(url, isBlockedHost) ? route.continue() : route.abort("blockedbyclient");
    });
  };

  const desktop = await browser.newContext({ viewport: VIEWPORT_DESKTOP, userAgent: USER_AGENT_DESKTOP, locale: "fr-FR", acceptDownloads: false });
  try {
    await guard(desktop);
    const opened = await openPage(desktop, url, isBlockedHost);
    if ("ok" in opened) return opened;
    const { page, status } = opened;

    const finalUrl = page.url();
    const title = await page.title().catch(() => "");
    const fullText = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
    const failed = classifyFailure({ status, visibleText: fullText, title });
    if (failed) return failure(failed, `HTTP ${status ?? "?"}${title ? ` — ${title.slice(0, 80)}` : ""}`, finalUrl);

    const html = await page.content();
    const images = await page.evaluate(() => {
      const all = Array.from(document.images).filter((img) => img.getBoundingClientRect().width > 0);
      return { count: all.length, large: all.filter((img) => img.getBoundingClientRect().width >= 300).length };
    });
    const desktopShots = await shoot(page, VIEWPORT_DESKTOP.width);

    const mobile = await browser.newContext({
      viewport: VIEWPORT_MOBILE,
      userAgent: USER_AGENT_MOBILE,
      locale: "fr-FR",
      isMobile: true,
      hasTouch: true,
      acceptDownloads: false,
    });
    try {
      await guard(mobile);
      const openedMobile = await openPage(mobile, finalUrl, isBlockedHost);
      if ("ok" in openedMobile) return { ...openedMobile, finalUrl };
      const mobilePage = openedMobile.page;
      // A page with no mobile layout either overflows sideways or is laid out wide and shown zoomed out:
      // in both cases its width exceeds the phone's.
      const overflow = await mobilePage.evaluate(
        (deviceWidth) => Math.max(document.documentElement.scrollWidth, window.innerWidth) > deviceWidth + 2,
        VIEWPORT_MOBILE.width,
      );
      const mobileShots = await shoot(mobilePage, VIEWPORT_MOBILE.width);

      return {
        ok: true,
        finalUrl,
        visibleText: fullText.slice(0, VISIBLE_TEXT_MAX_CHARS),
        facts: {
          ...extractFactsFromHtml({ html, visibleText: fullText, url: finalUrl }),
          imageCount: images.count,
          largeImageCount: images.large,
          mobileHorizontalOverflow: overflow,
        },
        screenshots: { desktopTop: desktopShots.top, desktopFull: desktopShots.full, mobileTop: mobileShots.top, mobileFull: mobileShots.full },
      };
    } finally {
      await mobile.close().catch(() => {});
    }
  } finally {
    await desktop.close().catch(() => {});
  }
}

const RETRYABLE: CaptureFailure[] = ["dns", "http5xx", "timeout"];

/**
 * Loads a business's home page as a desktop and as a phone and returns screenshots and facts.
 * It reads one page, fills no form, downloads nothing, and gives a failing site a second try.
 */
export function createCapturePage(opts: { allowPrivateHosts?: boolean; isBlockedHost?: HostCheck } = {}): CapturePage {
  const isBlockedHost: HostCheck = opts.isBlockedHost ?? (opts.allowPrivateHosts ? () => false : isPrivateHost);
  return async (rawUrl) => {
    const url = parsePublicUrl(rawUrl, isBlockedHost);
    if (!url) return failure("other", "Adresse non analysable.");

    let browser: Browser | undefined;
    try {
      browser = await launchBrowser();
      let result = await captureOnce(browser, url.href, isBlockedHost);
      if (!result.ok && RETRYABLE.includes(result.reason)) result = await captureOnce(browser, url.href, isBlockedHost);
      return result;
    } catch (error) {
      return failure("other", (error instanceof Error ? error.message : String(error)).split("\n")[0].slice(0, 200));
    } finally {
      await browser?.close().catch(() => {});
    }
  };
}

export const capturePage: CapturePage = createCapturePage();
