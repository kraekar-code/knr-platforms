export type AdminErrorCode =
  | "google_key_missing"
  | "google_denied"
  | "google_quota"
  | "place_not_found"
  | "no_results"
  | "invalid_input"
  | "unauthorized"
  | "rate_limited"
  | "analysis_not_configured";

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
  analysis_not_configured: 503,
};

/** What the interface tells the owner for each expected failure. */
export const ERROR_MESSAGES: Record<AdminErrorCode, string> = {
  google_key_missing: "La clé Google Maps n'est pas configurée. Ajoutez GOOGLE_MAPS_API_KEY dans les variables d'environnement Vercel.",
  google_denied: "Google a refusé la clé. Vérifiez que Places API (New) et Geocoding API sont activées et que la facturation est active.",
  google_quota: "Le quota Google est atteint. Réessayez plus tard ou relevez le quota dans Google Cloud.",
  place_not_found: "Lieu introuvable. Essayez un code postal ou le nom complet de la ville.",
  no_results: "Aucun commerce trouvé. Élargissez le rayon ou changez le type de commerce.",
  invalid_input: "Vérifiez le lieu, le rayon et le type de commerce.",
  unauthorized: "Votre session a expiré. Reconnectez-vous.",
  rate_limited: "Trop de tentatives. Réessayez dans quelques minutes.",
  analysis_not_configured: "L'analyse des sites n'est pas configurée.",
};

export function adminError(code: AdminErrorCode): AdminError {
  return new AdminError(code, ERROR_MESSAGES[code]);
}
