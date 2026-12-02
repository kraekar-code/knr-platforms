import Link from "next/link";
import type { SearchSummary } from "@/lib/admin/searches";
import { EmptyState } from "./states";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export default function SearchList({ searches }: { searches: SearchSummary[] }) {
  if (searches.length === 0) {
    return <EmptyState title="Aucune recherche pour l'instant" body="Lancez votre première recherche ci-dessus." />;
  }
  return (
    <ul className="flex flex-col gap-3">
      {searches.map((search) => {
        const done = search.analyzed >= search.count;
        return (
          <li key={search.id}>
            <Link
              href={`/admin/recherches/${search.id}`}
              className="glass flex flex-col gap-2 rounded-xl2 px-5 py-4 transition hover:border-white/30 sm:flex-row sm:items-center sm:gap-6"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-display font-semibold text-white [overflow-wrap:anywhere]">
                  {capitalize(search.category)} · {search.radiusKm} km autour de {search.resolvedLocation}
                </span>
                <span className="mt-1 block text-sm text-mist">{dateFormat.format(search.createdAt)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-4 text-sm tabular-nums">
                <span className="text-fog">{plural(search.count, "commerce", "commerces")}</span>
                <span className={done ? "text-mint" : "text-amber"}>{plural(search.analyzed, "analysé", "analysés")}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
