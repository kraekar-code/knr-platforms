import { SOCIAL_DOMAINS } from "./config";

/** The host of a URL without "www." or "m.", or null when it is not an http(s) URL. */
export function hostOf(uri: string | null | undefined): string | null {
  if (!uri) return null;
  let url: URL;
  try {
    url = new URL(uri.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  return host.includes(".") ? host : null;
}

function matchesDomain(host: string, entry: string): boolean {
  if (entry.endsWith(".*")) {
    // "tripadvisor.*" matches tripadvisor.fr and www.tripadvisor.co.uk, not tripadvisor.evil.example.
    const name = entry.slice(0, -2);
    const labels = host.split(".");
    const at = labels.lastIndexOf(name);
    if (at === -1) return false;
    const suffix = labels.slice(at + 1);
    return suffix.length >= 1 && suffix.length <= 2 && suffix.every((label) => label.length <= 3);
  }
  return host === entry || host.endsWith(`.${entry}`);
}

/** The matching social or directory domain for a host, or null. */
export function socialDomainOf(host: string): string | null {
  return SOCIAL_DOMAINS.find((entry) => matchesDomain(host, entry)) ? host : null;
}

export function classifyWebsiteUri(uri: string | null | undefined): "none" | "social" | "website" {
  const host = hostOf(uri);
  if (!host) return "none";
  return socialDomainOf(host) ? "social" : "website";
}
