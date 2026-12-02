import { type ContentLabel, type DesignLabel, fixedScore, redesignScore } from "../scoring";
import { classifyWebsiteUri, hostOf, socialDomainOf } from "../site-kind";
import { isBroken } from "./facts";
import { JudgeInvalidError, type JudgeSite } from "./judge";
import type { CaptureName, CaptureStore } from "./storage";
import type { CaptureFailure, CapturePage, PageFacts } from "./types";

export type AnalysisOutcome =
  | { status: "done"; siteKind: "none" | "social" | "broken"; score: number; reasons: string[]; finalUrl: string | null }
  | {
      status: "done";
      siteKind: "website";
      score: number;
      designScore: number;
      contentScore: number;
      designLabel: DesignLabel;
      contentLabel: ContentLabel;
      reasons: string[];
      facts: PageFacts;
      captures: Record<CaptureName, string>;
      finalUrl: string;
    }
  | { status: "failed"; failureCode: "blocked" | "timeout" | "judge_invalid" | "error"; failureDetail: string; finalUrl: string | null };

export type AnalyzeDeps = { capturePage: CapturePage; judgeSite: JudgeSite; store: CaptureStore };
export type AnalyzedBusiness = { name: string; websiteUri: string | null; reviewCount: number | null };

const BROKEN_REASONS: Partial<Record<CaptureFailure, string>> = {
  dns: "Site en panne : domaine introuvable",
  parking: "Site en panne : page de parking",
  http5xx: "Site en panne : erreur serveur",
};

const FAILURE_DETAILS = {
  blocked: "Le site bloque les robots. Ouvrez-le à la main pour le juger.",
  timeout: "Le site n'a pas répondu à temps.",
  judge_invalid: "Le jugement automatique a échoué.",
  error: "L'analyse a échoué. Réessayez.",
} as const;

const KEY_REFUSED = "Anthropic a refusé la clé. Vérifiez ANTHROPIC_API_KEY dans les variables d'environnement Vercel.";

function failed(failureCode: keyof typeof FAILURE_DETAILS, finalUrl: string | null): AnalysisOutcome {
  return { status: "failed", failureCode, failureDetail: FAILURE_DETAILS[failureCode], finalUrl };
}

function social(uri: string, finalUrl: string | null): AnalysisOutcome {
  const host = hostOf(uri) ?? "";
  return {
    status: "done",
    siteKind: "social",
    score: fixedScore("social"),
    reasons: [`Seulement une page ${socialDomainOf(host) ?? host}`],
    finalUrl,
  };
}

/**
 * Decides how much a business needs a new website. Expected failures come back as an outcome;
 * nothing here throws for a site that misbehaves.
 */
export async function analyzeBusiness(business: AnalyzedBusiness, analysisId: string, deps: AnalyzeDeps): Promise<AnalysisOutcome> {
  const kind = classifyWebsiteUri(business.websiteUri);
  if (kind === "none" || !business.websiteUri) {
    const reasons = ["Aucun site web"];
    if (business.reviewCount && business.reviewCount > 0) reasons.push(`${business.reviewCount} avis Google`);
    return { status: "done", siteKind: "none", score: fixedScore("none"), reasons, finalUrl: null };
  }
  if (kind === "social") return social(business.websiteUri, null);

  let finalUrl: string | null = null;
  try {
    const capture = await deps.capturePage(business.websiteUri);
    finalUrl = capture.finalUrl;
    // A domain that only forwards to a Facebook page is a business without a site of its own,
    // whether or not that page then lets a robot in.
    if (capture.finalUrl && classifyWebsiteUri(capture.finalUrl) === "social") return social(capture.finalUrl, capture.finalUrl);
    if (!capture.ok) {
      const brokenReason = isBroken(capture.reason) ? BROKEN_REASONS[capture.reason] : undefined;
      if (brokenReason) return { status: "done", siteKind: "broken", score: fixedScore("broken"), reasons: [brokenReason], finalUrl };
      if (capture.reason === "blocked" || capture.reason === "timeout") return failed(capture.reason, finalUrl);
      console.error("[analysis] capture failed", hostOf(business.websiteUri), capture.detail);
      return failed("error", finalUrl);
    }
    const judgement = await deps.judgeSite({
      url: capture.finalUrl,
      facts: capture.facts,
      visibleText: capture.visibleText,
      screenshots: capture.screenshots,
    });
    const captures = await deps.store.save(analysisId, capture.screenshots);
    return {
      status: "done",
      siteKind: "website",
      score: redesignScore(judgement.design, judgement.content),
      designScore: judgement.design,
      contentScore: judgement.content,
      designLabel: judgement.designLabel,
      contentLabel: judgement.contentLabel,
      reasons: judgement.reasons,
      facts: capture.facts,
      captures,
      finalUrl: capture.finalUrl,
    };
  } catch (error) {
    if (error instanceof JudgeInvalidError) {
      console.error("[analysis] judgement rejected", hostOf(business.websiteUri), error.message);
      return failed("judge_invalid", finalUrl);
    }
    const status = (error as { status?: unknown } | null)?.status;
    if (status === 401 || status === 403) {
      console.error("[analysis] Anthropic refused the key", status);
      return { status: "failed", failureCode: "error", failureDetail: KEY_REFUSED, finalUrl };
    }
    console.error("[analysis] unexpected failure", hostOf(business.websiteUri), error);
    return failed("error", finalUrl);
  }
}
