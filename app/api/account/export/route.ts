import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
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

    const [
      { data: profile },
      { data: candidateProfile },
      { data: matches },
      { data: drafts },
      { data: sentEmails },
      { data: lookupUsage },
      { data: subscriptions },
      { data: gmailConnection },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("candidate_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("matches").select("*").eq("user_id", user.id),
      supabase.from("drafts").select("*").eq("user_id", user.id),
      supabase.from("sent_emails").select("*").eq("user_id", user.id),
      supabase.from("lookup_usage").select("*").eq("user_id", user.id),
      supabase.from("subscriptions").select("*").eq("user_id", user.id),
      supabase
        .from("gmail_connections")
        .select("email, connected_at")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    const payload = {
      exported_at: new Date().toISOString(),
      user_id: user.id,
      profile,
      candidate_profile: candidateProfile,
      matches: matches ?? [],
      drafts: drafts ?? [],
      sent_emails: sentEmails ?? [],
      lookup_usage: lookupUsage ?? [],
      subscriptions: subscriptions ?? [],
      gmail_connection: gmailConnection ?? null,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": 'attachment; filename="freshround-data.json"',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to export data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
