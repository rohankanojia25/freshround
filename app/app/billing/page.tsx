import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getPlanConfig } from "@/lib/config/plans";
import {
  getStartOfLocalDayUtc,
  getUserMatchQuota,
  safeTimezone,
} from "@/lib/services/matching";
import { getLookupUsageStatus } from "@/lib/services/founderLookup";
import {
  BillingPanel,
  type SubscriptionSummary,
} from "@/components/billing/billing-panel";

async function BillingContent() {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profileRow }, { data: subRow }] = await Promise.all([
    supabase
      .from("profiles")
      .select("plan, timezone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select(
        "provider, plan, interval, status, cancel_at_period_end, current_period_end"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const plan = getPlanConfig(profileRow?.plan).id;
  const tz = safeTimezone(profileRow?.timezone);
  const startOfDayUtc = getStartOfLocalDayUtc(tz);

  const [matchQuota, lookupUsage, { count: sentToday }] = await Promise.all([
    getUserMatchQuota(user.id, plan, tz),
    getLookupUsageStatus(user.id, plan),
    supabase
      .from("sent_emails")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("sent_at", startOfDayUtc),
  ]);

  return (
    <BillingPanel
      currentPlan={plan}
      subscription={(subRow as SubscriptionSummary | null) ?? null}
      matchQuota={matchQuota}
      lookupUsage={lookupUsage}
      sentToday={sentToday ?? 0}
    />
  );
}

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text)]">
          Billing &amp; Usage
        </h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Manage your plan, monthly usage, and subscription settings.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <BillingContent />
      </Suspense>
    </div>
  );
}
