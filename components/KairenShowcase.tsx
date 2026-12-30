import { ArrowUpRight } from "lucide-react";
import { kairenShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { Facts, MainScreen, ScreenGrid, frame } from "./Showcase";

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

        <MainScreen shot={main} className="mt-8" />

        <ScreenGrid screens={screens} columns={2} className="mt-12" />
        <Facts facts={facts} note="Real screens of Kairen, with demo data and invented apps. The booking app, in the film and in QA's pictures, is drawn." />
      </div>
    </section>
  );
}
