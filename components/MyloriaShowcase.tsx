import { myloriaShowcase } from "@/lib/site";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { Facts, ScreenGrid, frame } from "./Showcase";

/** MyLoria's own section: a first look at the family race we are building. */
export default function MyloriaShowcase() {
  const { lead, film, screens, facts } = myloriaShowcase;
  return (
    <section id="myloria" className="relative border-t border-white/8 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="MyLoria, in progress"
          title={
            <>
              Race across France. <span className="text-gradient">One right answer at a time.</span>
            </>
          }
          lead={lead}
        />
        {/* The film has no sound, and nothing of it is downloaded before it is played. */}
        <Reveal className="mt-14">
          <video controls muted playsInline preload="none" aria-label={film.label} poster={film.poster} src={film.src} className={`aspect-video w-full ${frame}`} />
        </Reveal>
        <ScreenGrid screens={screens} columns={3} />
        <Facts facts={facts} note="Real images of MyLoria's 3D demonstration, which is in French, with invented players and scores." />
      </div>
    </section>
  );
}
