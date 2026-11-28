"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Loader2 } from "lucide-react";
import {
  PLAN_CONFIGS,
  type BillingCurrency,
  type BillingInterval,
  type PlanTier,
} from "@/lib/config/plans";
import type { QuotaStatus } from "@/lib/services/matching";
import type { LookupUsageStatus } from "@/lib/services/founderLookup";

const emptySubscribe = () => () => {};

function detectCurrency(): BillingCurrency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const lang = navigator.language || "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta" || lang.endsWith("-IN")) {
      return "INR";
    }
  } catch {
    // default USD
  }
  return "USD";
}

export interface SubscriptionSummary {
  provider: "stripe" | "razorpay";
  plan: "starter" | "pro";
  interval: BillingInterval;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
}

export function BillingPanel({
  currentPlan,
  subscription,
  matchQuota,
  lookupUsage,
  sentToday,
}: {
  currentPlan: PlanTier;
  subscription: SubscriptionSummary | null;
  matchQuota: QuotaStatus;
  lookupUsage: LookupUsageStatus;
  sentToday: number;
}) {
  const router = useRouter();
  const detectedCurrency = useSyncExternalStore<BillingCurrency>(
    emptySubscribe,
    detectCurrency,
    () => "USD"
  );
  const [overrideCurrency, setOverrideCurrency] =
    useState<BillingCurrency | null>(null);
  const currency = overrideCurrency ?? detectedCurrency;

  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout(plan: "starter" | "pro") {
    setBusy(plan);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, interval, currency }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Could not start checkout.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Network error while starting checkout.");
    } finally {
      setBusy(null);
    }
  }

  async function handleManage(action: "portal" | "cancel") {
    setBusy(action);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/billing/manage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update subscription.");
        return;
      }
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      setMessage(
        "Subscription will cancel at period end. Active follow-ups will continue until finished."
      );
      router.refresh();
    } catch {
      setError("Network error while updating subscription.");
    } finally {
      setBusy(null);
    }
  }

  const paidPlans = [PLAN_CONFIGS.starter, PLAN_CONFIGS.pro];

  return (
    <div className="space-y-6">
      {/* Current Plan & Meters */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              Current Plan
            </p>
            <h2 className="mt-1 font-heading text-3xl capitalize text-[var(--text)]">
              {currentPlan}
            </h2>
            {subscription && (
              <p className="mt-1 text-xs text-[var(--muted)]">
                Via {subscription.provider} ({subscription.interval})
                {subscription.current_period_end
                  ? ` · Renews/ends ${subscription.current_period_end.slice(0, 10)}`
                  : ""}
              </p>
            )}
          </div>

          {subscription && subscription.status === "active" && (
            <div className="flex flex-wrap gap-2">
              {subscription.provider === "stripe" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleManage("portal")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)]"
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  Manage billing
                </button>
              )}
              {!subscription.cancel_at_period_end && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleManage("cancel")}
                  className="inline-flex min-h-[44px] items-center rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {busy === "cancel" ? "Canceling..." : "Cancel at period end"}
                </button>
              )}
            </div>
          )}
        </div>

        {subscription?.cancel_at_period_end && (
          <p className="mt-3 rounded-[20px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3 text-xs text-[var(--text)]">
            Scheduled to downgrade to Free at the end of your billing period.
            Active follow-ups will continue until finished.
          </p>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <UsageMeter
            label={`Matches (${matchQuota.window})`}
            used={matchQuota.used}
            limit={matchQuota.limit}
          />
          <UsageMeter
            label={`Founder lookups (${lookupUsage.window})`}
            used={lookupUsage.used}
            limit={lookupUsage.limit}
          />
          <UsageMeter label="Emails sent today" used={sentToday} limit={15} />
        </div>
      </section>

      {message && (
        <div
          role="status"
          className="rounded-[20px] border border-[var(--primary)]/40 bg-[var(--primary)]/10 p-3.5 text-sm text-[var(--text)]"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3.5 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {/* Switchers + Upgrade Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-1"
        >
          {(["monthly", "yearly"] as const).map((iv) => (
            <button
              key={iv}
              type="button"
              onClick={() => setInterval(iv)}
              aria-pressed={interval === iv}
              className={`min-h-[38px] rounded-[8px] px-3.5 text-sm font-medium capitalize ${
                interval === iv
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {iv === "yearly" ? "Yearly (2 months free)" : "Monthly"}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Currency"
          className="inline-flex rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-1"
        >
          {(["USD", "INR"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setOverrideCurrency(c)}
              aria-pressed={currency === c}
              className={`min-h-[38px] rounded-[8px] px-3.5 text-sm font-medium ${
                currency === c
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {c === "USD" ? "USD (Stripe)" : "INR (Razorpay)"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {paidPlans.map((plan) => {
          const price =
            currency === "INR"
              ? interval === "yearly"
                ? `₹${plan.inrYearly}`
                : `₹${plan.inrMonthly}`
              : interval === "yearly"
                ? `$${plan.usdYearly}`
                : `$${plan.usdMonthly}`;

          const isCurrent = currentPlan === plan.id;

          return (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]"
            >
              <div>
                <h3 className="font-heading text-2xl text-[var(--text)]">
                  {plan.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-heading text-4xl text-[var(--text)]">
                    {price}
                  </span>
                  <span className="text-sm text-[var(--muted)]">
                    /{interval === "yearly" ? "year" : "month"}
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-sm text-[var(--text)]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                    {plan.matchLimit} startup matches / day
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                    {plan.founderLookupsLimit} founder lookups / month
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                    Send via Gmail + 2 auto follow-ups
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || busy !== null}
                onClick={() => void handleCheckout(plan.id as "starter" | "pro")}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] disabled:opacity-50"
              >
                {busy === plan.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Redirecting...
                  </>
                ) : isCurrent ? (
                  "Current plan"
                ) : (
                  `Upgrade to ${plan.name}`
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UsageMeter({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="font-medium text-[var(--text)]">
          {used} / {limit}
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
        <div
          className="h-full rounded-full bg-[var(--primary)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
