"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-fog transition hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:text-white";

export default function AdminNav({ selectedCount }: { selectedCount: number }) {
  const pathname = usePathname();
  const [leaving, setLeaving] = useState(false);
  const onSelection = pathname.startsWith("/admin/selection");

  const logout = async () => {
    setLeaving(true);
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    window.location.assign("/admin/login");
  };

  return (
    <header className="border-b border-white/10 bg-ink-2">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
        <Link href="/admin" className="mr-auto flex min-h-11 items-center gap-3">
          <Image src="/logo.png" alt="KNR Platforms" width={103} height={24} className="h-6 w-auto brightness-0 invert" priority />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-mist">Back office</span>
        </Link>
        <nav aria-label="Back office" className="order-3 -mx-2 flex w-full items-center sm:order-2 sm:w-auto">
          <Link href="/admin" aria-current={onSelection ? undefined : "page"} className={linkClass}>
            Recherches
          </Link>
          <Link href="/admin/selection" aria-current={onSelection ? "page" : undefined} className={linkClass}>
            Sélection
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs tabular-nums text-white">
              {selectedCount}
              <span className="sr-only"> {selectedCount > 1 ? "commerces sélectionnés" : "commerce sélectionné"}</span>
            </span>
          </Link>
        </nav>
        <button type="button" onClick={logout} disabled={leaving} className={`${linkClass} order-2 -mr-2 text-mist disabled:opacity-50 sm:order-3`}>
          Se déconnecter
        </button>
      </div>
    </header>
  );
}
