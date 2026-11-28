import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { send } from "@/lib/services/gmail";
import { generateFollowupDraft } from "@/lib/services/llm";
import { safeTimezone } from "@/lib/services/matching";

export const maxDuration = 60;

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  const cronHeader = request.headers.get("x-cron-secret");
  return authHeader === `Bearer ${secret}` || cronHeader === secret;
}

function isWeekday9to6(tz?: string | null, now = new Date()): boolean {
  const timezone = safeTimezone(tz);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(now);
  if (weekday === "Sat" || weekday === "Sun") return false;

  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      hour12: false,
    }).format(now)
  );
  return hour >= 9 && hour < 18;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date();

  const { data: runRow } = await admin
    .from("job_runs")
    .insert({ job: "followups", started_at: now.toISOString() })
    .select("id")
    .single();

  const counts = { due: 0, sent: 0, skipped_window: 0 };
  const errors: string[] = [];

  try {
    const { data: dueRows } = await admin
      .from("sent_emails")
      .select(
        "id, user_id, to_email, subject, body, gmail_thread_id, rfc_message_id, followups_sent, profiles!inner(timezone)"
      )
      .eq("status", "active")
      .eq("followups_enabled", true)
      .lt("followups_sent", 2)
      .lte("next_followup_at", now.toISOString())
      .limit(100);

    counts.due = dueRows?.length ?? 0;

    for (const row of dueRows ?? []) {
      const profileRel = row.profiles as
        | { timezone?: string }
        | Array<{ timezone?: string }>
        | null;
      const tz = Array.isArray(profileRel)
        ? profileRel[0]?.timezone
        : profileRel?.timezone;

      if (!isWeekday9to6(tz, now)) {
        counts.skipped_window += 1;
        continue;
      }

      try {
        const nextNum = (row.followups_sent + 1) as 1 | 2;
        const followupBody = await generateFollowupDraft({
          originalSubject: row.subject,
          originalBody: row.body,
          followupNumber: nextNum,
        });

        const reSubject = row.subject.toLowerCase().startsWith("re:")
          ? row.subject
          : `Re: ${row.subject}`;

        await send(row.user_id, row.to_email, reSubject, followupBody, {
          threadId: row.gmail_thread_id,
          inReplyTo: row.rfc_message_id,
          references: row.rfc_message_id,
        });

        // Day 4 -> Day 9 is +5 days; after followup 2, no further followups
        const nextFollowupAt =
          nextNum === 1
            ? new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString()
            : null;

        await admin
          .from("sent_emails")
          .update({
            followups_sent: nextNum,
            next_followup_at: nextFollowupAt,
          })
          .eq("id", row.id);

        counts.sent += 1;
      } catch (err) {
        errors.push(
          `SentEmail ${row.id}: ${
            err instanceof Error ? err.message : "followup failed"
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
      error instanceof Error ? error.message : "Followups cron failed.";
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
