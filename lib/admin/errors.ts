export type AdminErrorCode =
  | "google_key_missing"
  | "google_denied"
  | "google_quota"
  | "place_not_found"
  | "no_results"
  | "invalid_input"
  | "unauthorized"
  | "rate_limited";

/** An expected failure the interface knows how to explain. */
export class AdminError extends Error {
  constructor(
    public code: AdminErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AdminError";
  }
}

export const ADMIN_ERROR_STATUS: Record<AdminErrorCode, number> = {
  google_key_missing: 503,
  google_denied: 502,
  google_quota: 503,
  place_not_found: 404,
  no_results: 404,
  invalid_input: 400,
  unauthorized: 401,
  rate_limited: 429,
};
