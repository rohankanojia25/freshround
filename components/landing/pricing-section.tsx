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
      className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h2 id="pricing-heading" className="font-heading text-3xl sm:text-5xl">
            Simple pricing, cheaper than the alternatives.
          </h2>
          <p className="mt-3 text-base text-[var(--muted)]">
            Start free with 3 matches. Upgrade only when you want daily founder outreach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--text)]">
            Monthly billing · Cancel anytime
          </span>

          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            {(["USD", "INR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setOverrideCurrency(c)}
                aria-pressed={currency === c}
                className={`min-h-[44px] rounded-[8px] px-3.5 text-sm font-medium transition-colors ${
                  currency === c
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {c === "USD" ? "USD ($)" : "INR (₹)"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col justify-between rounded-[12px] border p-6 shadow-[var(--shadow-card)] ${
              plan.highlight
                ? "border-[var(--primary)] bg-[var(--surface)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-2xl text-[var(--text)]">{plan.name}</h3>
                {plan.highlight && (
                  <span className="rounded-full bg-[var(--accent)]/20 px-2.5 py-0.5 text-xs font-medium text-[var(--text)]">
                    Most popular
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-heading text-4xl text-[var(--text)]">
                  {currency === "INR" ? plan.inr : plan.usd}
                </span>
                <span className="text-sm text-[var(--muted)]">{plan.period}</span>
              </div>

              <p className="mt-2 text-sm text-[var(--muted)]">{plan.tagline}</p>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm text-[var(--text)]">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/login"
              className={`mt-8 inline-flex min-h-[48px] w-full items-center justify-center rounded-[12px] px-4 py-3 text-base font-medium transition-opacity hover:opacity-95 ${
                plan.highlight
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--primary)]"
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
