import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  candidatePreferencesSchema,
  extractedProfileSchema,
} from "@/lib/schemas/onboarding";

const savePayloadSchema = z.object({
  rawText: z.string().max(25000).default(""),
  resumeStoragePath: z.string().nullable().optional(),
  profile: extractedProfileSchema,
  preferences: candidatePreferencesSchema,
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
    const parsed = savePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid onboarding data.",
          details: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { rawText, resumeStoragePath, profile, preferences } = parsed.data;

    const { error } = await supabase.from("candidate_profiles").upsert(
      {
        user_id: user.id,
        raw_text: rawText,
        resume_storage_path: resumeStoragePath ?? null,
        profile_json: profile,
        preferences_json: preferences,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save onboarding.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
