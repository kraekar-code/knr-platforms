"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { adminFetch } from "@/lib/admin/client";
import { CATEGORY_SUGGESTIONS, RADIUS_DEFAULT_KM, RADIUS_MAX_KM, RADIUS_MIN_KM } from "@/lib/admin/config";
import { ErrorState } from "./states";
import { fieldClass, ghostButtonClass, labelClass, panelClass, primaryButtonClass } from "./styles";

type Candidate = { label: string; location: { lat: number; lng: number } };
type Cost = { min: number; max: number };

const usd = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function SearchForm({ cost }: { cost: Cost }) {
  const router = useRouter();
  const listId = useId();
  const [place, setPlace] = useState("");
  const [radiusKm, setRadiusKm] = useState(RADIUS_DEFAULT_KM);
  const [category, setCategory] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);

  const launch = async (candidate: Candidate) => {
    setPending(true);
    setError(null);
    const created = await adminFetch<{ searchId: string }>("/api/admin/searches", {
      method: "POST",
      body: { queryLocation: place.trim(), resolvedLocation: candidate.label, center: candidate.location, radiusKm, category: category.trim() },
    });
    if (created.ok) {
      router.push(`/admin/recherches/${created.data.searchId}`);
      return;
    }
    setError(created.message);
    setPending(false);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setCandidates(null);
    const found = await adminFetch<Candidate[]>(`/api/admin/geocode?q=${encodeURIComponent(place.trim())}`);
    if (!found.ok) {
      setError(found.message);
      setPending(false);
      return;
    }
    if (found.data.length === 1) {
      await launch(found.data[0]);
      return;
    }
    setCandidates(found.data);
    setPending(false);
  };

  return (
    <form onSubmit={onSubmit} className={panelClass} aria-busy={pending}>
      <div className="grid gap-5 md:grid-cols-3">
        <label className="block">
          <span className={labelClass}>Lieu</span>
          <input
            value={place}
            onChange={(e) => {
              setPlace(e.target.value);
              setCandidates(null);
            }}
            required
            maxLength={200}
            placeholder="67000 ou Strasbourg"
            autoComplete="off"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Type de commerce</span>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            maxLength={100}
            list={listId}
            placeholder="coiffeur"
            autoComplete="off"
            className={fieldClass}
          />
          <datalist id={listId}>
            {CATEGORY_SUGGESTIONS.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className={`${labelClass} flex items-baseline justify-between`}>
            Rayon (km)
            <output className="text-sm tracking-normal text-white tabular-nums">{radiusKm} km</output>
          </span>
          <input
            type="range"
            min={RADIUS_MIN_KM}
            max={RADIUS_MAX_KM}
            step={1}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="mt-2 h-12 w-full accent-sky"
          />
        </label>
      </div>

      {candidates ? (
        <fieldset className="mt-6">
          <legend className={labelClass}>Quel lieu ?</legend>
          <ul className="mt-3 flex flex-col gap-2">
            {candidates.map((candidate) => (
              <li key={`${candidate.label}-${candidate.location.lat}-${candidate.location.lng}`}>
                <button type="button" disabled={pending} onClick={() => launch(candidate)} className={`${ghostButtonClass} w-full justify-start rounded-xl2 py-3 text-left`}>
                  {candidate.label}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}

      {error ? (
        <div className="mt-6">
          <ErrorState message={error} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Recherche en cours…" : "Lancer la recherche"}
        </button>
        <p className="text-sm text-mist">
          Coût estimé : entre {usd.format(cost.min)} et {usd.format(cost.max)} $
        </p>
      </div>
    </form>
  );
}
