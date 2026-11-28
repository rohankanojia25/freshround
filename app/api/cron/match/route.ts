import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  generateMatchesForUser,
  isLocalHour08,
} from "@/lib/services/matching";

export const maxDuration = 60;

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization");
  const cronHeader = request.headers.get("x-cron-secret");

  return authHeader === `Bearer ${secret}` || cronHeader === secret;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date();
  const hourStart = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      0,
      0,
      0
    )
  ).toISOString();

  const { data: existingHourRun } = await admin
    .from("job_runs")
    .select("id")
    .eq("job", "match")
    .gte("started_at", hourStart)
    .not("finished_at", "is", null)
    .limit(1)
    .maybeSingle();

  if (existingHourRun) {
    return NextResponse.json({
      ok: true,
      skippedDuplicateHour: true,
      existingRunId: existingHourRun.id,
    });
  }

  const { data: runRow } = await admin
    .from("job_runs")
    .insert({ job: "match", started_at: now.toISOString() })
    .select("id")
    .single();

  const counts = {
    checked_users: 0,
    eligible_hour_users: 0,
    matches_created: 0,
    skipped_limit: 0,
  };
  const errors: string[] = [];

  try {
    const { data: candidates } = await admin
      .from("candidate_profiles")
      .select("user_id, profiles!inner(timezone)")
      .limit(500);

    for (const row of candidates ?? []) {
      counts.checked_users += 1;
      const profileRel = row.profiles as
        | { timezone?: string }
        | Array<{ timezone?: string }>
        | null;
      const tz = Array.isArray(profileRel)
        ? profileRel[0]?.timezone
        : profileRel?.timezone;

      if (!isLocalHour08(tz, now)) continue;
      counts.eligible_hour_users += 1;

      try {
        const result = await generateMatchesForUser(row.user_id);
        counts.matches_created += result.createdCount;
        if (result.code === "LIMIT_REACHED") {
          counts.skipped_limit += 1;
        }
      } catch (err) {
        errors.push(
          `User ${row.user_id}: ${
            err instanceof Error ? err.message : "match failed"
          }`
        );
      }
    }

    if (runRow?.id) {
      await admin
        .from("job_runs")
        .update({
          finished_at: new Date().toISOString(),
          counts,
          errors,
        })
        .eq("id", runRow.id);
    }

    return NextResponse.json({ ok: true, counts, errors });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Match cron failed.";
    if (runRow?.id) {
      await admin
        .from("job_runs")
        .update({
          finished_at: new Date().toISOString(),
          counts,
          errors: [...errors, message],
        })
        .eq("id", runRow.id);
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
