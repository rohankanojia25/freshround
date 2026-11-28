import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  candidatePreferencesSchema,
  extractedProfileSchema,
} from "@/lib/schemas/onboarding";
import { getResumeAdvice } from "@/lib/services/llm";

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

    const { data, error } = await supabase
      .from("candidate_profiles")
      .select("profile_json, preferences_json")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { error: "Complete onboarding first so we have your profile." },
        { status: 400 }
      );
    }

    const parsedProfile = extractedProfileSchema.safeParse(data.profile_json);
    if (!parsedProfile.success) {
      return NextResponse.json(
        { error: "Saved profile is incomplete. Please update onboarding." },
        { status: 400 }
      );
    }

    const parsedPrefs = candidatePreferencesSchema
      .partial()
      .safeParse(data.preferences_json);

    const suggestions = await getResumeAdvice(
      parsedProfile.data,
      parsedPrefs.success ? parsedPrefs.data : undefined
    );

    return NextResponse.json({ suggestions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not generate advice.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
