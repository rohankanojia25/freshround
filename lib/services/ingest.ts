import { createAdminClient } from "@/lib/supabase/admin";
import { collectAllEvents, type NormalizedEvent } from "@/lib/services/news";
import { enrichStartupEventsBatch, LlmHardError } from "@/lib/services/llm";

export interface IngestRunSummary {
  jobRunId: string | null;
  counts: {
    fetched_events: number;
    skipped_existing: number;
    skipped_non_startups: number;
    new_companies: number;
    updated_companies: number;
    inserted_events: number;
  };
  errors: string[];
}

// Sources that are mostly real startups (always worth checking).
const STARTUP_SOURCES = new Set([
  "ycombinator",
  "hn-who-is-hiring",
  "product-hunt",
  "eu-startups",
  "crunchbase-news",
  "inc42-funding",
]);

const STRONG_SIGNALS =
  /\b(raises?|raised|raising|funding round|seed round|pre-seed|seed funding|series [ab]\b|angel round|backed by|led by|yc [sfwx]\d{2}|y combinator|launch(es|ed)? |hiring|founding engineer)/i;
const WEAK_SIGNALS = /\b(startup|founders?|co-?founder|stealth|venture|investors?|\$\d+(\.\d+)?\s?(m|million)|₹\s?\d+\s?(cr|crore))/i;
const NOISE =
  /\b(apple|google|meta|microsoft|amazon|nvidia|openai|tesla|samsung|ipo|earnings|lawsuit|layoffs?|acquires|opinion|podcast|webinar|how to|best .* of 20\d\d)\b/i;

/** Higher = more likely to be an early-stage startup worth an AI check. */
function scoreEvent(ev: NormalizedEvent): number {
  const text = `${ev.title} ${ev.rawText.slice(0, 600)}`;
  let score = 0;
  if (STARTUP_SOURCES.has(ev.source)) score += 2;
  if (STRONG_SIGNALS.test(text)) score += 3;
  if (WEAK_SIGNALS.test(text)) score += 1;
  if (NOISE.test(ev.title)) score -= 2;
  return score;
}

/** Best articles first, taking turns between sources so none hogs the batch. */
function rankAndInterleave(events: NormalizedEvent[]): NormalizedEvent[] {
  const bySource = new Map<string, NormalizedEvent[]>();
  for (const ev of [...events].sort((a, b) => scoreEvent(b) - scoreEvent(a))) {
    const list = bySource.get(ev.source) ?? [];
    list.push(ev);
    bySource.set(ev.source, list);
  }
  const queues = [...bySource.values()];
  const out: NormalizedEvent[] = [];
  while (queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) out.push(next);
    }
  }
  // Keep the interleave, but strongest candidates still lead.
  return out.sort((a, b) => Math.sign(scoreEvent(b)) - Math.sign(scoreEvent(a)));
}

/** Fill stage / amount from the article text when the AI left them empty. */
function withInferredFunding<T extends { stage: string; amount_raised?: string | null }>(
  enriched: T,
  ev: NormalizedEvent
): T {
  const text = `${ev.title} ${ev.rawText.slice(0, 1500)}`;
  let stage = enriched.stage;
  if (!stage || stage === "unknown") {
    if (/\bpre-?seed\b/i.test(text)) stage = "pre-seed";
    else if (/\bseries\s+a\b/i.test(text)) stage = "series-a";
    else if (/\bseries\s+b\b/i.test(text)) stage = "series-b";
    else if (/\bseries\s+[c-h]\b|\bipo\b/i.test(text)) stage = "later";
    else if (/\bseed\b/i.test(text)) stage = "seed";
    else if (/\b(yc|y combinator)\s*[swfx]?\d{0,2}\b/i.test(text)) stage = "pre-seed";
  }
  let amount = enriched.amount_raised ?? null;
  if (!amount) {
    const m = text.match(
      /(?:[$€£]\s?\d+(?:\.\d+)?\s?(?:m|mn|million|b|bn|billion)\b|₹\s?\d+(?:\.\d+)?\s?(?:cr|crore|lakh)\b|(?:rs\.?|inr)\s?\d+(?:\.\d+)?\s?(?:cr|crore)\b)/i
    );
    if (m) amount = m[0].replace(/\s+/g, "").replace(/million|mn/i, "M").replace(/billion|bn/i, "B");
  }
  return { ...enriched, stage, amount_raised: amount };
}

