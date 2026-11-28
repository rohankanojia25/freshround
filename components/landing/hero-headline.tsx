"use client";

import { motion, useReducedMotion } from "framer-motion";

const WORDS = ["They", "just", "raised.", "Now", "they're", "hiring", "you."];

export function HeroHeadline() {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <h1 className="font-heading text-4xl leading-[1.08] tracking-tight text-[var(--text)] sm:text-6xl">
        They just raised. Now they&apos;re hiring you.
      </h1>
    );
  }

  return (
    <h1 className="font-heading text-4xl leading-[1.08] tracking-tight text-[var(--text)] sm:text-6xl">
      {WORDS.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            delay: index * 0.05,
            ease: "easeOut",
          }}
          className="mr-[0.22em] inline-block"
        >
          {word}
        </motion.span>
      ))}
    </h1>
  );
}
