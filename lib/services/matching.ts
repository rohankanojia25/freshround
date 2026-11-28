import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanConfig, type PlanTier } from "@/lib/config/plans";
import {
  scoreCompanyMatches,
  type MatchCandidateCompany,
} from "@/lib/services/llm";
import { extractedProfileSchema } from "@/lib/schemas/onboarding";

export function safeTimezone(tz?: string | null): string {
  const candidate = tz || "Asia/Kolkata";
  try {
    Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    return "Asia/Kolkata";
  }
}

export function isLocalHour08(tz?: string | null, now = new Date()): boolean {
  const timezone = safeTimezone(tz);
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    hour12: false,
  }).format(now);
  return hourStr === "08";
}

export function getStartOfLocalDayUtc(tz?: string | null, now = new Date()): string {
  const timezone = safeTimezone(tz);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? 2026);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);

  // Determine timezone offset at approx local midnight
  const utcGuess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  const tzString = utcGuess.toLocaleString("en-US", { timeZone: timezone });
  const localAsUtc = new Date(tzString);
  const offsetMs = localAsUtc.getTime() - utcGuess.getTime();
  return new Date(utcGuess.getTime() - offsetMs).toISOString();
}

export interface QuotaStatus {
  plan: PlanTier;
  limit: number;
  window: "lifetime" | "daily";
  used: number;
  remaining: number;
}

export async function getUserMatchQuota(
  userId: string,
  planRaw?: string | null,
  tz?: string | null
): Promise<QuotaStatus> {
  const admin = createAdminClient();
  const config = getPlanConfig(planRaw);

  let query = admin
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (config.matchWindow === "daily") {
    const startOfDayUtc = getStartOfLocalDayUtc(tz);
    query = query.gte("created_at", startOfDayUtc);
  }

  const { count } = await query;
  const used = count ?? 0;
  const remaining = Math.max(0, config.matchLimit - used);

  return {
    plan: config.id,
    limit: config.matchLimit,
    window: config.matchWindow,
    used,
    remaining,
  };
}

/** Matches scoring below this are never created (they would waste a slot). */
const MIN_MATCH_SCORE = Number(process.env.MIN_MATCH_SCORE || 55);
/** Only one top pick per user per day, and only if it is genuinely strong. */
const TOP_PICK_MIN_SCORE = 70;

export interface GenerateMatchesResult {
  ok: boolean;
  code?: "LIMIT_REACHED" | "NO_PROFILE" | "NO_CANDIDATES" | "NO_STRONG_MATCHES";
  quota: QuotaStatus;
  createdCount: number;
}

export async function generateMatchesForUser(
  userId: string
): Promise<GenerateMatchesResult> {
  const admin = createAdminClient();

  const [{ data: profileRow }, { data: candidateRow }] = await Promise.all([
    admin
      .from("profiles")
      .select("plan, timezone")
      .eq("id", userId)
      .maybeSingle(),
    admin
      .from("candidate_profiles")
      .select("profile_json, preferences_json")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const quota = await getUserMatchQuota(
    userId,
    profileRow?.plan,
    profileRow?.timezone
  );

  if (quota.remaining <= 0) {
    return { ok: false, code: "LIMIT_REACHED", quota, createdCount: 0 };
  }

  const parsedProfile = extractedProfileSchema.safeParse(
    candidateRow?.profile_json
  );
  if (!parsedProfile.success) {
    return { ok: false, code: "NO_PROFILE", quota, createdCount: 0 };
  }

  const preferences = (candidateRow?.preferences_json ?? {}) as Record<
    string,
    unknown
  >;

  // Already matched company IDs
  const { data: existingMatchRows } = await admin
    .from("matches")
    .select("company_id")
    .eq("user_id", userId);

  const matchedIds = new Set(
    (existingMatchRows ?? []).map((r) => r.company_id).filter(Boolean)
  );

  // SQL pre-filter: last 30 days, stage/remote/industry hints
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  let companyQuery = admin
    .from("companies")
    .select(
      "id, name, domain, description, stage, amount_raised, funding_date, location, remote_friendly, industries, hiring_signals"
    )
    .gte("last_seen_at", thirtyDaysAgo)
    .order("last_seen_at", { ascending: false })
    .limit(80);

  const preferredStages = Array.isArray(preferences.startup_stages)
    ? (preferences.startup_stages as string[])
    : [];
  if (preferredStages.length > 0) {
    companyQuery = companyQuery.in("stage", [...preferredStages, "unknown"]);
  }

  const workModes = Array.isArray(preferences.work_modes)
    ? (preferences.work_modes as string[])
    : [];
  if (
    workModes.length === 1 &&
    workModes[0] === "remote" &&
    (!Array.isArray(preferences.preferred_cities) ||
      preferences.preferred_cities.length === 0)
  ) {
    companyQuery = companyQuery.eq("remote_friendly", true);
  }

  const { data: candidateCompanies } = await companyQuery;

  const avoidIndustries = new Set(
    (Array.isArray(preferences.industries_avoid)
      ? (preferences.industries_avoid as string[])
      : []
    ).map((s) => s.toLowerCase())
  );

  const filtered = (candidateCompanies ?? [])
    .filter((c) => {
      if (matchedIds.has(c.id)) return false;
      if (avoidIndustries.size > 0) {
        const lowerInds = (c.industries ?? []).map((i: string) =>
          i.toLowerCase()
        );
        if (lowerInds.some((i: string) => avoidIndustries.has(i))) {
          return false;
        }
      }
      return true;
    })
    .slice(0, 30) as MatchCandidateCompany[];

  if (filtered.length === 0) {
    return { ok: false, code: "NO_CANDIDATES", quota, createdCount: 0 };
  }

  const scored = await scoreCompanyMatches(
    parsedProfile.data,
    preferences,
    filtered
  );

  const strong = scored.filter((item) => item.score >= MIN_MATCH_SCORE);
  const selected = strong.slice(0, quota.remaining);
  if (selected.length === 0) {
    return { ok: false, code: "NO_STRONG_MATCHES", quota, createdCount: 0 };
  }

  // Is there already a top pick today?
  const { count: topPicksToday } = await admin
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("top_pick", true)
    .gte("created_at", getStartOfLocalDayUtc(profileRow?.timezone));

  const canPickTop = (topPicksToday ?? 0) === 0;

  const rowsToInsert = selected.map((item, idx) => ({
    user_id: userId,
    company_id: item.company_id,
    score: item.score,
    reason: item.reason,
    top_pick: canPickTop && idx === 0 && item.score >= TOP_PICK_MIN_SCORE,
    status: "new",
  }));

  const { error: insertErr } = await admin
    .from("matches")
    .upsert(rowsToInsert, {
      onConflict: "user_id,company_id",
      ignoreDuplicates: true,
    });

  if (insertErr) {
    throw new Error(`Failed to store matches: ${insertErr.message}`);
  }

  const updatedQuota = await getUserMatchQuota(
    userId,
    profileRow?.plan,
    profileRow?.timezone
  );

  return {
    ok: true,
    quota: updatedQuota,
    createdCount: rowsToInsert.length,
  };
}
