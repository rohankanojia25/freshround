"use client";

import { motion, useReducedMotion } from "framer-motion";

const WORDS = [
  { text: "Get", accent: false },
  { text: "hired", accent: false },
  { text: "by", accent: false },
  { text: "startups", accent: false },
  { text: "that", accent: false },
  { text: "just", accent: true },
  { text: "raised.", accent: true },
];

export function HeroHeadline() {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <h1 className="font-heading text-[clamp(2.6rem,7.4vw,5.4rem)] leading-[0.98] tracking-[-0.045em] text-[var(--ink)]">
        Get hired by startups that <em>just raised.</em>
      </h1>
    );
  }

  return (
    <h1
      aria-label="Get hired by startups that just raised."
      className="font-heading text-[clamp(2.6rem,7.4vw,5.4rem)] leading-[0.98] tracking-[-0.045em] text-[var(--ink)]"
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
            <em>{word.text}</em>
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
