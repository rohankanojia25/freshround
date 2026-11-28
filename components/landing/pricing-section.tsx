"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import {
  PLAN_CONFIGS,
  type BillingCurrency,
  type BillingInterval,
} from "@/lib/config/plans";

const emptySubscribe = () => () => {};

function getDetectedCurrency(): BillingCurrency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const lang = navigator.language || "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta" || lang.endsWith("-IN")) {
      return "INR";
    }
  } catch {
    // Keep USD default
  }
  return "USD";
}

function AnimatedPrice({
  value,
  currency,
}: {
  value: number;
  currency: BillingCurrency;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = value;

    if (prefersReduced || start === value) {
      return;
    }

    let frame = 0;
    const duration = 300;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value, prefersReduced]);

  const shown = prefersReduced ? value : display;
  return (
    <span className="font-heading text-5xl">
      {currency === "INR" ? `₹${shown.toLocaleString("en-IN")}` : `$${shown}`}
    </span>
  );
}

const PLAN_ITEMS = [
  {
    id: "free" as const,
    tagline: "Test the loop with zero commitment.",
    cta: "Start free",
    highlight: false,
    features: [
      "Profile + AI career & resume advice",
      "3 curated startup matches to start",
      "1 AI-drafted cold email (copy to send)",
    ],
  },
  {
    id: "starter" as const,
    tagline: "Daily founder outreach from your own inbox.",
    cta: "Start with Starter",
    highlight: true,
    features: [
      "3 startup matches every day",
      "60 founder email lookups / month",
      "Unlimited AI drafts & tone refinements",
      "Send directly from Gmail + 2 auto follow-ups",
    ],
  },
  {
    id: "pro" as const,
    tagline: "Higher daily volume for active job searches.",
    cta: "Go Pro",
    highlight: false,
    features: [
      "8 startup matches every day",
      "200 founder email lookups / month",
      "Priority matching + daily email digest",
      "WhatsApp digest (coming soon)",
    ],
  },
];

export function PricingSection() {
  const prefersReduced = useReducedMotion();
  const detectedCurrency = useSyncExternalStore<BillingCurrency>(
    emptySubscribe,
    getDetectedCurrency,
    () => "USD"
  );
  const [overrideCurrency, setOverrideCurrency] =
    useState<BillingCurrency | null>(null);
  const currency = overrideCurrency ?? detectedCurrency;
  const [interval, setInterval] = useState<BillingInterval>("monthly");

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6 md:py-28"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[62ch]">
          <p className="eyebrow">Plans</p>
          <h2
            id="pricing-heading"
            className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
          >
            Simple pricing,{" "}
            <em className="italic text-[var(--sprout)]">cheaper</em> than the
            alternatives.
          </h2>
          <p className="mt-4 text-[var(--muted)]">
            Start free with 3 matches. Upgrade only when you want daily founder
            outreach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Monthly / Yearly sliding pill */}
          <div
            role="group"
            aria-label="Billing interval"
            className="relative inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            {(["monthly", "yearly"] as const).map((iv) => {
              const active = interval === iv;
              return (
                <button
                  key={iv}
                  type="button"
                  onClick={() => setInterval(iv)}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[44px] rounded-full px-4 font-mono text-xs font-medium transition-colors ${
                    active ? "text-[var(--paper)]" : "text-[var(--muted)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pricing-interval-pill"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  {iv === "yearly" ? "Yearly (2 mo free)" : "Monthly"}
                </button>
              );
            })}
          </div>

          {/* USD / INR sliding pill */}
          <div
            role="group"
            aria-label="Currency selector"
            className="relative inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            {(["USD", "INR"] as const).map((c) => {
              const active = currency === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setOverrideCurrency(c)}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[44px] rounded-full px-4 font-mono text-xs font-medium transition-colors ${
                    active ? "text-[var(--paper)]" : "text-[var(--muted)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pricing-currency-pill"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  {c === "USD" ? "USD ($)" : "INR (₹)"}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-12 grid items-stretch gap-6 md:grid-cols-3">
        {PLAN_ITEMS.map((item) => {
          const cfg = PLAN_CONFIGS[item.id];
          const numericPrice =
            item.id === "free"
              ? 0
              : currency === "INR"
                ? interval === "yearly"
                  ? cfg.inrYearly
                  : cfg.inrMonthly
                : interval === "yearly"
                  ? cfg.usdYearly
                  : cfg.usdMonthly;

          const periodLabel =
            item.id === "free"
              ? "forever"
              : interval === "yearly"
                ? "/year"
                : "/month";

          const isHero = item.highlight;

          return (
            <div
              key={item.id}
              className={`card-hover flex flex-col justify-between rounded-[20px] border p-7 shadow-[var(--shadow-card)] ${
                isHero
                  ? "paper-grain border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] md:scale-[1.03]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-3xl">{cfg.name}</h3>
                  {isHero && (
                    <span className="rounded-full bg-[var(--sunrise)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
                      Most popular
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <AnimatedPrice value={numericPrice} currency={currency} />
                  <span
                    className={`font-mono text-xs ${
                      isHero ? "text-[var(--paper)]/70" : "text-[var(--muted)]"
                    }`}
                  >
                    {periodLabel}
                  </span>
                </div>

                {item.id !== "free" && interval === "yearly" && (
                  <p
                    className={`mt-1 font-mono text-[11px] ${
                      isHero ? "text-[var(--sunrise)]" : "text-[var(--sprout)]"
                    }`}
                  >
                    {currency === "INR"
                      ? `≈ ₹${Math.round(numericPrice / 12)}/mo, billed yearly`
                      : `≈ $${(numericPrice / 12).toFixed(2).replace(/\.00$/, "")}/mo, billed yearly`}
                  </p>
                )}

                <p
                  className={`mt-2 text-sm ${
                    isHero ? "text-[var(--paper)]/75" : "text-[var(--muted)]"
                  }`}
                >
                  {item.tagline}
                </p>

                <ul className="mt-6 space-y-3">
                  {item.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sprout)]"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/login"
                className={`relative z-10 mt-8 ${
                  isHero
                    ? "inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[var(--paper)] px-6 font-medium text-[var(--ink)] transition-transform active:scale-[0.97]"
                    : "btn-secondary w-full"
                }`}
              >
                {item.cta}
              </Link>
            </div>
          );
        })}
      </div>

      <p className="mt-8 text-center font-mono text-xs text-[var(--muted)]">
        Cancel anytime. Nothing sends without your approval.
      </p>
    </section>
  );
}
