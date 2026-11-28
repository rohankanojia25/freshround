import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { refineDraftRequestSchema } from "@/lib/schemas/drafts";
import { extractedProfileSchema } from "@/lib/schemas/onboarding";
import { refineColdEmailDraft } from "@/lib/services/llm";

export const maxDuration = 60;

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
    const parsed = refineDraftRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { matchId, founderId, subject, body: draftBody, instruction } =
      parsed.data;

    const [{ data: candidateRow }, { data: existingVersions }] =
      await Promise.all([
        supabase
          .from("candidate_profiles")
          .select("profile_json")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("drafts")
          .select("id, version, subject, body, status, created_at")
          .eq("user_id", user.id)
          .eq("match_id", matchId)
          .order("version", { ascending: false }),
      ]);

    const parsedProfile = extractedProfileSchema.safeParse(
      candidateRow?.profile_json
    );

    const refined = await refineColdEmailDraft({
      subject,
      body: draftBody,
      instruction,
      candidateProfile: parsedProfile.success ? parsedProfile.data : null,
    });

    const nextVersion = (existingVersions?.[0]?.version ?? 0) + 1;

    const { data: inserted, error: insertErr } = await supabase
      .from("drafts")
      .insert({
        user_id: user.id,
        match_id: matchId,
        founder_id: founderId ?? null,
        subject: refined.subject,
        body: refined.body,
        version: nextVersion,
        status: "draft",
      })
      .select("id, version, subject, body, status, created_at")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: insertErr?.message || "Failed to save refined draft." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      draft: inserted,
      versions: [inserted, ...(existingVersions ?? [])],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to refine draft.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
