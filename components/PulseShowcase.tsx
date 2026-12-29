import { pulseShowcase } from "@/lib/site";
import MagneticButton from "./MagneticButton";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { Facts, MainScreen, ScreenGrid } from "./Showcase";

/** Pulse's own section: the proof that we build native macOS apps. */
export default function PulseShowcase() {
  const { lead, main, screens, facts } = pulseShowcase;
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
        <ScreenGrid screens={screens} columns={3} />
        <Facts facts={facts} note="Real screens of Pulse, which is in French, on a MacBook Pro." />
      </div>
    </section>
  );
}
