import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanConfig, type PlanTier } from "@/lib/config/plans";
import {
  getEmailFinderProviders,
  isReliableVerification,
} from "@/lib/services/emailFinder";
import { extractFounderFromPageText } from "@/lib/services/llm";

export interface FounderRecord {
  id: string;
  company_id: string;
  name: string;
  title: string;
  email: string;
  email_confidence: number;
  source: string;
  verified_at: string;
}

export interface LookupUsageStatus {
  plan: PlanTier;
  limit: number;
  window: "lifetime" | "monthly";
  used: number;
  remaining: number;
}

export interface FounderLookupResult {
  ok: boolean;
  cached: boolean;
  code?: "LIMIT_REACHED" | "NOT_FOUND" | "NO_PROVIDERS";
  founder?: FounderRecord;
  usage: LookupUsageStatus;
  careersUrl?: string;
  contactUrl?: string;
  message?: string;
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getLookupUsageStatus(
  userId: string,
  planRaw?: string | null
): Promise<LookupUsageStatus> {
  const admin = createAdminClient();
  const config = getPlanConfig(planRaw);

  let used = 0;
  if (config.founderLookupWindow === "lifetime") {
    const { data } = await admin
      .from("lookup_usage")
      .select("count")
      .eq("user_id", userId);
    used = (data ?? []).reduce((sum, r) => sum + (r.count ?? 0), 0);
  } else {
    const { data } = await admin
      .from("lookup_usage")
      .select("count")
      .eq("user_id", userId)
      .eq("month", currentMonthKey())
      .maybeSingle();
    used = data?.count ?? 0;
  }

  return {
    plan: config.id,
    limit: config.founderLookupsLimit,
    window: config.founderLookupWindow,
    used,
    remaining: Math.max(0, config.founderLookupsLimit - used),
  };
}

async function incrementLookupUsage(userId: string): Promise<void> {
  const admin = createAdminClient();
  const month = currentMonthKey();

  const { data: existing } = await admin
    .from("lookup_usage")
    .select("count")
    .eq("user_id", userId)
    .eq("month", month)
    .maybeSingle();

  const nextCount = (existing?.count ?? 0) + 1;

  await admin.from("lookup_usage").upsert(
    {
      user_id: userId,
      month,
      count: nextCount,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,month" }
  );
}

async function fetchTeamPageText(domain: string): Promise<string> {
  const paths = ["/about", "/team", "/company", "/"];
  for (const path of paths) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`https://${domain}${path}`, {
        signal: controller.signal,
        headers: { "user-agent": "FreshroundBot/1.0 (+https://freshround.app)" },
      });
      if (!res.ok) continue;
      const html = await res.text();
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (text.length >= 120) {
        return text.slice(0, 6000);
      }
    } catch {
      // Try next path
    } finally {
      clearTimeout(timer);
    }
  }
  return "";
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

export async function getCachedFounder(
  companyId: string
): Promise<FounderRecord | null> {
  const admin = createAdminClient();
  const ninetyDaysAgo = new Date(
    Date.now() - 90 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data } = await admin
    .from("founders")
    .select(
      "id, company_id, name, title, email, email_confidence, source, verified_at"
    )
    .eq("company_id", companyId)
    .gte("verified_at", ninetyDaysAgo)
    .order("email_confidence", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as FounderRecord | null) ?? null;
}

