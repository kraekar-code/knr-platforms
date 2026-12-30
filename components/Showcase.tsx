import Image from "next/image";
import Reveal from "./Reveal";

/** The one frame every screenshot sits in. */
export const frame = "overflow-hidden rounded-2xl border border-white/10 bg-ink-2";

export type Shot = { src: string; width: number; height: number; alt: string };
export type CaptionedShot = Shot & { title: string; text: string };

/** A product's main screen, as wide as the page's content. */
export function MainScreen({ shot, className = "mt-14" }: { shot: Shot; className?: string }) {
  return (
    <Reveal className={`${className} ${frame}`}>
      <Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes="(min-width: 80rem) 1232px, 100vw" className="h-auto w-full" />
    </Reveal>
  );
}

/** Screens with their caption below. In two columns they share one 16:10 height, so a taller one is cut at the bottom. */
export function ScreenGrid({ screens, columns, className = "mt-16" }: { screens: CaptionedShot[]; columns: 2 | 3; className?: string }) {
  const two = columns === 2;
  return (
    <ul className={`${className} grid grid-cols-1 gap-x-8 gap-y-12 ${two ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
      {screens.map((screen) => (
        <Reveal key={screen.src} as="li">
          <div className={`${two ? "aspect-[16/10]" : ""} ${frame}`}>
            <Image
              src={screen.src}
              alt={screen.alt}
              width={screen.width}
              height={screen.height}
              sizes={two ? "(min-width: 80rem) 600px, (min-width: 48rem) 50vw, 100vw" : "(min-width: 80rem) 390px, (min-width: 48rem) 33vw, 100vw"}
              className="h-auto w-full"
            />
          </div>
          <h3 className="mt-5 text-xl font-semibold text-white">{screen.title}</h3>
          <p className="mt-2 max-w-lg text-base leading-relaxed text-mist">{screen.text}</p>
        </Reveal>
      ))}
    </ul>
  );
}

/** Three short facts that close a product's section, and what its screens show. */
export function Facts({ facts, note }: { facts: { title: string; text: string }[]; note: string }) {
  return (
    <>
      <ul className="mt-16 grid grid-cols-1 gap-8 border-t border-white/8 pt-10 md:grid-cols-3">
        {facts.map((fact) => (
          <li key={fact.title}>
            <h3 className="text-base font-semibold text-white">{fact.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-mist">{fact.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-xs text-mist">{note}</p>
    </>
  );
}
