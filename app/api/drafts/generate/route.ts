import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateDraftRequestSchema } from "@/lib/schemas/drafts";
import { extractedProfileSchema } from "@/lib/schemas/onboarding";
import { generateColdEmailDraft } from "@/lib/services/llm";
import { getPlanConfig } from "@/lib/config/plans";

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
    const parsed = generateDraftRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { matchId, founderId } = parsed.data;

    const [{ data: profileRow }, { data: candidateRow }, { data: matchRow }] =
      await Promise.all([
        supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle(),
        supabase
          .from("candidate_profiles")
          .select("profile_json, preferences_json")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("matches")
          .select(
            "id, reason, company_id, companies(id, name, domain, description, stage, amount_raised, location)"
          )
          .eq("id", matchId)
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

    if (!matchRow) {
      return NextResponse.json({ error: "Match not found." }, { status: 404 });
    }

    const plan = getPlanConfig(profileRow?.plan);

    // Check if drafts already exist for this match
    const { data: existingDrafts } = await supabase
      .from("drafts")
      .select("id, version, subject, body, status, created_at")
      .eq("user_id", user.id)
      .eq("match_id", matchId)
      .order("version", { ascending: false });

    if (existingDrafts && existingDrafts.length > 0) {
      return NextResponse.json({
        draft: existingDrafts[0],
        versions: existingDrafts,
      });
    }

    // Free plan: 1 drafted email total
    if (plan.id === "free") {
      const { count } = await supabase
        .from("drafts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      if ((count ?? 0) >= 1) {
        return NextResponse.json(
          {
            error:
              "Free plan includes 1 drafted email. Upgrade to Starter or Pro for unlimited drafts.",
            code: "LIMIT_REACHED",
            upgradeRequired: true,
          },
          { status: 403 }
        );
      }
    }

    const parsedProfile = extractedProfileSchema.safeParse(
      candidateRow?.profile_json
    );
    if (!parsedProfile.success) {
      return NextResponse.json(
        { error: "Complete onboarding first before generating a draft." },
        { status: 400 }
      );
    }

    const compRel = matchRow.companies as
      | {
          id: string;
          name: string;
          domain: string;
          description: string;
          stage: string;
          amount_raised: string | null;
          location: string;
        }
      | Array<{
          id: string;
          name: string;
          domain: string;
          description: string;
          stage: string;
          amount_raised: string | null;
          location: string;
        }>
      | null;
    const company = Array.isArray(compRel) ? compRel[0] : compRel;

    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const [{ data: events }, { data: founderRow }] = await Promise.all([
      supabase
        .from("company_events")
        .select("type, title, date")
        .eq("company_id", company.id)
        .order("date", { ascending: false })
        .limit(3),
      founderId
        ? supabase
            .from("founders")
            .select("id, name, title")
            .eq("id", founderId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const generated = await generateColdEmailDraft({
      candidateProfile: parsedProfile.data,
      preferences: (candidateRow?.preferences_json ?? {}) as Record<
        string,
        unknown
      >,
      company,
      recentEvents: events ?? [],
      founder: founderRow ? { name: founderRow.name, title: founderRow.title } : null,
      matchReason: matchRow.reason,
    });

    const { data: inserted, error: insertErr } = await supabase
      .from("drafts")
      .insert({
        user_id: user.id,
        match_id: matchId,
        founder_id: founderRow?.id ?? null,
        subject: generated.subject,
        body: generated.body,
        version: 1,
        status: "draft",
      })
      .select("id, version, subject, body, status, created_at")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: insertErr?.message || "Failed to save draft." },
        { status: 500 }
      );
    }

    await supabase
      .from("matches")
      .update({ status: "drafted" })
      .eq("id", matchId)
      .eq("user_id", user.id);

    return NextResponse.json({
      draft: inserted,
      versions: [inserted],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate draft.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
