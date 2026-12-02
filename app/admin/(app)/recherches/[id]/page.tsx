import Link from "next/link";
import RankingTable from "@/components/admin/RankingTable";
import { EmptyState } from "@/components/admin/states";
import { ghostButtonClass } from "@/components/admin/styles";
import { requirePageSession } from "@/lib/admin/auth/session";
import { getDb } from "@/lib/admin/db/client";
import { getRanking } from "@/lib/admin/searches";

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export default async function RankingPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageSession();
  const { id } = await params;
  const ranking = await getRanking(getDb(), id, { includeDismissed: true });
  if (!ranking) {
    return (
      <EmptyState
        title="Cette recherche n'existe plus."
        body="Elle a peut-être été supprimée, ou l'adresse est incomplète."
        action={
          <Link href="/admin" className={ghostButtonClass}>
            Retour aux recherches
          </Link>
        }
      />
    );
  }
  const { search, rows } = ranking;
  return (
    <>
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-mist hover:text-white">
        ← Recherches
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-white [overflow-wrap:anywhere] sm:text-3xl">
        {capitalize(search.category)} · {search.radiusKm} km autour de {search.resolvedLocation}
      </h1>
      <p className="mt-2 text-sm text-mist tabular-nums">
        {plural(search.count, "commerce", "commerces")} · {plural(search.analyzed, "analysé", "analysés")}
      </p>
      {search.capped ? (
        <p className="mt-5 rounded-xl2 border border-amber/40 bg-amber/10 px-5 py-3 text-sm text-white">
          Google limite les résultats à 60. Réduisez le rayon ou précisez le type pour ne rien manquer.
        </p>
      ) : null}
      <div className="mt-8">
        <RankingTable rows={rows} mode="search" />
      </div>
      <p className="mt-8 text-xs text-mist">Données des commerces : Google Maps.</p>
    </>
  );
}
