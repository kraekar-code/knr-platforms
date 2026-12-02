// Every value the back office design fixes lives here.
// Spec: docs/superpowers/specs/2026-12-02-prospection-back-office-design.md

export const WEIGHT_DESIGN = 0.6;
export const WEIGHT_CONTENT = 0.4;

export const SCORE_NO_SITE = 100;
export const SCORE_SOCIAL = 95;
export const SCORE_BROKEN = 90;

/** A website scoring this or more is listed under "Site à refaire". */
export const REDESIGN_THRESHOLD = 50;
/** A finished analysis younger than this is reused instead of redone. */
export const ANALYSIS_TTL_DAYS = 30;

export const RADIUS_MIN_KM = 1;
export const RADIUS_MAX_KM = 30;
export const RADIUS_DEFAULT_KM = 5;
/** Google returns at most this many places for one text search. */
export const MAX_RESULTS = 60;

export const SESSION_DAYS = 7;
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MIN = 15;

export const VIEWPORT_DESKTOP = { width: 1440, height: 900 };
export const VIEWPORT_MOBILE = { width: 390, height: 844 };
export const PAGE_TIMEOUT_MS = 20_000;
export const FULLPAGE_MAX_HEIGHT = 6000;
export const VISIBLE_TEXT_MAX_CHARS = 8000;
export const ANALYSIS_CONCURRENCY = 3;
/** An analysis whose worker died is started again once; a second death is recorded as a timeout. */
export const MAX_ANALYSIS_ATTEMPTS = 2;
export const STALE_RUNNING_MIN = 5;

export const JUDGE_MODEL = "claude-sonnet-5-5";

export const CATEGORY_SUGGESTIONS = [
  "restaurant",
  "salle de sport",
  "coiffeur",
  "médecin",
  "boulangerie",
  "garage",
  "fleuriste",
  "dentiste",
  "institut de beauté",
  "artisan",
];

/**
 * Hosts that are a social profile, a directory listing or a booking platform, not the
 * business's own website. An entry ending in ".*" matches any top-level domain.
 */
export const SOCIAL_DOMAINS = [
  "facebook.com",
  "fb.com",
  "fb.me",
  "instagram.com",
  "tiktok.com",
  "linkedin.com",
  "x.com",
  "twitter.com",
  "youtube.com",
  "linktr.ee",
  "google.com",
  "g.page",
  "business.site",
  "pagesjaunes.fr",
  "tripadvisor.*",
  "yelp.*",
  "thefork.*",
  "lafourchette.com",
  "planity.com",
  "treatwell.*",
  "doctolib.fr",
  "booking.com",
  "ubereats.com",
  "deliveroo.*",
  "just-eat.*",
];

/**
 * Unit prices in US dollars, used only to show an estimate before a search. Read on 2026-12-02 from
 * the Google Maps Platform and Anthropic price lists; free monthly allowances are ignored.
 */
export const PRICES_USD = {
  /** Geocoding API: $5 per 1,000 requests. */
  geocode: 0.005,
  /** Places API (New) Text Search, Enterprise fields (website, phone, rating): $35 per 1,000 requests. */
  textSearchPage: 0.035,
  /** One judged website: about 7,000 input tokens (two screenshots and the page text) and 1,500 output tokens. */
  analysis: 0.03,
};

/**
 * Google Maps Platform terms allow caching a place's coordinates for 30 consecutive days at most.
 * Past that age, a business that is not in the selection is deleted; running the search again
 * fetches it afresh.
 */
export const GOOGLE_DATA_TTL_DAYS = 30;
