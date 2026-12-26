import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { couacStreetShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const frame = "overflow-hidden rounded-2xl border border-white/10 bg-ink-2";

/** Couac Street's own section: real screens of the board game and the way to its public code. */
export default function CouacStreetShowcase() {
  const { repository, status, lead, main, phones, screens, facts } = couacStreetShowcase;
  return (
    <section id="couac-street" className="relative border-t border-white/8 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Couac Street, a serious game"
          title={
            <>
              Learn to invest. <span className="text-gradient">Down at the duck pond.</span>
            </>
          }
          lead={lead}
        />
        <Reveal delay={0.24} className="mt-8 flex flex-wrap items-center gap-4">
          <MagneticButton href={repository}>
            Get the code on GitHub
            <ArrowUpRight className="size-4" aria-hidden />
          </MagneticButton>
          <MagneticButton href="#contact" variant="ghost">
            Ask us for a game
          </MagneticButton>
          <p className="flex items-center gap-2 text-sm font-medium text-white">
            <span className="size-1.5 rounded-full bg-amber" aria-hidden />
            {status}
          </p>
        </Reveal>

        <Reveal className={`mt-14 ${frame}`}>
          <Image src={main.src} alt={main.alt} width={main.width} height={main.height} sizes="(min-width: 80rem) 1232px, 100vw" className="h-auto w-full" />
        </Reveal>

        <div className="mt-16 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-7">
            <Image src={phones.src} alt={phones.alt} width={phones.width} height={phones.height} sizes="(min-width: 80rem) 700px, (min-width: 64rem) 58vw, 100vw" className="h-auto w-full" />
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-5">
            <h3 className="text-xl font-semibold text-white">{phones.title}</h3>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-mist">{phones.text}</p>
          </Reveal>
        </div>

        <ul className="mt-16 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-3">
          {screens.map((screen) => (
            <Reveal key={screen.src} as="li">
              <div className={frame}>
                <Image src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} sizes="(min-width: 80rem) 390px, (min-width: 48rem) 33vw, 100vw" className="h-auto w-full" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-white">{screen.title}</h3>
              <p className="mt-2 max-w-lg text-base leading-relaxed text-mist">{screen.text}</p>
            </Reveal>
          ))}
        </ul>

        <ul className="mt-16 grid grid-cols-1 gap-8 border-t border-white/8 pt-10 md:grid-cols-3">
          {facts.map((fact) => (
            <li key={fact.title}>
              <h3 className="text-base font-semibold text-white">{fact.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{fact.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-xs text-mist">Real screens of Couac Street, with invented players. A game, not financial advice.</p>
      </div>
    </section>
  );
}
