import { createAdminClient } from "@/lib/supabase/admin";
import { PLAN_CONFIGS } from "@/lib/config/plans";

export async function getAdminMetrics() {
  const admin = createAdminClient();
  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const [
    { data: companies },
    { data: jobRuns },
    { count: totalProfiles },
    { count: signupsLast7d },
    { count: onboardedCount },
    { count: matchesCount },
    { count: draftsCount },
    { count: sendsCount },
    { count: repliesCount },
    { data: lookupRows },
    { count: cachedFoundersCount },
    { data: activeSubs },
  ] = await Promise.all([
    admin
      .from("companies")
      .select(
        "id, name, domain, stage, amount_raised, location, remote_friendly, industries, last_seen_at"
      )
      .order("last_seen_at", { ascending: false })
      .limit(50),
    admin
      .from("job_runs")
      .select("id, job, started_at, finished_at, counts, errors")
      .order("started_at", { ascending: false })
      .limit(10),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo),
    admin
      .from("candidate_profiles")
      .select("user_id", { count: "exact", head: true }),
    admin.from("matches").select("id", { count: "exact", head: true }),
    admin.from("drafts").select("id", { count: "exact", head: true }),
    admin.from("sent_emails").select("id", { count: "exact", head: true }),
    admin
      .from("sent_emails")
      .select("id", { count: "exact", head: true })
      .eq("status", "replied"),
    admin.from("lookup_usage").select("count"),
    admin.from("founders").select("id", { count: "exact", head: true }),
    admin
      .from("subscriptions")
      .select("plan, provider, interval")
      .eq("status", "active"),
  ]);

  const signupsPerDay = ((signupsLast7d ?? 0) / 7).toFixed(1);
  const onboardingPct =
    totalProfiles && totalProfiles > 0
      ? Math.round(((onboardedCount ?? 0) / totalProfiles) * 100)
      : 0;
  const replyRatePct =
    sendsCount && sendsCount > 0
      ? Math.round(((repliesCount ?? 0) / sendsCount) * 100)
      : 0;
  const lookupsSpent = (lookupRows ?? []).reduce(
    (sum, r) => sum + (r.count ?? 0),
    0
  );

  let starterUsdMrr = 0;
  let starterInrMrr = 0;
  let proUsdMrr = 0;
  let proInrMrr = 0;

  for (const sub of activeSubs ?? []) {
    const cfg = sub.plan === "pro" ? PLAN_CONFIGS.pro : PLAN_CONFIGS.starter;
    const isYearly = sub.interval === "yearly";
    if (sub.provider === "razorpay") {
      const mrr = isYearly ? Math.round(cfg.inrYearly / 12) : cfg.inrMonthly;
      if (sub.plan === "pro") proInrMrr += mrr;
      else starterInrMrr += mrr;
    } else {
      const mrr = isYearly ? Math.round(cfg.usdYearly / 12) : cfg.usdMonthly;
      if (sub.plan === "pro") proUsdMrr += mrr;
      else starterUsdMrr += mrr;
    }
  }

  return {
    companies: companies ?? [],
    jobRuns: jobRuns ?? [],
    metrics: [
      {
        label: "Signups / day (7d avg)",
        value: `${signupsPerDay} (${totalProfiles ?? 0} total)`,
      },
      {
        label: "Onboarding completion",
        value: `${onboardingPct}% (${onboardedCount ?? 0})`,
      },
      { label: "Matches generated", value: String(matchesCount ?? 0) },
      { label: "Drafts created", value: String(draftsCount ?? 0) },
      { label: "Emails sent", value: String(sendsCount ?? 0) },
      {
        label: "Replies / Reply rate",
        value: `${repliesCount ?? 0} (${replyRatePct}%)`,
      },
      {
        label: "Lookups spent vs cached",
        value: `${lookupsSpent} spent / ${cachedFoundersCount ?? 0} cached`,
      },
      {
        label: "MRR by plan",
        value: `Starter: $${starterUsdMrr} + ₹${starterInrMrr} · Pro: $${proUsdMrr} + ₹${proInrMrr}`,
      },
    ],
  };
}
