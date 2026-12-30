"use client";

import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import MagneticButton from "./MagneticButton";
import Offers from "./Offers";

const headline = ["We", "build", "custom", "AI", "platforms."];
const accented = new Set([3, 4]);

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-36 pb-10 sm:pt-44">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(47,139,255,0.18),transparent_70%)]" />

      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
        <h1 className="mx-auto max-w-5xl text-[2.9rem] font-bold leading-[0.98] text-white sm:text-7xl lg:text-8xl xl:text-[7.5rem]">
          {headline.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-top">
              <motion.span
                initial={{ y: "110%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1.1, delay: 0.25 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className={`mr-[0.22em] inline-block ${accented.has(i) ? "text-gradient" : ""}`}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-mist sm:text-xl"
        >
          And the websites, native apps and serious games that go with them. We run our own products, and we build yours to measure, whether you are a large company or a small one.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.05, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <MagneticButton href="#contact" className="min-h-14 px-8 text-base">
            Tell us about your project
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </MagneticButton>
          <MagneticButton href="#products" variant="ghost" className="min-h-14 px-8 text-base">
            See what we have built
          </MagneticButton>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto mt-16 max-w-7xl px-4 sm:mt-20 sm:px-6"
      >
        <Offers />
      </motion.div>
    </section>
  );
}
