import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed } from "lucide-react";
import { getOverview, JOB_SCHEDULE, type JobName } from "@/lib/services/adminMetrics";
import { HEALTH_STYLE, healthOf, timeAgo, type Health } from "@/lib/adminFormat";
import { BarChart } from "@/components/admin/bar-chart";
import { RunIngestButton } from "@/components/admin/run-ingest-button";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";

export const metadata = { title: "Admin overview" };

function HealthIcon({ health }: { health: Health }) {
  if (health === "ok") return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (health === "never") return <CircleDashed className="h-4 w-4" aria-hidden="true" />;
  return <AlertTriangle className="h-4 w-4" aria-hidden="true" />;
}

async function Overview() {
  const d = await getOverview();
  const now = d.generatedAt;
  const jobs = Object.keys(JOB_SCHEDULE) as JobName[];
  const top = Math.max(...d.funnel.map((f) => f.value), 1);

  const kpis = [
    { label: "Users", value: d.totals.users.toLocaleString("en-IN") },
    { label: "Startups collected", value: d.totals.companies.toLocaleString("en-IN") },
    { label: "Emails sent", value: d.totals.sent.toLocaleString("en-IN") },
    {
      label: "Monthly revenue",
      value:
        d.revenue.mrrInr || d.revenue.mrrUsd
          ? [d.revenue.mrrInr ? `₹${d.revenue.mrrInr.toLocaleString("en-IN")}` : "", d.revenue.mrrUsd ? `$${d.revenue.mrrUsd}` : ""]
              .filter(Boolean)
              .join(" + ")
          : "₹0",
      hint: `${d.revenue.activeSubs} paying`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
            <dt className="text-[0.88rem] text-[var(--muted)]">{k.label}</dt>
            <dd className="mt-1 font-heading text-[1.9rem] leading-none tracking-[-0.035em] sm:text-[2.3rem]">
              {k.value}
            </dd>
            {k.hint && <p className="mt-1.5 text-[0.82rem] text-[var(--muted)]">{k.hint}</p>}
          </div>
        ))}
      </dl>

      {/* Pipeline health */}
      <section aria-labelledby="health-heading" className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <h2 id="health-heading" className="font-semibold">Pipeline health</h2>
        <ul className="mt-3 divide-y divide-[var(--border)]">
          {jobs.map((job) => {
            const run = d.latestByJob[job];
            const health = healthOf(job, run, now);
            const style = HEALTH_STYLE[health];
            return (
              <li key={job} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium">{JOB_SCHEDULE[job].label}</p>
                  <p className="text-[0.85rem] text-[var(--muted)]">
                    Last run {timeAgo(run?.started_at, now)}, {JOB_SCHEDULE[job].everyHours === 24 ? "daily" : "hourly"}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.8rem] font-medium ${style.className}`}>
                  <HealthIcon health={health} />
                  {style.text}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Trends */}
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="New users" unit="signups" data={d.series.signups} />
        <BarChart title="Startups collected" unit="startups" data={d.series.companies} />
        <BarChart title="Matches created" unit="matches" data={d.series.matches} />
        <BarChart title="Emails sent" unit="emails" data={d.series.sent} />
      </div>

      {/* Funnel */}
      <section aria-labelledby="funnel-heading" className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <h2 id="funnel-heading" className="font-semibold">From signup to reply</h2>
        <p className="text-[0.88rem] text-[var(--muted)]">All time. Percent is the share of the step before.</p>
        <ol className="mt-4 space-y-3">
          {d.funnel.map((step, i) => {
            const prev = i > 0 ? d.funnel[i - 1].value : null;
            const pct = prev ? Math.round((step.value / prev) * 100) : null;
            return (
              <li key={step.label} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 text-[0.92rem] sm:grid-cols-[12rem_1fr_6rem]">
                <span className="truncate">{step.label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <span
                    className="block h-full rounded-full bg-[var(--sprout)]"
                    style={{ width: `${Math.max(step.value > 0 ? 2 : 0, (step.value / top) * 100)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">
                  <span className="font-semibold">{step.value}</span>
                  {pct !== null && <span className="ml-1.5 text-[var(--muted)]">{pct}%</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="How Freshround is doing over the last 30 days."
        action={<RunIngestButton />}
      />
      <Suspense fallback={<PanelSkeleton height={520} />}>
        <Overview />
      </Suspense>
    </>
  );
}
