import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { couacStreetShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { Facts, MainScreen, ScreenGrid } from "./Showcase";

/** Couac Street's own section: real screens of the board game and the way to play it. */
export default function CouacStreetShowcase() {
  const { play, lead, main, phones, screens, facts } = couacStreetShowcase;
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
          <MagneticButton href={play}>
            Play Couac Street
            <ArrowUpRight className="size-4" aria-hidden />
          </MagneticButton>
          <MagneticButton href="#contact" variant="ghost">
            Ask us for a game
          </MagneticButton>
        </Reveal>

        <MainScreen shot={main} />

        <div className="mt-16 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-7">
            <Image src={phones.src} alt={phones.alt} width={phones.width} height={phones.height} sizes="(min-width: 80rem) 700px, (min-width: 64rem) 58vw, 100vw" className="h-auto w-full" />
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-5">
            <h3 className="text-xl font-semibold text-white">{phones.title}</h3>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-mist">{phones.text}</p>
          </Reveal>
        </div>

        <ScreenGrid screens={screens} columns={3} />
        <Facts facts={facts} note="Real screens of Couac Street, with invented players. A game, not financial advice." />
      </div>
    </section>
  );
}