export async function lookupFounderForCompany(params: {
  userId: string;
  companyId: string;
  companyName: string;
  domain: string;
}): Promise<FounderLookupResult> {
  const admin = createAdminClient();
  const { userId, companyId, companyName, domain } = params;

  const { data: profileRow } = await admin
    .from("profiles")
    .select("plan")
    .eq("id", userId)
    .maybeSingle();

  // 1. Check 90-day verified cache first (never counts toward user's lookups)
  const ninetyDaysAgo = new Date(
    Date.now() - 90 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: cachedFounder } = await admin
    .from("founders")
    .select("id, company_id, name, title, email, email_confidence, source, verified_at")
    .eq("company_id", companyId)
    .gte("verified_at", ninetyDaysAgo)
    .order("email_confidence", { ascending: false })
    .limit(1)
    .maybeSingle();

  const usageBefore = await getLookupUsageStatus(userId, profileRow?.plan);

  if (cachedFounder) {
    return {
      ok: true,
      cached: true,
      founder: cachedFounder as FounderRecord,
      usage: usageBefore,
    };
  }

  // 2. Enforce plan quota before making external API calls
  if (usageBefore.remaining <= 0) {
    return {
      ok: false,
      cached: false,
      code: "LIMIT_REACHED",
      usage: usageBefore,
      message:
        usageBefore.plan === "free"
          ? "You've used your 1 free founder lookup. Upgrade to Starter (60/mo) or Pro (200/mo)."
          : "You've reached this month's founder lookup limit.",
    };
  }

  const providers = getEmailFinderProviders();
  if (providers.length === 0) {
    return {
      ok: false,
      cached: false,
      code: "NO_PROVIDERS",
      usage: usageBefore,
      careersUrl: `https://${domain}/careers`,
      contactUrl: `https://${domain}`,
      message:
        "Founder email search is temporarily unavailable. Try the company's careers or contact page for now.",
    };
  }

  // 3. Try company site team/about page -> LLM name extraction
  let siteFounder: { name: string; title: string } | null = null;
  const pageText = await fetchTeamPageText(domain);
  if (pageText) {
    siteFounder = await extractFounderFromPageText(companyName, pageText);
  }

  let verifiedCandidate: {
    name: string;
    title: string;
    email: string;
    confidence: number;
    source: string;
  } | null = null;

  for (const provider of providers) {
    if (verifiedCandidate) break;

    if (siteFounder) {
      const { firstName, lastName } = splitName(siteFounder.name);
      if (firstName && lastName) {
        const found = await provider.findEmail({ domain, firstName, lastName });
        if (found) {
          const verified = await provider.verifyEmail(found.email);
          if (isReliableVerification(verified)) {
            verifiedCandidate = {
              name: siteFounder.name,
              title: siteFounder.title,
              email: verified.email,
              confidence: Math.max(found.confidence, verified.confidence),
              source: `${provider.id}+site`,
            };
            break;
          }
        }
      }
    }

    // Fallback: provider domain search filtered by Founder/CEO/CTO
    const candidates = await provider.domainSearch(domain);
    for (const cand of candidates.slice(0, 3)) {
      const verified = await provider.verifyEmail(cand.email);
      if (isReliableVerification(verified)) {
        verifiedCandidate = {
          name: cand.name,
          title: cand.title,
          email: verified.email,
          confidence: Math.max(cand.confidence, verified.confidence),
          source: provider.id,
        };
        break;
      }
    }
  }

  // 4. If no reliable verified email found, do NOT charge a lookup
  if (!verifiedCandidate) {
    return {
      ok: false,
      cached: false,
      code: "NOT_FOUND",
      usage: usageBefore,
      careersUrl: `https://${domain}/careers`,
      contactUrl: `https://${domain}`,
      message: "Couldn't find a verified email",
    };
  }

  // 5. Store in shared founders cache and increment lookup usage
  const nowIso = new Date().toISOString();
  const { data: savedFounder, error: saveErr } = await admin
    .from("founders")
    .upsert(
      {
        company_id: companyId,
        name: verifiedCandidate.name,
        title: verifiedCandidate.title,
        email: verifiedCandidate.email,
        email_confidence: verifiedCandidate.confidence,
        source: verifiedCandidate.source,
        verified_at: nowIso,
      },
      { onConflict: "company_id,email" }
    )
    .select("id, company_id, name, title, email, email_confidence, source, verified_at")
    .single();

  if (saveErr || !savedFounder) {
    throw new Error(saveErr?.message || "Failed to cache founder.");
  }

  await incrementLookupUsage(userId);
  const usageAfter = await getLookupUsageStatus(userId, profileRow?.plan);

  return {
    ok: true,
    cached: false,
    founder: savedFounder as FounderRecord,
    usage: usageAfter,
  };
}