function mergeUnique(existing: string[] | null, incoming: string[]): string[] {
  return Array.from(new Set([...(existing ?? []), ...incoming].filter(Boolean)));
}

function safeFundingDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export async function runIngestPipeline(): Promise<IngestRunSummary> {
  const admin = createAdminClient();
  const startedAt = new Date().toISOString();

  const { data: runRow } = await admin
    .from("job_runs")
    .insert({ job: "ingest", started_at: startedAt })
    .select("id")
    .single();

  const jobRunId: string | null = runRow?.id ?? null;

  const counts = {
    fetched_events: 0,
    skipped_existing: 0,
    skipped_non_startups: 0,
    new_companies: 0,
    updated_companies: 0,
    inserted_events: 0,
  };

  const { events, errors } = await collectAllEvents();
  counts.fetched_events = events.length;

  try {
    // Deduplicate incoming URLs within this batch
    const uniqueByUrl = new Map<string, NormalizedEvent>();
    for (const ev of events) {
      if (ev.url && !uniqueByUrl.has(ev.url)) {
        uniqueByUrl.set(ev.url, ev);
      }
    }

    const candidateUrls = Array.from(uniqueByUrl.keys());
    const existingUrlSet = new Set<string>();

    if (candidateUrls.length > 0) {
      const { data: existingRows } = await admin
        .from("company_events")
        .select("url")
        .in("url", candidateUrls);

      for (const row of existingRows ?? []) {
        if (row.url) existingUrlSet.add(row.url);
      }

      // Articles already checked and rejected in earlier runs.
      // (Table from migration 0011; ignored if it doesn't exist yet.)
      const { data: seenRows } = await admin
        .from("ingest_seen_urls")
        .select("url")
        .in("url", candidateUrls);
      for (const row of seenRows ?? []) {
        if (row.url) existingUrlSet.add(row.url);
      }
    }

    // URLs rejected in this run, remembered so the next run moves on.
    const rejectedUrls: string[] = [];

    const newEvents = Array.from(uniqueByUrl.values()).filter((ev) => {
      if (existingUrlSet.has(ev.url)) {
        counts.skipped_existing += 1;
        return false;
      }
      return true;
    });

    // Articles with no startup signal at all are skipped without using AI.
    const candidates = rankAndInterleave(newEvents);
    const worthChecking = candidates.filter((ev) => scoreEvent(ev) > 0);
    for (const ev of candidates) {
      if (scoreEvent(ev) <= 0) {
        counts.skipped_non_startups += 1;
        rejectedUrls.push(ev.url);
      }
    }

    // Free-tier friendly: classify many items per AI request.
    // Defaults: up to 30 items per run in 2 requests (env-tunable).
    const maxEvents = Number(process.env.INGEST_MAX_EVENTS || 30);
    const perRequest = Number(process.env.INGEST_BATCH_SIZE || 15);
    const batch = worthChecking.slice(0, maxEvents);

    for (let i = 0; i < batch.length; i += perRequest) {
      const slice = batch.slice(i, i + perRequest);
      let enrichedResults: PromiseSettledResult<{
        ev: NormalizedEvent;
        enriched: Awaited<ReturnType<typeof enrichStartupEventsBatch>>[number] & object;
      }>[];
      try {
        const out = await enrichStartupEventsBatch(slice);
        enrichedResults = slice.map((ev, idx) => {
          const enriched = out[idx];
          if (!enriched) rejectedUrls.push(ev.url);
          return enriched
            ? { status: "fulfilled" as const, value: { ev, enriched } }
            : {
                status: "rejected" as const,
                reason: new Error(`No result for "${ev.title.slice(0, 60)}"`),
              };
        });
      } catch (err) {
        errors.push(
          `Enrich batch failed: ${err instanceof Error ? err.message : "unknown"}`
        );
        if (err instanceof LlmHardError) break;
        continue;
      }

      for (const result of enrichedResults) {
        if (result.status === "rejected") {
          errors.push(
            `Enrich failed: ${
              result.reason instanceof Error ? result.reason.message : "unknown"
            }`
          );
          continue;
        }

        const { ev, enriched: enrichedRaw } = result.value;
        const enriched = withInferredFunding(enrichedRaw, ev);
        if (!enriched.is_startup || !enriched.domain || !enriched.name) {
          counts.skipped_non_startups += 1;
          rejectedUrls.push(ev.url);
          continue;
        }

        const { data: existingCompany } = await admin
          .from("companies")
          .select(
            "id, description, stage, amount_raised, funding_date, location, remote_friendly, industries, hiring_signals, source_urls"
          )
          .eq("domain", enriched.domain)
          .maybeSingle();

        let companyId: string | null = null;

        if (existingCompany) {
          const { data: updated, error: updateErr } = await admin
            .from("companies")
            .update({
              description:
                existingCompany.description || enriched.description,
              stage:
                enriched.stage !== "unknown"
                  ? enriched.stage
                  : existingCompany.stage,
              amount_raised:
                enriched.amount_raised ?? existingCompany.amount_raised,
              funding_date:
                safeFundingDate(enriched.funding_date) ??
                existingCompany.funding_date,
              location: enriched.location || existingCompany.location,
              remote_friendly:
                existingCompany.remote_friendly || enriched.remote_friendly,
              industries: mergeUnique(
                existingCompany.industries,
                enriched.industries
              ),
              hiring_signals: mergeUnique(
                existingCompany.hiring_signals,
                enriched.hiring_signals
              ),
              source_urls: mergeUnique(existingCompany.source_urls, [ev.url]),
              last_seen_at: new Date().toISOString(),
            })
            .eq("id", existingCompany.id)
            .select("id")
            .single();

          if (updateErr) {
            errors.push(`Company update (${enriched.domain}): ${updateErr.message}`);
            continue;
          }
          companyId = updated?.id ?? existingCompany.id;
          counts.updated_companies += 1;
        } else {
          const { data: inserted, error: insertErr } = await admin
            .from("companies")
            .insert({
              name: enriched.name,
              domain: enriched.domain,
              description: enriched.description,
              stage: enriched.stage,
              amount_raised: enriched.amount_raised,
              funding_date: safeFundingDate(enriched.funding_date),
              location: enriched.location,
              remote_friendly: enriched.remote_friendly,
              industries: enriched.industries,
              hiring_signals: enriched.hiring_signals,
              source_urls: [ev.url],
              last_seen_at: new Date().toISOString(),
            })
            .select("id")
            .single();

          if (insertErr) {
            errors.push(`Company insert (${enriched.domain}): ${insertErr.message}`);
            continue;
          }
          companyId = inserted?.id ?? null;
          counts.new_companies += 1;
        }

        if (companyId) {
          const { error: eventErr } = await admin
            .from("company_events")
            .upsert(
              {
                company_id: companyId,
                type: ev.type,
                title: ev.title,
                url: ev.url,
                date: ev.date,
                raw_text: ev.rawText.slice(0, 8000),
              },
              { onConflict: "url", ignoreDuplicates: true }
            );

          if (eventErr) {
            errors.push(`Event insert (${ev.url}): ${eventErr.message}`);
          } else {
            counts.inserted_events += 1;
          }
        }
      }
    }

    if (rejectedUrls.length > 0) {
      const { error: seenErr } = await admin
        .from("ingest_seen_urls")
        .upsert(
          rejectedUrls.map((url) => ({ url })),
          { onConflict: "url", ignoreDuplicates: true }
        );
      if (seenErr) {
        errors.push(
          `Could not remember skipped articles (run migration 0011): ${seenErr.message}`
        );
      }
    }
  } finally {
    if (jobRunId) {
      await admin
        .from("job_runs")
        .update({
          finished_at: new Date().toISOString(),
          counts,
          errors,
        })
        .eq("id", jobRunId);
    }
  }

  return { jobRunId, counts, errors };
}
