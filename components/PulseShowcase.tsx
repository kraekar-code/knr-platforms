import Image from "next/image";
import { pulseShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { Facts, MainScreen, ScreenGrid } from "./Showcase";

/** Pulse's own section: the proof that we build native macOS apps. */
export default function PulseShowcase() {
  const { lead, main, menuBar, screens, facts } = pulseShowcase;
  return (
    <section id="pulse" className="relative border-t border-white/8 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Pulse, a native macOS app"
          title={
            <>
              Your Mac, <span className="text-gradient">in good shape.</span>
            </>
          }
          lead={lead}
        />
        <Reveal delay={0.24} className="mt-8">
          <MagneticButton href="#contact" variant="ghost">
            Ask us for a native app
          </MagneticButton>
        </Reveal>
        <MainScreen shot={main} />
        <ScreenGrid screens={screens} columns={2} />
        <div className="mt-16 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-5">
            <h3 className="text-xl font-semibold text-white">{menuBar.title}</h3>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-mist">{menuBar.text}</p>
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-7">
            <Image src={menuBar.src} alt={menuBar.alt} width={menuBar.width} height={menuBar.height} sizes="320px" className="mx-auto h-auto w-full max-w-80" />
          </Reveal>
        </div>
        <Facts facts={facts} note="Pulse's interface, which is in French, redrawn from its code with demo data." />
      </div>
    </section>
  );
}
