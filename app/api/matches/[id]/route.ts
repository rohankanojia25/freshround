import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateMatchSchema } from "@/lib/schemas/matching";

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
    const parsed = updateMatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid match update." },
        { status: 400 }
      );
    }

    const { status, skip_reason } = parsed.data;

    const { data: matchRow, error: updateErr } = await supabase
      .from("matches")
      .update({
        status,
        skip_reason: skip_reason ?? null,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select(
        "id, company_id, companies(name, domain, stage, location, industries)"
      )
      .maybeSingle();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (!matchRow) {
      return NextResponse.json({ error: "Match not found." }, { status: 404 });
    }

    // Feed skip reason back into candidate_profiles.preferences_json.negative_signals
    if (status === "skipped" && skip_reason) {
      const { data: cp } = await supabase
        .from("candidate_profiles")
        .select("preferences_json")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cp) {
        const prefs = (cp.preferences_json ?? {}) as Record<string, unknown>;
        const existingSignals = Array.isArray(prefs.negative_signals)
          ? prefs.negative_signals
          : [];

        const compRel = matchRow.companies as
          | {
              name?: string;
              domain?: string;
              stage?: string;
              location?: string;
              industries?: string[];
            }
          | Array<{
              name?: string;
              domain?: string;
              stage?: string;
              location?: string;
              industries?: string[];
            }>
          | null;

        const comp = Array.isArray(compRel) ? compRel[0] : compRel;

        const updatedSignals = [
          ...existingSignals.slice(-29),
          {
            reason: skip_reason,
            company: comp?.name ?? "",
            domain: comp?.domain ?? "",
            stage: comp?.stage ?? "",
            location: comp?.location ?? "",
            industries: comp?.industries ?? [],
            skipped_at: new Date().toISOString(),
          },
        ];

        await supabase
          .from("candidate_profiles")
          .update({
            preferences_json: {
              ...prefs,
              negative_signals: updatedSignals,
            },
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update match.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
