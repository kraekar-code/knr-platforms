import { REDESIGN_THRESHOLD } from "@/lib/admin/config";
import type { RankingRow } from "@/lib/admin/searches";

const pill = "inline-flex min-w-11 items-center justify-center rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums";

/** The redesign score of a business, or where its analysis stands. High scores are the prospects. */
export function ScoreBadge({ row }: { row: RankingRow }) {
  const analysis = row.analysis;
  if (analysis?.status === "done" && analysis.score !== null) {
    const tone =
      analysis.score >= 75 ? "bg-coral/20 text-coral" : analysis.score >= REDESIGN_THRESHOLD ? "bg-amber/20 text-amber" : "bg-white/10 text-fog";
    return (
      <span className={`${pill} ${tone}`}>
        <span className="sr-only">Note de refonte : </span>
        {analysis.score}
      </span>
    );
  }
  if (analysis?.status === "failed") {
    return (
      <span className={`${pill} bg-white/5 text-mist`}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">Analyse impossible</span>
      </span>
    );
  }
  return (
    <span className={`${pill} bg-white/5 text-mist`}>
      <span aria-hidden="true" className="motion-safe:animate-pulse-soft">…</span>
      <span className="sr-only">Analyse en cours</span>
    </span>
  );
}

const LABEL_TONES: Record<string, string> = {
  "très daté": "text-coral",
  daté: "text-amber",
  pauvre: "text-coral",
  correct: "text-fog",
  moderne: "text-mint",
  riche: "text-mint",
};

/** A design or content label ("daté", "riche"…) with its sub-score when there is one. */
export function LabelBadge({ label, score }: { label: string | null; score?: number | null }) {
  if (!label) return <span className="text-mist">—</span>;
  return (
    <span className={`whitespace-nowrap text-sm font-medium ${LABEL_TONES[label] ?? "text-fog"}`}>
      {label}
      {score != null ? <span className="ml-1.5 font-normal text-mist tabular-nums">{score}</span> : null}
    </span>
  );
}

export function StatusTag({ status }: { status: RankingRow["status"] }) {
  if (status === "new") return null;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${status === "selected" ? "bg-sky/20 text-sky" : "bg-white/10 text-mist"}`}>
      {status === "selected" ? "Sélectionné" : "Écarté"}
    </span>
  );
}
