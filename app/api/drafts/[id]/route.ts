import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureOptOutLine, updateDraftSchema } from "@/lib/schemas/drafts";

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
    const parsed = updateDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid draft update." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.subject !== undefined) updates.subject = parsed.data.subject;
    if (parsed.data.body !== undefined) {
      updates.body = ensureOptOutLine(parsed.data.body);
    }
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;

    const { data: updated, error } = await supabase
      .from("drafts")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, match_id, version, subject, body, status, created_at")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!updated) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
    }

    if (parsed.data.status === "skipped") {
      await supabase
        .from("matches")
        .update({ status: "skipped" })
        .eq("id", updated.match_id)
        .eq("user_id", user.id);
    }

    return NextResponse.json({ ok: true, draft: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update draft.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
