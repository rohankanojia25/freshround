import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const updateSentSchema = z.object({
  status: z.enum(["replied", "stopped"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
    const parsed = updateSentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("sent_emails")
      .update({
        status: parsed.data.status,
        followups_enabled: false,
        next_followup_at: null,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, status, followups_enabled, next_followup_at")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Sent email not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, sentEmail: data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update sent email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
