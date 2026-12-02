import { AdminError } from "../errors";

const REQUIRED = ["ANTHROPIC_API_KEY", "BLOB_READ_WRITE_TOKEN"] as const;

/**
 * Refuses to start an analysis that could not finish: without these, every website would be
 * captured (and, without the storage token, judged and paid for) only to fail at the end.
 */
export function assertAnalysisConfigured(env: Record<string, string | undefined> = process.env): void {
  const missing = REQUIRED.filter((name) => !env[name]?.trim());
  if (missing.length === 0) return;
  throw new AdminError(
    "analysis_not_configured",
    `L'analyse des sites n'est pas configurée. Ajoutez ${missing.join(" et ")} dans les variables d'environnement Vercel.`,
  );
}
