import { createAdminClient } from "@/lib/supabase/admin";
import { PLAN_CONFIGS } from "@/lib/config/plans";

export type JobName = "ingest" | "match" | "followups" | "digest";

export interface JobRunRow {
  id: string;
  job: string;
  started_at: string;
  finished_at: string | null;
  counts: Record<string, number> | null;
  errors: unknown[] | null;
}

export interface AdminCompanyRow {
  id: string;
  name: string;
  domain: string;
  stage: string;
  amount_raised: string | null;
  location: string;
  remote_friendly: boolean;
  industries: string[] | null;
  last_seen_at: string;
}

/** How often each scheduled job should run, for the "late" warning. */
export const JOB_SCHEDULE: Record<JobName, { label: string; everyHours: number }> = {
  ingest: { label: "Startup feed", everyHours: 24 },
  match: { label: "Daily matches", everyHours: 1 },
  followups: { label: "Follow-ups", everyHours: 1 },
  digest: { label: "Morning digest", everyHours: 1 },
};

export async function getAdminMetrics() {
  const admin = createAdminClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // All queries run in parallel; counts use head requests (no rows downloaded).
  const [
    companiesRes,
    companiesTotalRes,
    companies7dRes,
    jobRunsRes,
    profilesRes,
    signups7dRes,
    onboardedRes,
    matchesRes,
    draftsRes,
    sendsRes,
    repliesRes,
    lookupRowsRes,
    foundersRes,
    subsRes,
  ] = await Promise.all([
    admin
      .from("companies")
      .select(
        "id, name, domain, stage, amount_raised, location, remote_friendly, industries, last_seen_at"
      )
      .order("last_seen_at", { ascending: false })
      .limit(100),
    admin.from("companies").select("id", { count: "exact", head: true }),
    admin
      .from("companies")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo),
    admin
      .from("job_runs")
      .select("id, job, started_at, finished_at, counts, errors")
      .order("started_at", { ascending: false })
      .limit(40),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo),
    admin.from("candidate_profiles").select("user_id", { count: "exact", head: true }),
    admin.from("matches").select("id", { count: "exact", head: true }),
    admin.from("drafts").select("id", { count: "exact", head: true }),
    admin.from("sent_emails").select("id", { count: "exact", head: true }),
    admin
      .from("sent_emails")
      .select("id", { count: "exact", head: true })
      .eq("status", "replied"),
    admin.from("lookup_usage").select("count"),
    admin.from("founders").select("id", { count: "exact", head: true }),
    admin.from("subscriptions").select("plan, provider, interval").eq("status", "active"),
  ]);

  const jobRuns = (jobRunsRes.data ?? []) as JobRunRow[];

  // Latest run per scheduled job (for the health strip)
  const latestByJob = {} as Record<JobName, JobRunRow | null>;
  for (const job of Object.keys(JOB_SCHEDULE) as JobName[]) {
    latestByJob[job] = jobRuns.find((r) => r.job === job) ?? null;
  }

  const totalProfiles = profilesRes.count ?? 0;
  const onboarded = onboardedRes.count ?? 0;
  const sends = sendsRes.count ?? 0;
  const replies = repliesRes.count ?? 0;
  const lookupsSpent = (lookupRowsRes.data ?? []).reduce(
    (sum, r: { count: number | null }) => sum + (r.count ?? 0),
    0
  );

  let mrrUsd = 0;
  let mrrInr = 0;
  const subs = subsRes.data ?? [];
  for (const sub of subs) {
    const cfg = sub.plan === "pro" ? PLAN_CONFIGS.pro : PLAN_CONFIGS.starter;
    const yearly = sub.interval === "yearly";
    if (sub.provider === "razorpay") {
      mrrInr += yearly ? Math.round(cfg.inrYearly / 12) : cfg.inrMonthly;
    } else {
      mrrUsd += yearly ? Math.round(cfg.usdYearly / 12) : cfg.usdMonthly;
    }
  }

  return {
    generatedAt: Date.now(),
    companies: (companiesRes.data ?? []) as AdminCompanyRow[],
    companiesTotal: companiesTotalRes.count ?? 0,
    jobRuns: jobRuns.slice(0, 20),
    latestByJob,
    users: {
      total: totalProfiles,
      last7d: signups7dRes.count ?? 0,
      onboarded,
      onboardingPct: totalProfiles > 0 ? Math.round((onboarded / totalProfiles) * 100) : 0,
    },
    funnel: {
      matches: matchesRes.count ?? 0,
      drafts: draftsRes.count ?? 0,
      sent: sends,
      replies,
      replyRatePct: sends > 0 ? Math.round((replies / sends) * 100) : 0,
    },
    data: {
      companiesTotal: companiesTotalRes.count ?? 0,
      companies7d: companies7dRes.count ?? 0,
      foundersCached: foundersRes.count ?? 0,
      lookupsSpent,
    },
    revenue: {
      activeSubs: subs.length,
      mrrUsd,
      mrrInr,
    },
  };
}
