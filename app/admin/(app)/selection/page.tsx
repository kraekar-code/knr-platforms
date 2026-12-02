import RankingTable from "@/components/admin/RankingTable";
import { requirePageSession } from "@/lib/admin/auth/session";
import { getDb } from "@/lib/admin/db/client";
import { getSelection } from "@/lib/admin/searches";

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export default async function SelectionPage() {
  await requirePageSession();
  const rows = await getSelection(getDb());
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-white">Sélection</h1>
      <p className="mt-2 max-w-2xl text-sm text-mist">
        {rows.length > 0
          ? `${plural(rows.length, "commerce retenu", "commerces retenus")} pour une proposition de design.`
          : "Les commerces que vous retenez pour une proposition de design."}
      </p>
      <div className="mt-8">
        <RankingTable rows={rows} mode="selection" />
      </div>
      {rows.length > 0 ? <p className="mt-8 text-xs text-mist">Données des commerces : Google Maps.</p> : null}
    </>
  );
}
