"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

type Currency = "USD" | "INR";

const emptySubscribe = () => () => {};

function getDetectedCurrency(): Currency {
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

const PLANS = [
  {
    name: "Free",
    usd: "$0",
    inr: "₹0",
    period: "forever",
    tagline: "Test the loop with zero commitment.",
    cta: "Start free",
    highlight: false,
    features: [
      "Profile + AI career & resume advice",
      "3 curated startup matches",
      "1 AI-drafted cold email (copy to send)",
    ],
  },
  {
    name: "Starter",
    usd: "$12",
    inr: "₹499",
    period: "/month",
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
    name: "Pro",
    usd: "$19",
    inr: "₹899",
    period: "/month",
    tagline: "Higher daily volume for active job searches.",
    cta: "Go Pro",
    highlight: false,
    features: [
      "8 startup matches every day",
      "200 founder email lookups / month",
      "Priority matching + daily email digest",
      "WhatsApp digest (coming in Phase 2)",
    ],
  },
];

export function PricingSection() {
  const detectedCurrency = useSyncExternalStore<Currency>(
    emptySubscribe,
    getDetectedCurrency,
    () => "USD"
  );
  const [overrideCurrency, setOverrideCurrency] = useState<Currency | null>(null);
  const currency = overrideCurrency ?? detectedCurrency;

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 md:py-36"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[62ch]">
          <p className="eyebrow">Pricing</p>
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
          <span className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-xs font-medium text-[var(--ink)]">
            Monthly billing · Cancel anytime
          </span>

          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            {(["USD", "INR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setOverrideCurrency(c)}
                aria-pressed={currency === c}
                className={`min-h-[44px] rounded-full px-4 font-mono text-xs font-medium transition-colors ${
                  currency === c
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {c === "USD" ? "USD ($)" : "INR (₹)"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col justify-between rounded-[20px] border bg-[var(--surface)] p-7 shadow-[var(--shadow-card)] ${
              plan.highlight
                ? "border-[var(--sprout)]"
                : "border-[var(--border)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-3xl text-[var(--ink)]">
                  {plan.name}
                </h3>
                {plan.highlight && (
                  <span className="rounded-full bg-[var(--sunrise)]/25 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ink)]">
                    Most popular
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-heading text-5xl text-[var(--ink)]">
                  {currency === "INR" ? plan.inr : plan.usd}
                </span>
                <span className="font-mono text-xs text-[var(--muted)]">
                  {plan.period}
                </span>
              </div>

              <p className="mt-2 text-sm text-[var(--muted)]">{plan.tagline}</p>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm text-[var(--ink)]"
                  >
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
              className={`mt-8 ${
                plan.highlight ? "btn-primary w-full" : "btn-secondary w-full"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
