import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";

export async function getFreshRoundsLast24hCount(): Promise<number> {
  "use cache";
  cacheLife("hours");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return 0;
  }

  try {
    const client = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await client
      .from("company_events")
      .select("company_id")
      .gte("created_at", since);

    if (error || !data) return 0;

    const uniqueCompanies = new Set(
      data.map((row) => row.company_id).filter(Boolean)
    );
    return uniqueCompanies.size;
  } catch {
    return 0;
  }
}

export interface FreshCompanyChip {
  id: string;
  name: string;
  stage: string;
  amountRaised: string | null;
  ageLabel: string;
}

export async function getFreshThisWeekCompanies(): Promise<FreshCompanyChip[]> {
  "use cache";
  cacheLife("hours");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return [];
  }

  try {
    const client = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await client
      .from("company_events")
      .select(
        "date, companies!inner(id, name, stage, amount_raised)"
      )
      .gte("date", sevenDaysAgo)
      .order("date", { ascending: false })
      .limit(48);

    if (error || !data) return [];

    const nowMs = Date.now();
    const seen = new Set<string>();
    const results: FreshCompanyChip[] = [];

    for (const row of data) {
      const compRel = row.companies as
        | { id: string; name: string; stage: string; amount_raised: string | null }
        | Array<{
            id: string;
            name: string;
            stage: string;
            amount_raised: string | null;
          }>
        | null;
      const c = Array.isArray(compRel) ? compRel[0] : compRel;
      if (!c || seen.has(c.id)) continue;
      seen.add(c.id);

      const diffHours = Math.max(
        1,
        Math.floor((nowMs - new Date(row.date).getTime()) / (1000 * 60 * 60))
      );
      const ageLabel =
        diffHours < 24 ? `${diffHours}h ago` : `${Math.floor(diffHours / 24)}d ago`;

      results.push({
        id: c.id,
        name: c.name,
        stage: c.stage && c.stage !== "unknown" ? c.stage.toUpperCase() : "NEW",
        amountRaised: c.amount_raised,
        ageLabel,
      });

      if (results.length >= 24) break;
    }

    return results;
  } catch {
    return [];
  }
}
