import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getUserMatchQuota, safeTimezone } from "@/lib/services/matching";
import {
  MatchesFeed,
  type MatchCardItem,
} from "@/components/matches/matches-feed";

async function MatchesContent() {
  const supabase = await createClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profileRow }, { data: candidateRow }, { data: matchRows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("plan, timezone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("candidate_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("matches")
        .select(
          "id, score, reason, top_pick, status, created_at, companies(id, name, domain, description, stage, amount_raised, funding_date, location, remote_friendly, source_urls)"
        )
        .eq("user_id", user.id)
        .neq("status", "skipped")
        .order("top_pick", { ascending: false })
        .order("score", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  const timezone = safeTimezone(profileRow?.timezone);
  const quota = await getUserMatchQuota(user.id, profileRow?.plan, timezone);

  const items: MatchCardItem[] = (matchRows ?? [])
    .map((row) => {
      const compRel = row.companies as
        | MatchCardItem["company"]
        | MatchCardItem["company"][]
        | null;
      const company = Array.isArray(compRel) ? compRel[0] : compRel;
      if (!company) return null;
      return {
        id: row.id,
        score: row.score,
        reason: row.reason,
        top_pick: row.top_pick,
        status: row.status,
        created_at: row.created_at,
        company,
      };
    })
    .filter((x): x is MatchCardItem => x !== null);

  return (
    <MatchesFeed
      // Re-mount when the set of matches changes (e.g. after "Generate matches"
      // refreshes the page), so new cards appear without a manual reload.
      key={items.map((item) => item.id).join(",") || "empty"}
      initialMatches={items}
      initialQuota={quota}
      hasCandidateProfile={Boolean(candidateRow)}
      timezone={timezone}
    />
  );
}

export default function MatchesTabPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
      }
    >
      <MatchesContent />
    </Suspense>
  );
}
