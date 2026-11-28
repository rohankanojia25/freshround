"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Inbox, Mail } from "lucide-react";

const APPLICANT_ROWS = [
  { name: "Jordan P.", num: "1,281", status: "Under review", highlight: false },
  { name: "Priya S.", num: "1,282", status: "Under review", highlight: false },
  { name: "Alex M.", num: "1,283", status: "Under review", highlight: false },
  { name: "You", num: "1,284", status: "Under review", highlight: true },
  { name: "Samira K.", num: "1,285", status: "Submitted", highlight: false },
  { name: "Lucas R.", num: "1,286", status: "Submitted", highlight: false },
  { name: "Mei T.", num: "1,287", status: "Submitted", highlight: false },
  { name: "Devon W.", num: "1,288", status: "Submitted", highlight: false },
];

const FOUNDER_REPLIES = [
  {
    sender: "Maya Chen · Northwind Labs",
    subject: "Re: saw your seed round, quick idea",
    snippet: "Thanks for reaching out — love the onboarding work. Free Thursday at 2?",
    time: "9:14 AM",
    glow: true,
  },
  {
    sender: "Arjun Mehta · Kestrel Pay",
    subject: "Re: fintech billing pipelines",
    snippet: "Short and specific, appreciate it. Looping in our CTO for a quick intro.",
    time: "11:02 AM",
    glow: false,
  },
  {
    sender: "Elena Novak · Harbor AI",
    subject: "Re: growth + founding ops",
    snippet: "Good timing, we haven't posted this publicly yet. Send over a few slots.",
    time: "Yesterday",
    glow: false,
  },
];

export function WhyItWorksSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      aria-labelledby="why-it-works-heading"
      className="border-t border-[var(--border)] bg-[var(--paper)] py-20 md:py-28"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="max-w-[62ch]">
          <p className="eyebrow">The odds</p>
          <h2
            id="why-it-works-heading"
            className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
          >
            Stop being applicant{" "}
            <em className="italic text-[var(--sprout)]">1,284</em>.
          </h2>
          <p className="mt-4 text-[var(--muted)]">
            Founders at freshly funded startups read their own inbox. A short,
            specific note gets there before the job post does.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Left card: The job board way */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 1 }}
            whileInView={prefersReduced ? undefined : { opacity: 0.78 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] grayscale-[35%]"
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                The job board way
              </span>
              <span className="rounded-full bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                ATS Queue
              </span>
            </div>

            <div
              className="space-y-1.5 text-xs sm:text-sm"
              style={{
                maskImage:
                  "linear-gradient(to bottom, black 58%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, black 58%, transparent 100%)",
              }}
            >
              {APPLICANT_ROWS.map((row, idx) => (
                <div
                  key={row.num}
                  className={`flex items-center justify-between gap-2 rounded-[12px] px-3 py-2 ${
                    row.highlight
                      ? "border border-[var(--ink)]/20 bg-[var(--paper)] font-semibold text-[var(--ink)]"
                      : "text-[var(--muted)]"
                  } ${idx >= 6 ? "blur-[1px]" : ""}`}
                >
                  <span className="truncate">
                    {row.name} ·{" "}
                    <span className="font-mono text-[11px]">
                      applicant {row.num}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px]">
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right card: The Freshround way */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]"
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider text-[var(--ink)]">
                  The Freshround way
                </span>
              </div>
              <span className="rounded-full bg-[var(--sprout)]/12 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--sprout)]">
                3 unread replies
              </span>
            </div>
            <p className="-mt-2 mb-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
              Example inbox · illustrative names
            </p>

            <div className="space-y-3">
              {FOUNDER_REPLIES.map((reply) => (
                <div
                  key={reply.sender}
                  className={`rounded-[16px] border p-3.5 transition-colors ${
                    reply.glow
                      ? "border-[var(--sprout)] bg-[var(--sprout)]/[0.06] shadow-[0_0_0_3px_rgba(31,122,85,0.1)]"
                      : "border-[var(--border)] bg-[var(--paper)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail
                        className={`h-3.5 w-3.5 shrink-0 ${
                          reply.glow
                            ? "text-[var(--sprout)]"
                            : "text-[var(--muted)]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold text-[var(--ink)]">
                        {reply.sender}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--muted)]">
                      {reply.time}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[var(--ink)]">
                    {reply.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {reply.snippet}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
