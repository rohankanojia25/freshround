import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import type {
  CandidatePreferences,
  ExtractedProfile,
} from "@/lib/schemas/onboarding";

async function OnboardingContent() {
  const supabase = await createClient();
  let initialProfile: ExtractedProfile | null = null;
  let initialPreferences: Partial<CandidatePreferences> | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data } = await supabase
        .from("candidate_profiles")
        .select("profile_json, preferences_json")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data?.profile_json) {
        initialProfile = data.profile_json as ExtractedProfile;
      }
      if (data?.preferences_json) {
        initialPreferences = data.preferences_json as Partial<CandidatePreferences>;
      }
    }
  }

  return (
    <OnboardingFlow
      initialProfile={initialProfile}
      initialPreferences={initialPreferences}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-96 w-full max-w-xl rounded-[20px] bg-[var(--surface)]" />
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
