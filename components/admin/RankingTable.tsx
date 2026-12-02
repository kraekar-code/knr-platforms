"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin/client";
import { applyView, isPending, progress, type RankingFilter, type RankingSort, siteCell, whyCell } from "@/lib/admin/ranking-view";
import type { RankingRow } from "@/lib/admin/searches";
import BusinessSheet, { type SheetAction } from "./BusinessSheet";
import { EmptyState, ErrorState, ERROR_MESSAGES } from "./states";
import { LabelBadge, ScoreBadge, StatusTag } from "./StatusBadge";
import { ghostButtonClass, primaryButtonClass } from "./styles";
import { useAnalysisRunner } from "./useAnalysisRunner";

const FILTERS: Array<[RankingFilter, string]> = [
  ["all", "Tous"],
  ["no-site", "Pas de site"],
  ["redo", "Site à refaire"],
  ["ok", "Site correct"],
];
const SORTS: Array<[RankingSort, string]> = [
  ["score", "Note"],
  ["reviews", "Avis"],
  ["name", "Nom"],
];

const chipClass =
  "inline-flex min-h-11 shrink-0 items-center rounded-full border border-white/15 px-4 text-sm font-semibold text-fog transition hover:border-white/40 hover:text-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink";
const checkboxClass = "size-5 shrink-0 accent-sky";
const nameButtonClass = "text-left font-semibold text-white underline-offset-4 hover:underline [overflow-wrap:anywhere]";
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

const isFailed = (row: RankingRow) => row.analysis?.status === "failed";

function FailedActions({ row, busy, onRetry }: { row: RankingRow; busy: boolean; onRetry: (row: RankingRow) => void }) {
  return (
    <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
      <button type="button" disabled={busy} onClick={() => onRetry(row)} className={`${ghostButtonClass} min-h-9 px-4`}>
        Réessayer
      </button>
      {row.websiteUri ? (
        <a href={row.websiteUri} target="_blank" rel="noreferrer nofollow" className="inline-flex min-h-9 items-center text-sm text-sky underline underline-offset-4">
          Ouvrir le site
        </a>
      ) : null}
    </span>
  );
}

