/** Shared admin types (safe to import in client components). */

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
  created_at: string;
  matchCount: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  plan: string;
  created_at: string;
  onboarded: boolean;
  matches: number;
  drafts: number;
  sent: number;
  replies: number;
  lastActive: string | null;
}

export interface DayPoint {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
}

/** How often each scheduled job should run, for the "late" warning. */
export const JOB_SCHEDULE: Record<JobName, { label: string; everyHours: number }> = {
  ingest: { label: "Startup feed", everyHours: 24 },
  match: { label: "Daily matches", everyHours: 1 },
  followups: { label: "Follow-ups", everyHours: 1 },
  digest: { label: "Morning digest", everyHours: 1 },
};

