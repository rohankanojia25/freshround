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
      className="mx-auto w-full max-w-[1160px] scroll-mt-20 px-5 py-16 sm:px-8 md:py-24"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[62ch]">
          <h2
            id="pricing-heading"
            className="font-heading text-[clamp(2rem,4.6vw,3.25rem)] leading-[1.02] text-[var(--ink)]"
          >
            Pricing
          </h2>
          <p className="mt-3 max-w-[40ch] text-[1.05rem] text-[var(--muted)]">
            Start free. Upgrade when you want new matches every day.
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
                  className={`relative z-10 min-h-[44px] rounded-full px-4 text-xs font-medium transition-colors ${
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
                  className={`relative z-10 min-h-[44px] rounded-full px-4 text-xs font-medium transition-colors ${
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

      <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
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
              className={`flex w-[86%] shrink-0 snap-center flex-col justify-between rounded-[18px] border p-6 shadow-[var(--shadow-card)] sm:p-7 md:w-auto ${
                isHero
                  ? "border-[var(--sprout)] bg-[var(--surface)] text-[var(--ink)] ring-1 ring-[var(--sprout)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-2xl">{cfg.name}</h3>
                  {isHero && (
                    <span className="rounded-full bg-[var(--sprout)] px-3 py-1 text-[0.8rem] font-semibold text-[var(--primary-foreground)]">
                      Most popular
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <AnimatedPrice value={numericPrice} currency={currency} />
                  <span
                    className={`text-xs ${
                      "text-[var(--muted)]"
                    }`}
                  >
                    {periodLabel}
                  </span>
                </div>

                {item.id !== "free" && interval === "yearly" && (
                  <p
                    className={`mt-1 text-[11px] ${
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
                    "text-[var(--muted)]"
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
                    ? "btn-primary w-full"
                    : "btn-secondary w-full"
                }`}
              >
                {item.cta}
              </Link>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-[var(--muted)]">
        <span className="md:hidden">Swipe to compare plans. </span>Cancel anytime.
      </p>
    </section>
  );
}
