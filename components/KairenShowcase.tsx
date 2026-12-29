import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { kairenShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const frame = "overflow-hidden rounded-2xl border border-white/10 bg-ink-2";

/** Kairen's own section: real screens of its demo and the way to its public code. */
export default function KairenShowcase() {
  const { repository, setupGuide, lead, film, main, screens, facts } = kairenShowcase;
  return (
    <section id="kairen" className="relative border-t border-white/8 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Kairen, now on GitHub"
          title={
            <>
              One person. <span className="text-gradient">A whole AI engineering team.</span>
            </>
          }
          lead={lead}
        />
        <Reveal delay={0.24} className="mt-8 flex flex-wrap gap-4">
          <MagneticButton href={repository}>
            Get the code on GitHub
            <ArrowUpRight className="size-4" aria-hidden />
          </MagneticButton>
          <MagneticButton href={setupGuide} variant="ghost">
            Read the setup guide
          </MagneticButton>
        </Reveal>

        {/* Nothing of a film is downloaded before it is played, so the hidden one costs nothing. */}
        <Reveal className="mt-14">
          <video controls playsInline preload="none" aria-label={film.label} poster={film.wide.poster} src={film.wide.src} className={`hidden aspect-video w-full md:block ${frame}`} />
          <video controls playsInline preload="none" aria-label={film.label} poster={film.tall.poster} src={film.tall.src} className={`mx-auto aspect-[9/16] w-full max-w-sm md:hidden ${frame}`} />
        </Reveal>

        <Reveal className={`mt-8 ${frame}`}>
          <Image src={main.src} alt={main.alt} width={main.width} height={main.height} sizes="(min-width: 80rem) 1232px, 100vw" className="h-auto w-full" />
        </Reveal>

        <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
          {screens.map((screen) => (
            <Reveal key={screen.src} as="li">
              <div className={`aspect-[16/10] ${frame}`}>
                <Image src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} sizes="(min-width: 80rem) 600px, (min-width: 48rem) 50vw, 100vw" className="h-auto w-full" />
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
        <p className="mt-10 text-xs text-mist">Real screens of Kairen, with demo data and invented apps. The booking app, in the film and in QA&apos;s pictures, is drawn.</p>
      </div>
    </section>
  );
}
