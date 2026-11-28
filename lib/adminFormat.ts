import { JOB_SCHEDULE, type JobName, type JobRunRow } from "@/lib/adminTypes";

export function timeAgo(iso: string | null | undefined, now: number): string {
  if (!iso) return "never";
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function duration(run: JobRunRow): string {
  if (!run.finished_at) return "did not finish";
  const secs = Math.round(
    (new Date(run.finished_at).getTime() - new Date(run.started_at).getTime()) / 1000
  );
  return secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

/** Turn a job's counts JSON into one readable sentence. */
export function summarize(run: JobRunRow): string {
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
    default:
      return (
        Object.entries(c)
          .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
          .join(", ") || "No results recorded."
      );
  }
}

export type Health = "ok" | "errors" | "late" | "never";

export function healthOf(job: JobName, run: JobRunRow | null, now: number): Health {
  if (!run) return "never";
  const ageHours = (now - new Date(run.started_at).getTime()) / 3_600_000;
  if (ageHours > JOB_SCHEDULE[job].everyHours * 2 + 1) return "late";
  if (Array.isArray(run.errors) && run.errors.length > 0) return "errors";
  return "ok";
}

export const HEALTH_STYLE: Record<Health, { text: string; className: string }> = {
  ok: { text: "Healthy", className: "bg-[var(--leaf)] text-[var(--sprout)]" },
  errors: { text: "Ran with errors", className: "bg-[#fdecd9] text-[#8a4b0f]" },
  late: { text: "Late", className: "bg-[#fde2e0] text-[#9b1c13]" },
  never: { text: "Never ran", className: "bg-[var(--surface-2)] text-[var(--muted)]" },
};
