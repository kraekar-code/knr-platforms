"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { offers } from "@/lib/site";
import { frame } from "./Showcase";

type Offer = (typeof offers)[number];

function Example({ offer }: { offer: Offer }) {
  return (
    <Link href={offer.href} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white hover:text-sky">
      {offer.example}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/** What we make, shown with real products: one large screen and four tabs from `md`, a plain list on phones. */
export default function Offers() {
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent) => {
    const last = offers.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setIndex(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <div className="hidden md:block">
        <div role="tablist" aria-label="What we build" onKeyDown={onKeyDown} className="grid grid-cols-4 gap-6">
          {offers.map((o, i) => (
            <button
              key={o.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`offer-tab-${o.id}`}
              aria-selected={i === index}
              aria-controls={`offer-${o.id}`}
              tabIndex={i === index ? 0 : -1}
              onClick={() => setIndex(i)}
              className={`flex flex-col border-t-2 pt-5 text-left transition-colors duration-300 ${i === index ? "border-sky" : "border-white/15 hover:border-white/50"}`}
            >
              <span className="font-display text-lg font-semibold text-white lg:text-xl">{o.title}</span>
              <span className="mt-2 text-sm leading-relaxed text-mist">{o.text}</span>
            </button>
          ))}
        </div>
        {offers.map((o, i) => (
          <div key={o.id} role="tabpanel" id={`offer-${o.id}`} aria-labelledby={`offer-tab-${o.id}`} hidden={i !== index} className="mt-8">
            <div className={`relative aspect-[16/10] ${frame}`}>
              <Image src={o.src} alt={o.alt} fill priority={i === 0} sizes="(min-width: 80rem) 1232px, 100vw" className="object-contain" />
            </div>
            <div className="mt-3 text-right">
              <Example offer={o} />
            </div>
          </div>
        ))}
      </div>

      <ul className="space-y-12 md:hidden">
        {offers.map((o) => (
          <li key={o.id}>
            <div className={frame}>
              <Image src={o.src} alt={o.alt} width={o.width} height={o.height} sizes="100vw" className="h-auto w-full" />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-white">{o.title}</h2>
            <p className="mt-2 text-base leading-relaxed text-mist">{o.text}</p>
            <Example offer={o} />
          </li>
        ))}
      </ul>
    </>
  );
}
