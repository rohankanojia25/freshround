import { NextResponse, type NextRequest } from "next/server";
import { verifyReplyToken } from "@/lib/digestToken";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const verified = verifyReplyToken(token);

  if (!verified) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:sans-serif;padding:32px;max-width:480px;margin:auto;"><h1>Link expired or invalid</h1><p>Open Freshround Sent tab to mark a reply manually.</p><p><a href="/app/sent">Go to Sent</a></p></body></html>`,
      { status: 400, headers: { "content-type": "text/html; charset=utf-8" } }
    );
  }

  const admin = createAdminClient();
  await admin
    .from("sent_emails")
    .update({
      status: "replied",
      followups_enabled: false,
      next_followup_at: null,
    })
    .eq("id", verified.sentEmailId)
    .eq("user_id", verified.userId);

  return new NextResponse(
    `<!doctype html><html><body style="font-family:sans-serif;padding:32px;max-width:480px;margin:auto;"><h1>Marked as replied</h1><p>Scheduled follow-ups for this thread have been stopped.</p><p><a href="/app/sent">Open Freshround Sent</a></p></body></html>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}
