"use client";

import { useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";

const ANNOTATIONS = [
  "Specific opener",
  "Proof with a number",
  "Easy ask",
  "Under 120 words",
];

export function EmailDifferenceSection() {
  const prefersReduced = useReducedMotion();
  const [glow, setGlow] = useState({ x: 0, y: 0, visible: false });

  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setGlow({
      x: e.clientX - rect.left - 220,
      y: e.clientY - rect.top - 220,
      visible: true,
    });
  }

  function handlePointerLeave() {
    setGlow((prev) => ({ ...prev, visible: false }));
  }

  return (
    <section
      aria-labelledby="email-diff-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="paper-grain relative overflow-hidden bg-[var(--ink)] text-[var(--paper)]"
    >
      {/* Desktop cursor-following soft glow */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-[440px] w-[440px] rounded-full transition-opacity duration-300"
          style={{
            opacity: glow.visible ? 1 : 0,
            transform: `translate3d(${glow.x}px, ${glow.y}px, 0)`,
            background:
              "radial-gradient(circle, rgba(31, 122, 85, 0.22) 0%, rgba(242, 166, 90, 0.1) 42%, transparent 72%)",
          }}
        />
      )}

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6 md:py-28">
        <div className="max-w-[62ch]">
          <p className="eyebrow">The email difference</p>
          <h2
            id="email-diff-heading"
            className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--paper)]"
          >
            Not another{" "}
            <em className="italic text-[var(--sprout)]">generic</em> template.
          </h2>
          <p className="mt-4 text-[var(--paper)]/75">
            Founders delete buzzword-heavy cold emails in two seconds. Freshround
            writes like a thoughtful builder who actually read their announcement.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Left: Generic AI email */}
          <div className="card-hover rounded-[20px] border border-[var(--paper)]/15 bg-[var(--paper)]/[0.04] p-6 opacity-75">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--paper)]/10 pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--paper)]/60">
                Generic AI email
              </span>
              <span className="font-mono text-[11px] text-[var(--paper)]/50">
                218 words
              </span>
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-[var(--paper)]/65">
              <p className="font-mono text-xs text-[var(--paper)]/50">
                Subject: Passionate Candidate Seeking Exciting Opportunity!!
              </p>
              <p className="line-through decoration-[var(--paper)]/35">
                I hope this email finds you well. I am writing to express my deep
                enthusiasm for synergy and to leverage my dynamic skill set at your
                esteemed organization.
              </p>
              <p className="line-through decoration-[var(--paper)]/35">
                With a proven track record of delving into cross-functional
                initiatives, I am confident I can bring tremendous value and drive
                impactful paradigms across your entire business.
              </p>
              <p>Please find my attached CV for your kind perusal.</p>
            </div>
          </div>

          {/* Right: Freshround email */}
          <div className="card-hover rounded-[20px] border border-[var(--sprout)]/60 bg-[var(--paper)] p-6 text-[var(--ink)] shadow-[var(--shadow-card)]">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--sprout)]">
                Freshround email
              </span>
              <span className="font-mono text-[11px] text-[var(--muted)]">
                94 words
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pb-4">
              {ANNOTATIONS.map((tag, idx) => (
                <motion.span
                  key={tag}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.3,
                    delay: idx * 0.14,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="rounded-full bg-[var(--sunrise)]/30 px-3 py-1 font-mono text-[11px] font-medium text-[var(--ink)]"
                >
                  {tag}
                </motion.span>
              ))}
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-[var(--ink)]">
              <p className="font-mono text-xs text-[var(--muted)]">
                Subject: growth at northwind
              </p>
              <p>
                Hi Maya — saw Northwind&apos;s $4M seed announcement yesterday and
                tried your new onboarding checklist.
              </p>
              <p>
                At my last B2B SaaS team, I rebuilt activation emails and lifted
                trial-to-paid conversion 28% in two quarters.
              </p>
              <p>Open to a 15-minute call next week?</p>
              <p className="text-xs text-[var(--muted)]">
                Not relevant? Just reply &apos;no&apos; and I won&apos;t follow up.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
