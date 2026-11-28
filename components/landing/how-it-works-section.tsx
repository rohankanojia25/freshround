"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, FileText, Sparkles, Sprout } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Share your background",
    body: "Upload your PDF or DOCX resume, or paste your work history. Answer a quick preference check—no LinkedIn scraping.",
  },
  {
    num: "02",
    title: "Wake up to matches",
    body: "Every morning at 8 AM see freshly funded startups that fit your skills, with a one-line reason why.",
  },
  {
    num: "03",
    title: "Review the note",
    body: "We find the verified founder email and draft a short note. Edit inline, or ask to make it shorter or more casual.",
  },
  {
    num: "04",
    title: "Send and follow up",
    body: "Tap Send from your own Gmail. Up to two polite follow-ups run only if you approve—and stop the second they reply.",
  },
] as const;

function StepPreviewCard({ stepIndex }: { stepIndex: number }) {
  if (stepIndex === 0) {
    return (
      <div className="space-y-3">
        <div className="ml-auto flex w-fit items-center gap-2 rounded-[18px] rounded-br-[4px] bg-[var(--ink)] px-3.5 py-2.5 text-xs text-[var(--paper)]">
          <FileText className="h-4 w-4 text-[var(--sunrise)]" aria-hidden="true" />
          <span className="font-mono">resume.pdf</span>
        </div>
        <div className="mr-auto max-w-[90%] rounded-[18px] rounded-bl-[4px] border border-[var(--border)] bg-[var(--paper)] p-3.5 text-sm text-[var(--ink)]">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--sprout)]">
            Freshround
          </p>
          <p className="mt-1">
            Got it. 6 years in B2B growth. Seed to Series A, remote OK?
          </p>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--sprout)]">
          3 fresh rounds for you today
        </p>
        {[
          { name: "Northwind Labs", meta: "SEED · $4M", top: true },
          { name: "Kestrel Pay", meta: "SERIES A · $12M", top: false },
          { name: "Harbor AI", meta: "PRE-SEED · $1.8M", top: false },
        ].map((c) => (
          <div
            key={c.name}
            className="flex items-center justify-between gap-2 rounded-[16px] border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2.5"
          >
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">{c.name}</p>
              <p className="font-mono text-[11px] text-[var(--muted)]">{c.meta}</p>
            </div>
            {c.top && (
              <span className="rounded-full bg-[var(--sunrise)]/25 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink)]">
                Top pick
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="space-y-2.5">
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--paper)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Draft v1
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] line-through decoration-[var(--muted)]/50">
            Hi Maya, congrats on Northwind&apos;s $4M seed. I&apos;ve led B2B growth
            across two startups and lifted trial-to-paid by 28%...
          </p>
          <div className="mt-2 flex gap-1.5 font-mono text-[10px]">
            <span className="rounded-full bg-[var(--ink)] px-2.5 py-0.5 text-[var(--paper)]">
              SEND
            </span>
            <span className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[var(--muted)]">
              EDIT
            </span>
            <span className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[var(--muted)]">
              SKIP
            </span>
          </div>
        </div>

        <div className="ml-auto w-fit rounded-[16px] rounded-br-[4px] bg-[var(--ink)] px-3 py-1.5 text-xs text-[var(--paper)]">
          make it shorter
        </div>

        <div className="rounded-[16px] border border-[var(--sprout)]/40 bg-[var(--paper)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--sprout)]">
            Draft v2 · 64 words
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]">
            Hi Maya — congrats on Northwind&apos;s $4M seed. I lifted trial-to-paid
            28% at my last B2B team and can help run your first growth experiments.
            Open to 15 mins next week?
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-[16px] border border-[var(--border)] bg-[var(--paper)] px-3.5 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--ink)]">
            To: maya@northwind.example
          </p>
          <p className="truncate font-mono text-[11px] text-[var(--muted)]">
            Follow-up 1 scheduled · Thu 9:30 AM
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--sprout)]/12 px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--sprout)]">
          Sent <Check className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>

      <div className="rounded-[16px] border border-[var(--sprout)] bg-[var(--sprout)]/[0.07] px-4 py-3">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--sprout)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Later that week</span>
        </div>
        <p className="mt-1 text-sm font-medium text-[var(--ink)]">
          Founder replied 🎉
        </p>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Follow-ups stopped automatically.
        </p>
      </div>
    </div>
  );
}

export function HowItWorksSection() {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveIndex(idx);
            }
          }
        },
        { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="border-y border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 md:py-36">
        <div className="max-w-[62ch]">
          <p className="eyebrow">How it works</p>
          <h2
            id="how-heading"
            className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
          >
            How Freshround <em className="italic text-[var(--sprout)]">works</em>
          </h2>
          <p className="mt-4 text-[var(--muted)]">
            Four quiet steps every morning—built to feel like an inbox, not a
            spreadsheet.
          </p>
        </div>

        {/* Desktop sticky-scroll layout */}
        <div className="mt-14 hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="space-y-8 lg:col-span-6">
            {STEPS.map((step, idx) => {
              const active = idx === activeIndex;
              return (
                <div
                  key={step.num}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer rounded-[20px] border p-7 transition-opacity duration-300 ${
                    active
                      ? "border-[var(--sprout)]/40 bg-[var(--paper)] opacity-100 shadow-[var(--shadow-card)]"
                      : "border-[var(--border)] bg-transparent opacity-55 hover:opacity-85"
                  }`}
                >
                  <div className="flex items-baseline gap-4">
                    <span
                      className={`font-heading text-5xl leading-none ${
                        active ? "text-[var(--sprout)]" : "text-[var(--muted)]"
                      }`}
                    >
                      {step.num}
                    </span>
                    <div>
                      <h3 className="font-heading text-3xl text-[var(--ink)]">
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-[46ch] text-base text-[var(--muted)]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <Sprout
                    className="h-4 w-4 text-[var(--sprout)]"
                    aria-hidden="true"
                  />
                  <span className="font-heading text-xl text-[var(--ink)]">
                    freshround
                  </span>
                </div>
                <span className="font-mono text-xs text-[var(--muted)]">
                  STEP {STEPS[activeIndex].num}
                </span>
              </div>

              <div className="min-h-[260px]">
                {prefersReduced ? (
                  <StepPreviewCard stepIndex={activeIndex} />
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeIndex}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                    >
                      <StepPreviewCard stepIndex={activeIndex} />
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile vertical stack */}
        <div className="mt-10 space-y-6 lg:hidden">
          {STEPS.map((step, idx) => (
            <div
              key={step.num}
              className="space-y-4 rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-heading text-4xl leading-none text-[var(--sprout)]">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-heading text-2xl text-[var(--ink)]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">{step.body}</p>
                </div>
              </div>

              <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4">
                <StepPreviewCard stepIndex={idx} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
