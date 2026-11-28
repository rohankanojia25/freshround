import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, CircleDashed, ShieldAlert, Sprout } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth/admin";
import {
  getAdminMetrics,
  JOB_SCHEDULE,
  type JobName,
  type JobRunRow,
} from "@/lib/services/adminMetrics";
import { RunIngestButton } from "@/components/admin/run-ingest-button";
import { CompaniesTable } from "@/components/admin/companies-table";

export const metadata = {
  title: "Admin",
};

function timeAgo(iso: string | null | undefined, now: number): string {
  if (!iso) return "never";
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function duration(run: JobRunRow): string {
  if (!run.finished_at) return "still running or stopped";
  const secs = Math.round(
    (new Date(run.finished_at).getTime() - new Date(run.started_at).getTime()) / 1000
  );
  return secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

/** Turn a job's counts JSON into one readable sentence. */
function summarize(run: JobRunRow): string {
  const c = run.counts ?? {};
  const n = (k: string) => Number(c[k] ?? 0);
  switch (run.job) {
    case "ingest":
      if (Object.keys(c).length === 0) return "No results recorded.";
      return `Read ${n("fetched_events")} articles, added ${n("new_companies")} new and updated ${n(
        "updated_companies"
      )} companies. Skipped ${n("skipped_non_startups")} non-startups and ${n(
        "skipped_existing"
      )} already seen.`;
    case "match":
      return `Checked ${n("checked_users")} users (${n("eligible_hour_users")} due this hour), created ${n(
        "matches_created"
      )} matches.`;
    case "followups":
      return `${n("due")} follow-ups due, ${n("sent")} sent, ${n("skipped_window")} waiting for sending hours.`;
    case "digest":
      return Object.entries(c)
        .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
        .join(", ") || "No results recorded.";
    default:
      return JSON.stringify(c);
  }
}

type Health = "ok" | "errors" | "late" | "never";

function healthOf(job: JobName, run: JobRunRow | null, now: number): Health {
  if (!run) return "never";
  const ageHours = (now - new Date(run.started_at).getTime()) / 3_600_000;
  // Allow some slack beyond the schedule before calling it late.
  if (ageHours > JOB_SCHEDULE[job].everyHours * 2 + 1) return "late";
  if (Array.isArray(run.errors) && run.errors.length > 0) return "errors";
  return "ok";
}

const HEALTH_STYLE: Record<Health, { text: string; className: string }> = {
  ok: { text: "Healthy", className: "bg-[var(--leaf)] text-[var(--sprout)]" },
  errors: { text: "Ran with errors", className: "bg-[#fdecd9] text-[#8a4b0f]" },
  late: { text: "Late", className: "bg-[#fde2e0] text-[#9b1c13]" },
  never: { text: "Never ran", className: "bg-[var(--surface-2)] text-[var(--muted)]" },
};

function HealthIcon({ health }: { health: Health }) {
  if (health === "ok") return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (health === "never") return <CircleDashed className="h-4 w-4" aria-hidden="true" />;
  return <AlertTriangle className="h-4 w-4" aria-hidden="true" />;
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.85rem] text-[var(--muted)]">{label}</dt>
      <dd className="mt-0.5 font-heading text-[1.75rem] leading-tight tracking-[-0.03em] text-[var(--ink)]">
        {value}
      </dd>
      {hint && <p className="text-[0.8rem] text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h2 className="text-[1rem] font-semibold text-[var(--ink)]">{title}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">{children}</dl>
    </section>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login?setup=missing-env");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdminEmail(user.email)) {
    return (
      <div className="mx-auto max-w-lg rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)]">
        <ShieldAlert className="mx-auto h-8 w-8 text-[var(--accent)]" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-3xl text-[var(--text)]">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {user.email} is not listed in <code>ADMIN_EMAILS</code>.
        </p>
        <Link
          href="/app"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to app
        </Link>
      </div>
    );
  }

  if (!isAdminSupabaseConfigured()) {
    return (
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--text)]">
        Set <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> to view
        pipeline tables, metrics, and run ingest.
      </div>
    );
  }

  const m = await getAdminMetrics();
  const now = m.generatedAt;
  const jobs = Object.keys(JOB_SCHEDULE) as JobName[];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/app/matches"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-[0.9rem] text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to app
          </Link>
          <h1 className="mt-1 flex items-center gap-2 font-heading text-[2.25rem] leading-tight tracking-[-0.035em] text-[var(--ink)]">
            <Sprout className="h-6 w-6 text-[var(--sprout)]" aria-hidden="true" />
            Admin
          </h1>
          <p className="mt-1 text-[var(--muted)]">Pipeline health, usage and startups collected.</p>
        </div>
        <RunIngestButton />
      </div>

      {/* Pipeline health */}
      <section aria-labelledby="health-heading">
        <h2 id="health-heading" className="sr-only">
          Pipeline health
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {jobs.map((job) => {
            const run = m.latestByJob[job];
            const health = healthOf(job, run, now);
            const style = HEALTH_STYLE[health];
            return (
              <li
                key={job}
                className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-[var(--ink)]">{JOB_SCHEDULE[job].label}</p>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.78rem] font-medium ${style.className}`}
                  >
                    <HealthIcon health={health} />
                    {style.text}
                  </span>
                </div>
                <p className="mt-2 text-[0.9rem] text-[var(--muted)]">
                  Last run {timeAgo(run?.started_at, now)}
                  {JOB_SCHEDULE[job].everyHours === 24 ? ", runs daily" : ", runs hourly"}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Numbers */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Group title="Users">
          <Stat label="Total" value={m.users.total} />
          <Stat label="Last 7 days" value={m.users.last7d} />
          <Stat label="Finished onboarding" value={`${m.users.onboardingPct}%`} hint={`${m.users.onboarded} users`} />
        </Group>
        <Group title="Outreach">
          <Stat label="Matches" value={m.funnel.matches} />
          <Stat label="Drafts" value={m.funnel.drafts} />
          <Stat label="Emails sent" value={m.funnel.sent} />
          <Stat label="Replies" value={m.funnel.replies} hint={`${m.funnel.replyRatePct}% reply rate`} />
        </Group>
        <Group title="Startup data">
          <Stat label="Companies" value={m.data.companiesTotal} />
          <Stat label="New this week" value={m.data.companies7d} />
          <Stat label="Founders found" value={m.data.foundersCached} />
          <Stat label="Lookups used" value={m.data.lookupsSpent} />
        </Group>
        <Group title="Revenue">
          <Stat label="Paying users" value={m.revenue.activeSubs} />
          <Stat label="MRR (USD)" value={`$${m.revenue.mrrUsd}`} />
          <Stat label="MRR (INR)" value={`₹${m.revenue.mrrInr.toLocaleString("en-IN")}`} />
        </Group>
      </div>

      {/* Job history */}
      <section aria-labelledby="runs-heading" className="space-y-3">
        <h2 id="runs-heading" className="font-heading text-[1.6rem] tracking-[-0.03em] text-[var(--ink)]">
          Job history
        </h2>
        {m.jobRuns.length === 0 ? (
          <p className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted)]">
            No jobs have run yet. Click Run ingest now to collect startups.
          </p>
        ) : (
          <ol className="divide-y divide-[var(--border)] overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            {m.jobRuns.map((run) => {
              const errors = Array.isArray(run.errors) ? run.errors : [];
              const label = JOB_SCHEDULE[run.job as JobName]?.label ?? run.job;
              return (
                <li key={run.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="font-semibold text-[var(--ink)]">{label}</p>
                    <p className="text-[0.85rem] text-[var(--muted)]">
                      {timeAgo(run.started_at, now)}, took {duration(run)}
                    </p>
                  </div>
                  <p className="mt-1 text-[0.92rem] text-[var(--ink)]/85">{summarize(run)}</p>
                  {errors.length > 0 && (
                    <details className="mt-1.5">
                      <summary className="cursor-pointer text-[0.85rem] font-medium text-[#8a4b0f]">
                        {errors.length} {errors.length === 1 ? "error" : "errors"}, show details
                      </summary>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.82rem] leading-snug text-[var(--ink)]">
                        {errors.slice(0, 10).map((err, i) => (
                          <li key={i} className="break-words">
                            {String(err).slice(0, 300)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Companies */}
      <CompaniesTable companies={m.companies} total={m.companiesTotal} />
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense
        fallback={
          <div className="h-64 rounded-[18px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <AdminContent />
      </Suspense>
    </main>
  );
}
