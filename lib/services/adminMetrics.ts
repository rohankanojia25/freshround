import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth/admin";
import { PLAN_CONFIGS } from "@/lib/config/plans";

import {
  JOB_SCHEDULE,
  type AdminCompanyRow,
  type AdminUserRow,
  type DayPoint,
  type JobName,
  type JobRunRow,
} from "@/lib/adminTypes";

export {
  JOB_SCHEDULE,
  type AdminCompanyRow,
  type AdminUserRow,
  type DayPoint,
  type JobName,
  type JobRunRow,
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Every admin data call checks the signed-in user is an admin first. */
async function requireAdmin() {
  const supabase = await createClient();
  if (!supabase) notFound();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) notFound();
  return createAdminClient();
}

function lastDays(n: number): string[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) =>
    new Date(today.getTime() - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10)
  );
}

function perDay(rows: Array<Record<string, unknown>> | null, field: string, days: string[]): DayPoint[] {
  const counts = new Map(days.map((d) => [d, 0]));
  for (const row of rows ?? []) {
    const value = row[field];
    if (typeof value !== "string") continue;
    const day = value.slice(0, 10);
    if (counts.has(day)) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return days.map((date) => ({ date, count: counts.get(date) ?? 0 }));
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export async function getOverview() {
  const admin = await requireAdmin();
  const days = lastDays(30);
  const since = `${days[0]}T00:00:00.000Z`;

  const [
    signupsRes,
    companiesRes,
    matchesRes,
    sentRes,
    profilesTotal,
    onboardedTotal,
    matchesTotal,
    draftsTotal,
    sentTotal,
    repliesTotal,
    companiesTotal,
    foundersTotal,
    jobRunsRes,
    subsRes,
  ] = await Promise.all([
    admin.from("profiles").select("created_at").gte("created_at", since).limit(10000),
    admin.from("companies").select("created_at").gte("created_at", since).limit(10000),
    admin.from("matches").select("created_at").gte("created_at", since).limit(10000),
    admin.from("sent_emails").select("sent_at").gte("sent_at", since).limit(10000),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("candidate_profiles").select("user_id", { count: "exact", head: true }),
    admin.from("matches").select("id", { count: "exact", head: true }),
    admin.from("drafts").select("id", { count: "exact", head: true }),
    admin.from("sent_emails").select("id", { count: "exact", head: true }),
    admin.from("sent_emails").select("id", { count: "exact", head: true }).eq("status", "replied"),
    admin.from("companies").select("id", { count: "exact", head: true }),
    admin.from("founders").select("id", { count: "exact", head: true }),
    admin
      .from("job_runs")
      .select("id, job, started_at, finished_at, counts, errors")
      .order("started_at", { ascending: false })
      .limit(60),
    admin.from("subscriptions").select("plan, provider, interval").eq("status", "active"),
  ]);

  const jobRuns = (jobRunsRes.data ?? []) as JobRunRow[];
  const latestByJob = {} as Record<JobName, JobRunRow | null>;
  for (const job of Object.keys(JOB_SCHEDULE) as JobName[]) {
    latestByJob[job] = jobRuns.find((r) => r.job === job) ?? null;
  }

  let mrrUsd = 0;
  let mrrInr = 0;
  const subs = subsRes.data ?? [];
  for (const sub of subs) {
    const cfg = sub.plan === "pro" ? PLAN_CONFIGS.pro : PLAN_CONFIGS.starter;
    const yearly = sub.interval === "yearly";
    if (sub.provider === "razorpay") mrrInr += yearly ? Math.round(cfg.inrYearly / 12) : cfg.inrMonthly;
    else mrrUsd += yearly ? Math.round(cfg.usdYearly / 12) : cfg.usdMonthly;
  }

  const funnel = [
    { label: "Signed up", value: profilesTotal.count ?? 0 },
    { label: "Finished onboarding", value: onboardedTotal.count ?? 0 },
    { label: "Matches created", value: matchesTotal.count ?? 0 },
    { label: "Drafts written", value: draftsTotal.count ?? 0 },
    { label: "Emails sent", value: sentTotal.count ?? 0 },
    { label: "Founder replies", value: repliesTotal.count ?? 0 },
  ];

  return {
    generatedAt: Date.now(),
    series: {
      signups: perDay(signupsRes.data, "created_at", days),
      companies: perDay(companiesRes.data, "created_at", days),
      matches: perDay(matchesRes.data, "created_at", days),
      sent: perDay(sentRes.data, "sent_at", days),
    },
    totals: {
      users: profilesTotal.count ?? 0,
      companies: companiesTotal.count ?? 0,
      founders: foundersTotal.count ?? 0,
      sent: sentTotal.count ?? 0,
      replies: repliesTotal.count ?? 0,
    },
    funnel,
    latestByJob,
    revenue: { activeSubs: subs.length, mrrUsd, mrrInr },
  };
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export async function getUsers(): Promise<AdminUserRow[]> {
  const admin = await requireAdmin();
  const [profilesRes, candidatesRes, matchesRes, draftsRes, sentRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, plan, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    admin.from("candidate_profiles").select("user_id, updated_at").limit(5000),
    admin.from("matches").select("user_id, created_at").limit(20000),
    admin.from("drafts").select("user_id, created_at").limit(20000),
    admin.from("sent_emails").select("user_id, sent_at, status").limit(20000),
  ]);

  type Agg = { matches: number; drafts: number; sent: number; replies: number; last: string | null };
  const agg = new Map<string, Agg>();
  const touch = (id: string, at: string | null | undefined) => {
    const a = agg.get(id) ?? { matches: 0, drafts: 0, sent: 0, replies: 0, last: null };
    if (at && (!a.last || at > a.last)) a.last = at;
    agg.set(id, a);
    return a;
  };
  for (const r of matchesRes.data ?? []) touch(r.user_id, r.created_at).matches += 1;
  for (const r of draftsRes.data ?? []) touch(r.user_id, r.created_at).drafts += 1;
  for (const r of sentRes.data ?? []) {
    const a = touch(r.user_id, r.sent_at);
    a.sent += 1;
    if (r.status === "replied") a.replies += 1;
  }
  const onboarded = new Map<string, string>();
  for (const r of candidatesRes.data ?? []) {
    onboarded.set(r.user_id, r.updated_at);
    touch(r.user_id, r.updated_at);
  }

  return (profilesRes.data ?? []).map((p) => {
    const a = agg.get(p.id);
    return {
      id: p.id,
      email: p.email ?? "(no email)",
      plan: p.plan ?? "free",
      created_at: p.created_at,
      onboarded: onboarded.has(p.id),
      matches: a?.matches ?? 0,
      drafts: a?.drafts ?? 0,
      sent: a?.sent ?? 0,
      replies: a?.replies ?? 0,
      lastActive: a?.last ?? p.created_at,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Startups                                                            */
/* ------------------------------------------------------------------ */

export async function getStartups() {
  const admin = await requireAdmin();
  const [companiesRes, totalRes, matchesRes] = await Promise.all([
    admin
      .from("companies")
      .select(
        "id, name, domain, stage, amount_raised, location, remote_friendly, industries, last_seen_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    admin.from("companies").select("id", { count: "exact", head: true }),
    admin.from("matches").select("company_id").limit(20000),
  ]);

  const matchCounts = new Map<string, number>();
  for (const r of matchesRes.data ?? []) {
    matchCounts.set(r.company_id, (matchCounts.get(r.company_id) ?? 0) + 1);
  }

  const companies: AdminCompanyRow[] = (companiesRes.data ?? []).map((c) => ({
    ...c,
    matchCount: matchCounts.get(c.id) ?? 0,
  }));

  return { companies, total: totalRes.count ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

export async function getJobs() {
  const admin = await requireAdmin();
  const { data } = await admin
    .from("job_runs")
    .select("id, job, started_at, finished_at, counts, errors")
    .order("started_at", { ascending: false })
    .limit(100);
  return { generatedAt: Date.now(), runs: (data ?? []) as JobRunRow[] };
}
