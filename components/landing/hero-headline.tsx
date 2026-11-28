"use client";

import { motion, useReducedMotion } from "framer-motion";

const WORDS = [
  { text: "They", accent: false },
  { text: "just", accent: false },
  { text: "raised.", accent: false },
  { text: "Now", accent: false },
  { text: "they're", accent: false },
  { text: "hiring", accent: true },
  { text: "you.", accent: true },
];

export function HeroHeadline() {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <h1 className="font-heading text-[clamp(2.8rem,7vw,5.6rem)] leading-[1.0] tracking-[-0.02em] text-[var(--ink)]">
        They just raised. Now they&apos;re{" "}
        <em className="italic text-[var(--sprout)]">hiring you</em>.
      </h1>
    );
  }

  return (
    <h1
      aria-label="They just raised. Now they're hiring you."
      className="font-heading text-[clamp(2.8rem,7vw,5.6rem)] leading-[1.0] tracking-[-0.02em] text-[var(--ink)]"
    >
      {WORDS.map((word, index) => (
        <motion.span
          key={`${word.text}-${index}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            delay: index * 0.06,
            ease: [0.22, 1, 0.36, 1],
          }}
          aria-hidden="true"
          className="inline-block"
        >
          {word.accent ? (
            <em className="italic text-[var(--sprout)]">{word.text}</em>
          ) : (
            word.text
          )}
        </motion.span>
      )).flatMap((node, index) =>
        index < WORDS.length - 1 ? [node, " "] : [node]
      )}
    </h1>
  );
}
