"use client";

import { useEffect, useRef } from "react";
import type { PageFacts } from "@/lib/admin/analysis/types";
import { siteCell } from "@/lib/admin/ranking-view";
import type { RankingRow } from "@/lib/admin/searches";
import { LabelBadge, ScoreBadge, StatusTag } from "./StatusBadge";
import { ghostButtonClass, labelClass, primaryButtonClass } from "./styles";

export type SheetAction = "select" | "unselect" | "dismiss" | "restore" | "reanalyze";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const yesNo = (value: boolean) => (value ? "oui" : "non");

/** The facts read off the page, in plain words. */
function factLines(facts: PageFacts): Array<[string, string]> {
  const lines: Array<[string, string]> = [
    ["Adapté au mobile", yesNo(facts.hasViewportMeta && !facts.mobileHorizontalOverflow)],
    ["Connexion sécurisée (https)", yesNo(facts.https)],
    ["Images", `${facts.imageCount}, dont ${facts.largeImageCount} en grand format`],
    ["Texte", `${facts.textLength} caractères`],
    ["Présentation", yesNo(facts.hasAbout)],
    ["Services ou carte", yesNo(facts.hasServicesOrMenu)],
    ["Horaires", yesNo(facts.hasHours)],
    ["Contact", yesNo(facts.hasContact)],
  ];
  if (facts.copyrightYear) lines.push(["Copyright", String(facts.copyrightYear)]);
  if (facts.builder) lines.push(["Outil", facts.builder]);
  return lines;
}

function Capture({ analysisId, name, full, label, className }: { analysisId: string; name: string; full: string; label: string; className: string }) {
  return (
    <a href={`/api/admin/captures/${analysisId}/${full}`} target="_blank" rel="noreferrer" className={`block overflow-hidden rounded-xl border border-white/10 ${className}`}>
      {/* Served by an authenticated route: next/image cannot fetch it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/admin/captures/${analysisId}/${name}`} alt={`${label} — ouvrir la page entière`} loading="lazy" className="h-full w-full object-cover object-top" />
    </a>
  );
}

export default function BusinessSheet({
  row,
  busy,
  onAction,
  onClose,
}: {
  row: RankingRow | null;
  busy: boolean;
  onAction: (action: SheetAction, row: RankingRow) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = row !== null;

  // The native dialog traps focus, closes on Escape and hands focus back to the row that opened it.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const analysis = row?.analysis ?? null;
  const done = analysis?.status === "done";
  const facts = done && analysis.siteKind === "website" ? (analysis.facts as PageFacts | null) : null;
  const captures = done && analysis.captures ? analysis.captures : null;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      aria-labelledby="sheet-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl overflow-y-auto border-l border-white/10 bg-ink-2 p-0 text-fog backdrop:bg-ink/70"
    >
      {row ? (
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 flex items-start gap-4 border-b border-white/10 bg-ink-2 px-5 py-4 sm:px-7">
            <div className="min-w-0 flex-1">
              <h2 id="sheet-title" className="font-display text-xl font-bold text-white [overflow-wrap:anywhere]">
                {row.name}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-mist">
                {siteCell(row)} <StatusTag status={row.status} />
              </p>
            </div>
            <button type="button" onClick={onClose} className={`${ghostButtonClass} shrink-0`}>
              Fermer
            </button>
          </div>

          <div className="flex-1 space-y-8 px-5 py-6 sm:px-7">
            <section aria-label="Note">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <ScoreBadge row={row} />
                {done && analysis.siteKind === "website" ? (
                  <>
                    <p className="text-sm text-mist">
                      Design : <LabelBadge label={analysis.designLabel} score={analysis.designScore} />
                    </p>
                    <p className="text-sm text-mist">
                      Contenu : <LabelBadge label={analysis.contentLabel} score={analysis.contentScore} />
                    </p>
                  </>
                ) : null}
              </div>
              {analysis?.status === "failed" ? <p className="mt-4 text-sm text-white">Analyse impossible. {analysis.failureDetail}</p> : null}
              {analysis && (analysis.status === "queued" || analysis.status === "running") ? <p className="mt-4 text-sm text-mist">Analyse en cours…</p> : null}
              {done && analysis.reasons.length > 0 ? (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-white">
                  {analysis.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              ) : null}
            </section>

            {analysis && captures ? (
              <section>
                <h3 className={labelClass}>Captures</h3>
                <div className="mt-3 flex items-start gap-3">
                  <Capture analysisId={analysis.id} name="desktopTop" full="desktopFull" label="Capture ordinateur" className="aspect-[16/10] flex-1" />
                  <Capture analysisId={analysis.id} name="mobileTop" full="mobileFull" label="Capture téléphone" className="aspect-[390/844] w-1/4" />
                </div>
                <p className="mt-2 text-xs text-mist">Cliquez sur une capture pour voir la page entière.</p>
              </section>
            ) : null}

            {facts ? (
              <section>
                <h3 className={labelClass}>Relevé sur le site</h3>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                  {factLines(facts).map(([term, value]) => (
                    <div key={term} className="contents">
                      <dt className="text-mist">{term}</dt>
                      <dd className="text-white">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            <section>
              <h3 className={labelClass}>Sur Google Maps</h3>
              <div className="mt-3 space-y-1.5 text-sm text-white">
                <p>{row.address}</p>
                {row.phone ? (
                  <p>
                    <a href={`tel:${row.phone.replace(/\s/g, "")}`} className="underline underline-offset-4">
                      {row.phone}
                    </a>
                  </p>
                ) : null}
                <p className="text-fog">
                  {row.rating != null ? `${row.rating.toLocaleString("fr-FR")} / 5 · ` : ""}
                  {row.reviewCount ?? 0} avis
                  {row.distanceKm != null ? ` · à ${row.distanceKm.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` : ""}
                </p>
                <p className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
                  <a href={row.googleMapsUri} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sky underline underline-offset-4">
                    Voir sur Google Maps
                  </a>
                  {row.websiteUri ? (
                    <a href={row.websiteUri} target="_blank" rel="noreferrer nofollow" className="inline-flex min-h-11 items-center text-sky underline underline-offset-4">
                      Ouvrir le site
                    </a>
                  ) : null}
                </p>
              </div>
            </section>

            {analysis?.finishedAt ? <p className="text-xs text-mist">Analysé le {dateFormat.format(new Date(analysis.finishedAt))}</p> : null}
          </div>

          <div className="sticky bottom-0 flex flex-wrap gap-3 border-t border-white/10 bg-ink-2 px-5 py-4 sm:px-7">
            {row.status === "selected" ? (
              <button type="button" disabled={busy} onClick={() => onAction("unselect", row)} className={primaryButtonClass}>
                Retirer de la sélection
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => onAction("select", row)} className={primaryButtonClass}>
                Ajouter à la sélection
              </button>
            )}
            {row.status === "dismissed" ? (
              <button type="button" disabled={busy} onClick={() => onAction("restore", row)} className={ghostButtonClass}>
                Rétablir
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => onAction("dismiss", row)} className={ghostButtonClass}>
                Écarter
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => onAction("reanalyze", row)} className={ghostButtonClass}>
              Réanalyser
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