export default function RankingTable({ rows, mode }: { rows: RankingRow[]; mode: "search" | "selection" }) {
  const router = useRouter();
  const [filter, setFilter] = useState<RankingFilter>("all");
  const [sort, setSort] = useState<RankingSort>("score");
  const [showDismissed, setShowDismissed] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => router.refresh(), [router]);
  const counts = useMemo(() => progress(rows), [rows]);
  const runner = useAnalysisRunner(mode === "search" && counts.pending > 0, refresh);

  const visible = useMemo(() => {
    const kept = showDismissed || mode === "selection" ? rows : rows.filter((row) => row.status !== "dismissed");
    return applyView(kept, mode === "selection" ? "all" : filter, sort);
  }, [rows, showDismissed, filter, sort, mode]);
  const visibleChecked = visible.filter((row) => checked.has(row.businessId));
  const openRow = rows.find((row) => row.businessId === openId) ?? null;

  const toggle = (id: string) =>
    setChecked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const allChecked = visible.length > 0 && visibleChecked.length === visible.length;
  const toggleAll = () => setChecked(allChecked ? new Set() : new Set(visible.map((row) => row.businessId)));

  const run = async (calls: Array<Promise<{ ok: true } | { ok: false; message: string }>>) => {
    setBusy(true);
    setError(null);
    const results = await Promise.all(calls);
    const failed = results.find((result) => !result.ok);
    if (failed && !failed.ok) setError(failed.message);
    refresh();
    setBusy(false);
    return !failed;
  };
  const setStatus = async (targets: RankingRow[], status: RankingRow["status"]) => {
    const ok = await run(targets.map((row) => adminFetch(`/api/admin/businesses/${row.businessId}/status`, { method: "PATCH", body: { status } })));
    if (ok) setChecked(new Set());
  };
  const reanalyze = (row: RankingRow) => run([adminFetch(`/api/admin/businesses/${row.businessId}/reanalyze`, { method: "POST" })]);

  const onSheetAction = (action: SheetAction, row: RankingRow) => {
    if (action === "reanalyze") return void reanalyze(row);
    const status = action === "select" ? "selected" : action === "dismiss" ? "dismissed" : "new";
    void setStatus([row], status);
    if (action === "dismiss" || (mode === "selection" && action === "unselect")) setOpenId(null);
  };

  if (rows.length === 0) {
    return mode === "selection" ? (
      <EmptyState
        title="Aucun commerce sélectionné"
        body="Cochez des commerces dans un classement pour les retrouver ici."
        action={
          <Link href="/admin" className={ghostButtonClass}>
            Voir les recherches
          </Link>
        }
      />
    ) : (
      <EmptyState title="Aucun commerce" body={ERROR_MESSAGES.no_results} />
    );
  }

  return (
    <div>
      {mode === "search" && runner.interrupted ? (
        <div className="mb-5">
          <ErrorState message="L'analyse s'est interrompue." onRetry={runner.resume} />
        </div>
      ) : mode === "search" && counts.pending > 0 ? (
        <p role="status" className="mb-5 rounded-xl2 border border-sky/40 bg-sky/10 px-5 py-3 text-sm text-white">
          Analyse en cours — gardez cette page ouverte. {plural(counts.pending, "commerce restant", "commerces restants")}.
        </p>
      ) : null}
      {error ? (
        <div className="mb-5">
          <ErrorState message={error} />
        </div>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {mode === "search" ? (
          <div role="group" aria-label="Filtrer" className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={chipClass}>
                {label}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex min-h-11 items-center gap-2 text-sm text-mist">
            Trier par
            <select value={sort} onChange={(e) => setSort(e.target.value as RankingSort)} className="min-h-11 rounded-full border border-white/15 bg-ink-2 px-4 text-sm font-semibold text-white">
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {mode === "search" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm text-fog">
              <input type="checkbox" checked={showDismissed} onChange={(e) => setShowDismissed(e.target.checked)} className={checkboxClass} />
              Afficher les écartés
            </label>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="Aucun commerce dans ce filtre."
            body="Les commerces écartés ou d'une autre catégorie ne sont pas affichés."
            action={
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setShowDismissed(true);
                }}
                className={ghostButtonClass}
              >
                Voir tous les commerces
              </button>
            }
          />
        </div>
      ) : (
        <>
          {/* Wide screens: a table. */}
          <div className="glass mt-5 hidden overflow-hidden rounded-xl2 md:block">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-[0.15em] text-mist">
                <tr>
                  <th scope="col" className="w-12 py-3 pl-4">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Tout cocher" className={checkboxClass} />
                  </th>
                  <th scope="col" className="w-16 px-2 py-3 font-semibold">Note</th>
                  <th scope="col" className="w-[22%] px-3 py-3 font-semibold">Commerce</th>
                  <th scope="col" className="w-[16%] px-3 py-3 font-semibold">Site</th>
                  <th scope="col" className="w-[11%] px-3 py-3 font-semibold">Design</th>
                  <th scope="col" className="w-[10%] px-3 py-3 font-semibold">Contenu</th>
                  <th scope="col" className="w-16 px-3 py-3 font-semibold">Avis</th>
                  <th scope="col" className="px-3 py-3 pr-4 font-semibold">Pourquoi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visible.map((row) => (
                  <tr key={row.businessId} className={row.status === "dismissed" ? "opacity-60" : undefined}>
                    <td className="py-3 pl-4 align-top">
                      <input type="checkbox" checked={checked.has(row.businessId)} onChange={() => toggle(row.businessId)} aria-label={`Cocher ${row.name}`} className={`${checkboxClass} mt-1`} />
                    </td>
                    <td className="px-2 py-3 align-top">
                      <ScoreBadge row={row} />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <button type="button" onClick={() => setOpenId(row.businessId)} className={nameButtonClass}>
                        {row.name}
                      </button>
                      <span className="mt-1 block">
                        <StatusTag status={row.status} />
                      </span>
                    </td>
                    <td className="px-3 py-3 align-top text-fog [overflow-wrap:anywhere]">{siteCell(row)}</td>
                    <td className="px-3 py-3 align-top">
                      <LabelBadge label={row.analysis?.designLabel ?? null} />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <LabelBadge label={row.analysis?.contentLabel ?? null} />
                    </td>
                    <td className="px-3 py-3 align-top text-fog tabular-nums">{row.reviewCount ?? "—"}</td>
                    <td className="px-3 py-3 pr-4 align-top text-fog">
                      <span className={isPending(row) ? "text-mist" : undefined}>{whyCell(row)}</span>
                      {isFailed(row) ? <FailedActions row={row} busy={busy} onRetry={reanalyze} /> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones: one card per business. */}
          <ul className="mt-5 flex flex-col gap-3 md:hidden">
            {visible.map((row) => (
              <li key={row.businessId} className={`glass flex gap-3 rounded-xl2 p-4 ${row.status === "dismissed" ? "opacity-60" : ""}`}>
                <label className="-m-2 flex size-11 shrink-0 items-center justify-center">
                  <input type="checkbox" checked={checked.has(row.businessId)} onChange={() => toggle(row.businessId)} aria-label={`Cocher ${row.name}`} className={checkboxClass} />
                </label>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <button type="button" onClick={() => setOpenId(row.businessId)} className={`${nameButtonClass} min-h-11`}>
                      {row.name}
                    </button>
                    <ScoreBadge row={row} />
                  </div>
                  <p className="flex flex-wrap items-center gap-2 text-sm text-mist">
                    <span className="[overflow-wrap:anywhere]">{siteCell(row)}</span>
                    <StatusTag status={row.status} />
                  </p>
                  <p className="mt-2 text-sm text-fog">{whyCell(row)}</p>
                  {isFailed(row) ? <FailedActions row={row} busy={busy} onRetry={reanalyze} /> : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {visibleChecked.length > 0 ? (
        <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 bg-ink-2 px-4 py-3 sm:mx-0 sm:rounded-xl2 sm:border sm:px-5">
          {mode === "search" ? (
            <>
              <button type="button" disabled={busy} onClick={() => setStatus(visibleChecked, "selected")} className={primaryButtonClass}>
                Ajouter {plural(visibleChecked.length, "commerce", "commerces")} à la sélection
              </button>
              <button type="button" disabled={busy} onClick={() => setStatus(visibleChecked, "dismissed")} className={ghostButtonClass}>
                Écarter
              </button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => setStatus(visibleChecked, "new")} className={primaryButtonClass}>
              Retirer {plural(visibleChecked.length, "commerce", "commerces")} de la sélection
            </button>
          )}
        </div>
      ) : null}

      <BusinessSheet row={openRow} busy={busy} onAction={onSheetAction} onClose={() => setOpenId(null)} />
    </div>
  );
}
