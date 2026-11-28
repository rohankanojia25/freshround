import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateMatchesForUser } from "@/lib/services/matching";

export const maxDuration = 60;

export async function POST() {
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

    const result = await generateMatchesForUser(user.id);

    if (result.code === "LIMIT_REACHED") {
      return NextResponse.json(
        {
          error:
            result.quota.plan === "free"
              ? "You've used all 3 free matches. Upgrade to Starter or Pro for daily matches."
              : "You've reached today's match limit for your plan.",
          code: "LIMIT_REACHED",
          upgradeRequired: true,
          quota: result.quota,
        },
        { status: 403 }
      );
    }

    if (result.code === "NO_PROFILE") {
      return NextResponse.json(
        {
          error: "Complete onboarding first so we can match startups to you.",
          code: "NO_PROFILE",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      createdCount: result.createdCount,
      quota: result.quota,
      code: result.code,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate matches.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
