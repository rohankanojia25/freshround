"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play, RotateCcw, Send, Sparkles } from "lucide-react";

const STEPS = [
  {
    id: "signal",
    label: "Daily match",
    content: "🌱 Fresh round: [Startup] raised $4M seed",
    detail: "San Francisco · Remote-friendly · Hiring founding engineers",
  },
  {
    id: "reason",
    label: "Why you fit",
    content:
      "You shipped TypeScript + Postgres billing workflows at a fintech team — matches their seed roadmap.",
  },
  {
    id: "draft",
    label: "AI draft · Ready for your review",
    content:
      "Hi [Founder], congrats on the $4M seed. I built TypeScript/Postgres billing pipelines at [PrevCo] and would love to help ship your v2. Open to a 10-min chat this week?\n\nNot relevant? Just reply 'no' and I won't follow up.",
  },
];

export function HeroChatCard() {
  const prefersReduced = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(1);
  const [paused, setPaused] = useState(false);
  const effectiveCount = prefersReduced ? 3 : visibleCount;

  useEffect(() => {
    if (prefersReduced || paused || visibleCount >= 3) return;

    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(3, prev + 1));
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [prefersReduced, paused, visibleCount]);

  function handleReplay() {
    setPaused(false);
    setVisibleCount(1);
  }

  return (
    <div
      className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
      aria-label="Interactive preview of Freshround match and email draft"
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--primary)]"
            aria-hidden="true"
          />
          <span className="text-sm font-medium text-[var(--text)]">
            Morning Digest · 8:30 AM
          </span>
        </div>

        <div className="flex items-center gap-1">
          {!prefersReduced && effectiveCount < 3 && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play preview" : "Pause preview"}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] px-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              )}
            </button>
          )}
          {!prefersReduced && effectiveCount >= 3 && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay preview"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] px-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {STEPS.slice(0, effectiveCount).map((step, index) => (
          <motion.div
            key={step.id}
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className={`rounded-[12px] border p-3.5 ${
              index === 0
                ? "border-[var(--primary)]/30 bg-[var(--bg)]"
                : index === 1
                  ? "border-[var(--border)] bg-[var(--bg)]"
                  : "border-[var(--accent)]/40 bg-[var(--bg)]"
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
              {index === 1 && (
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              )}
              <span>{step.label}</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text)]">
              {step.content}
            </p>
            {step.detail && (
              <p className="mt-1 text-xs text-[var(--muted)]">{step.detail}</p>
            )}
          </motion.div>
        ))}

        {effectiveCount >= 3 && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.1 }}
            className="flex flex-wrap items-center justify-between gap-2 pt-1"
          >
            <span className="text-xs text-[var(--muted)]">
              To: founder@[startup].com
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex min-h-[36px] items-center rounded-[12px] border border-[var(--border)] px-3 text-xs font-medium text-[var(--muted)]">
                Make shorter
              </span>
              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] bg-[var(--primary)] px-3.5 text-xs font-medium text-[var(--primary-foreground)]">
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Send
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
