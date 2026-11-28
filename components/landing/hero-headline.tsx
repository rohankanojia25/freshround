"use client";

import { motion, useReducedMotion } from "framer-motion";

const WORDS = [
  { text: "They", accent: false },
  { text: "just", accent: false },
  { text: "raised.", accent: false },
  { text: "Now", accent: false },
  { text: "they're", accent: false },
  { text: "hiring", accent: true },
  { text: "you.", accent: false },
];

export function HeroHeadline() {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <h1 className="font-heading text-[clamp(2.8rem,7vw,5.6rem)] leading-[1.0] tracking-[-0.02em] text-[var(--ink)]">
        They just raised. Now they&apos;re{" "}
        <em className="italic text-[var(--sprout)]">hiring</em> you.
      </h1>
    );
  }

  return (
    <h1 className="font-heading text-[clamp(2.8rem,7vw,5.6rem)] leading-[1.0] tracking-[-0.02em] text-[var(--ink)]">
      {WORDS.map((word, index) => (
        <motion.span
          key={`${word.text}-${index}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            delay: index * 0.05,
            ease: "easeOut",
          }}
          className="mr-[0.22em] inline-block"
        >
          {word.accent ? (
            <em className="italic text-[var(--sprout)]">{word.text}</em>
          ) : (
            word.text
          )}
        </motion.span>
      ))}
    </h1>
  );
}
