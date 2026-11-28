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

    // Free-tier friendly: classify many items per AI request.
    // Defaults: 15 items per run in a single request (env-tunable).
    const maxEvents = Number(process.env.INGEST_MAX_EVENTS || 15);
    const perRequest = Number(process.env.INGEST_BATCH_SIZE || 15);
    const batch = newEvents.slice(0, maxEvents);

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

        const { ev, enriched } = result.value;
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
