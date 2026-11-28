import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { send } from "@/lib/services/gmail";
import { ensureOptOutLine } from "@/lib/schemas/drafts";
import { getStartOfLocalDayUtc, safeTimezone } from "@/lib/services/matching";

const MAX_NEW_EMAILS_PER_DAY = 15;

const sendRequestSchema = z.object({
  draftId: z.string().uuid(),
  toEmail: z.string().trim().email(),
  followupsEnabled: z.boolean().default(true),
  approved: z.literal(true),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = sendRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Explicit approval and a valid recipient email are required." },
        { status: 400 }
      );
    }

    const { draftId, toEmail, followupsEnabled } = parsed.data;

    const [{ data: profileRow }, { data: draftRow }] = await Promise.all([
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("drafts")
        .select("id, match_id, subject, body, status")
        .eq("id", draftId)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (!draftRow) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
    }

    if (draftRow.status === "sent") {
      return NextResponse.json(
        { error: "This draft has already been sent." },
        { status: 400 }
      );
    }

    // Enforce max 15 new emails/day per user
    const tz = safeTimezone(profileRow?.timezone);
    const startOfDayUtc = getStartOfLocalDayUtc(tz);
    const { count: sentTodayCount } = await supabase
      .from("sent_emails")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("sent_at", startOfDayUtc);

    if ((sentTodayCount ?? 0) >= MAX_NEW_EMAILS_PER_DAY) {
      return NextResponse.json(
        {
          error:
            "Daily sending limit reached (15 new emails/day) to protect your Gmail deliverability. Try again tomorrow.",
        },
        { status: 429 }
      );
    }

    const finalBody = ensureOptOutLine(draftRow.body);
    const gmailRes = await send(user.id, toEmail, draftRow.subject, finalBody);

    const now = new Date();
    const day4 = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString();

    const { data: sentRecord, error: insertErr } = await supabase
      .from("sent_emails")
      .insert({
        user_id: user.id,
        draft_id: draftRow.id,
        to_email: toEmail,
        subject: draftRow.subject,
        body: finalBody,
        gmail_message_id: gmailRes.gmailMessageId,
        gmail_thread_id: gmailRes.gmailThreadId,
        rfc_message_id: gmailRes.rfcMessageId,
        sent_at: now.toISOString(),
        followups_enabled: followupsEnabled,
        followups_sent: 0,
        next_followup_at: followupsEnabled ? day4 : null,
        status: "active",
      })
      .select("id")
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    await Promise.all([
      supabase
        .from("drafts")
        .update({ status: "sent", body: finalBody })
        .eq("id", draftRow.id)
        .eq("user_id", user.id),
      supabase
        .from("matches")
        .update({ status: "sent" })
        .eq("id", draftRow.match_id)
        .eq("user_id", user.id),
    ]);

    return NextResponse.json({
      ok: true,
      sentEmailId: sentRecord?.id,
      sentToday: (sentTodayCount ?? 0) + 1,
      dailyLimit: MAX_NEW_EMAILS_PER_DAY,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
