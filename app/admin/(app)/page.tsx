import SearchForm from "@/components/admin/SearchForm";
import SearchList from "@/components/admin/SearchList";
import { blobStore } from "@/lib/admin/analysis/storage";
import { estimateSearchCostUsd } from "@/lib/admin/cost";
import { requirePageSession } from "@/lib/admin/auth/session";
import { getDb } from "@/lib/admin/db/client";
import { purgeExpiredBusinesses } from "@/lib/admin/retention";
import { listSearches } from "@/lib/admin/searches";

export default async function SearchesPage() {
  await requirePageSession();
  const db = getDb();
  // Housekeeping rides on the page the owner opens first; a failure here must not hide the searches.
  await purgeExpiredBusinesses(db, blobStore).catch((error) => console.error("[retention] purge failed", error));
  const searches = await listSearches(db);
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-white">Recherches</h1>
      <p className="mt-2 max-w-2xl text-sm text-mist">
        Cherchez les commerces d'une zone, puis classez-les selon ce que leur site mérite : une refonte ou rien.
      </p>
      <section aria-label="Nouvelle recherche" className="mt-8">
        <SearchForm cost={estimateSearchCostUsd()} />
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-mist">Recherches passées</h2>
        <SearchList searches={searches} />
      </section>
    </>
  );
}
