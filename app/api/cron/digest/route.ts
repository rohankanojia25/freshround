import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { signReplyToken } from "@/lib/digestToken";
import {
  buildDailyDigestEmail,
  sendTransactionalEmail,
} from "@/lib/services/email";
import { getStartOfLocalDayUtc, safeTimezone } from "@/lib/services/matching";

export const maxDuration = 60;

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  const cronHeader = request.headers.get("x-cron-secret");
  return authHeader === `Bearer ${secret}` || cronHeader === secret;
}

function shouldSendDigestNow(params: {
  timezone: string;
  digestHour: number;
  digestWeekends: boolean;
  lastDigestSentAt: string | null;
  now: Date;
}): boolean {
  const tz = safeTimezone(params.timezone);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "short",
  }).format(params.now);

  if (!params.digestWeekends && (weekday === "Sat" || weekday === "Sun")) {
    return false;
  }

  const localHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "2-digit",
      hour12: false,
    }).format(params.now)
  );

  if (localHour !== params.digestHour) {
    return false;
  }

  if (params.lastDigestSentAt) {
    const hoursSince =
      (params.now.getTime() - new Date(params.lastDigestSentAt).getTime()) /
      (1000 * 60 * 60);
    if (hoursSince < 20) return false;
  }

  return true;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://freshround.app";

  const { data: runRow } = await admin
    .from("job_runs")
    .insert({ job: "digest", started_at: now.toISOString() })
    .select("id")
    .single();

  const counts = { checked: 0, sent: 0, skipped_empty: 0 };
  const errors: string[] = [];

  try {
    const { data: users } = await admin
      .from("profiles")
      .select(
        "id, email, timezone, digest_enabled, digest_hour, digest_weekends, last_digest_sent_at"
      )
      .eq("digest_enabled", true)
      .limit(500);

    for (const u of users ?? []) {
      counts.checked += 1;
      if (!u.email) continue;

      if (
        !shouldSendDigestNow({
          timezone: u.timezone,
          digestHour: u.digest_hour ?? 8,
          digestWeekends: Boolean(u.digest_weekends),
          lastDigestSentAt: u.last_digest_sent_at,
          now,
        })
      ) {
        continue;
      }

      try {
        const startOfDayUtc = getStartOfLocalDayUtc(u.timezone, now);

        const [{ data: matchRows }, { data: sentRows }] = await Promise.all([
          admin
            .from("matches")
            .select("reason, companies(name, stage, amount_raised)")
            .eq("user_id", u.id)
            .gte("created_at", startOfDayUtc)
            .neq("status", "skipped")
            .order("score", { ascending: false })
            .limit(8),
          admin
            .from("sent_emails")
            .select("id, to_email, subject")
            .eq("user_id", u.id)
            .eq("status", "active")
            .order("sent_at", { ascending: false })
            .limit(5),
        ]);

        const matches = (matchRows ?? [])
          .map((row) => {
            const compRel = row.companies as
              | { name?: string; stage?: string; amount_raised?: string | null }
              | Array<{
                  name?: string;
                  stage?: string;
                  amount_raised?: string | null;
                }>
              | null;
            const c = Array.isArray(compRel) ? compRel[0] : compRel;
            if (!c?.name) return null;
            return {
              companyName: c.name,
              stage: c.stage || "unknown",
              amountRaised: c.amount_raised ?? null,
              reason: row.reason,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const awaitingReply = (sentRows ?? []).map((s) => ({
          toEmail: s.to_email,
          subject: s.subject,
          markReplyUrl: `${appUrl}/api/sent/mark-reply?token=${encodeURIComponent(
            signReplyToken({ sentEmailId: s.id, userId: u.id })
          )}`,
        }));

        if (matches.length === 0 && awaitingReply.length === 0) {
          counts.skipped_empty += 1;
          continue;
        }

        const digest = buildDailyDigestEmail({
          appUrl,
          matches,
          awaitingReply,
        });

        await sendTransactionalEmail({
          to: u.email,
          subject: digest.subject,
          html: digest.html,
          text: digest.text,
        });

        await admin
          .from("profiles")
          .update({ last_digest_sent_at: now.toISOString() })
          .eq("id", u.id);

        counts.sent += 1;
      } catch (err) {
        errors.push(
          `User ${u.id}: ${
            err instanceof Error ? err.message : "digest failed"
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
      error instanceof Error ? error.message : "Digest cron failed.";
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
