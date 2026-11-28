import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileEdit,
  Globe,
  MapPin,
  Newspaper,
  Rocket,
  Sparkles,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { safeTimezone } from "@/lib/services/matching";
import { decodeEntities } from "@/lib/text";

export const metadata = {
  title: "Match details",
};

// Per-user page: always render on request (nothing to prerender).
export const instant = false;

type CompanyRow = {
  id: string;
  name: string;
  domain: string;
  description: string;
  stage: string;
  amount_raised: string | null;
  funding_date: string | null;
  location: string;
  remote_friendly: boolean;
  industries: string[] | null;
  hiring_signals: string[] | null;
  source_urls: string[] | null;
};

const EVENT_LABEL: Record<string, string> = {
  funding: "Funding",
  launch: "Launch",
  hiring: "Hiring",
};

function formatDate(iso: string | null | undefined, timezone: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function snippet(text: string, max = 220): string {
  const clean = decodeEntities(text).replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

async function MatchDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const [{ data: matchRow }, { data: profileRow }] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, score, reason, top_pick, status, created_at, companies(id, name, domain, description, stage, amount_raised, funding_date, location, remote_friendly, industries, hiring_signals, source_urls)"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("profiles").select("timezone").eq("id", user.id).maybeSingle(),
  ]);

  if (!matchRow) notFound();

  const rel = matchRow.companies as CompanyRow | CompanyRow[] | null;
  const company = Array.isArray(rel) ? rel[0] : rel;
  if (!company) notFound();

  const timezone = safeTimezone(profileRow?.timezone);

  const [{ data: events }, { data: founders }] = await Promise.all([
    supabase
      .from("company_events")
      .select("id, type, title, url, date, raw_text")
      .eq("company_id", company.id)
      .order("date", { ascending: false })
      .limit(6),
    supabase
      .from("founders")
      .select("id, name, title")
      .eq("company_id", company.id)
      .order("verified_at", { ascending: false })
      .limit(3),
  ]);

  const stageLabel =
    company.stage && company.stage !== "unknown"
      ? company.stage.replace("-", " ").toUpperCase()
      : null;
  const website = company.domain ? `https://${company.domain}` : null;
  const industries = company.industries ?? [];
  const hiringSignals = company.hiring_signals ?? [];
  const alreadyHandled = matchRow.status === "sent" || matchRow.status === "skipped";

  return (
    <div className="space-y-6 pb-24 md:pb-0">
      <Link
        href="/app/matches"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to matches
      </Link>

      {/* Header */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">Fresh round</p>
            <h1 className="mt-2 font-heading text-[clamp(2rem,5vw,3rem)] leading-[1.05] text-[var(--ink)]">
              {company.name}
            </h1>
          </div>
          {matchRow.top_pick && (
            <span className="shrink-0 rounded-full bg-[var(--sprout)]/12 px-3 py-1 font-mono text-[11px] font-medium text-[var(--sprout)]">
              Top pick
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px]">
          {(stageLabel || company.amount_raised) && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 font-medium text-[var(--sprout)]">
              {[stageLabel, company.amount_raised].filter(Boolean).join(" · ")}
            </span>
          )}
          {company.funding_date && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-[var(--muted)]">
              Raised {formatDate(company.funding_date, timezone)}
            </span>
          )}
          {company.location && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-[var(--muted)]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {company.location}
            </span>
          )}
          <span className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-[var(--muted)]">
            {company.remote_friendly ? "Remote friendly" : "Remote unclear"}
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-[var(--muted)]">
            Fit score {matchRow.score}/100
          </span>
        </div>

        {company.description && (
          <p className="mt-5 max-w-[62ch] text-[var(--ink)]">
            {decodeEntities(company.description)}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {!alreadyHandled && (
            <Link href={`/app/drafts?matchId=${matchRow.id}`} className="btn-primary">
              <FileEdit className="h-4 w-4" aria-hidden="true" />
              Draft email to the founder
            </Link>
          )}
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              Visit {company.domain}
            </a>
          )}
        </div>
        {alreadyHandled && (
          <p className="mt-3 font-mono text-xs text-[var(--muted)]">
            {matchRow.status === "sent"
              ? "You've already emailed this founder. See the Sent tab."
              : "You skipped this match."}
          </p>
        )}
      </section>

      {/* Why you fit */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6">
        <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--sprout)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Why you fit
        </div>
        <p className="mt-2 leading-relaxed text-[var(--ink)]">{matchRow.reason}</p>
      </section>

      {/* Details grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="font-heading text-2xl text-[var(--ink)]">What they do</h2>
          {industries.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {industries.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-3 py-1 text-xs text-[var(--ink)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">No industry tags yet.</p>
          )}

          <h3 className="mt-6 flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
            <Rocket className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            Hiring signals
          </h3>
          {hiringSignals.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm text-[var(--ink)]">
              {hiringSignals.map((signal) => (
                <li key={signal} className="flex gap-2">
                  <span className="text-[var(--sprout)]">•</span>
                  {signal}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-[var(--muted)]">
              No public job posts spotted yet. Freshly funded teams often hire before
              they post, which is why a short note can land well.
            </p>
          )}
        </section>

        <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="font-heading text-2xl text-[var(--ink)]">Who to contact</h2>
          {founders && founders.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {founders.map((f) => (
                <li key={f.id} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sprout)]/12 text-[var(--sprout)]">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[var(--ink)]">{f.name}</p>
                    <p className="text-xs text-[var(--muted)]">{f.title}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              We find the founder and a verified email when you click{" "}
              <span className="font-medium text-[var(--ink)]">Draft email</span>.
            </p>
          )}
        </section>
      </div>

      {/* News */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <h2 className="flex items-center gap-2 font-heading text-2xl text-[var(--ink)]">
          <Newspaper className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
          Recent news
        </h2>
        {events && events.length > 0 ? (
          <ol className="mt-4 space-y-4">
            {events.map((ev) => (
              <li key={ev.id} className="border-l-2 border-[var(--border)] pl-4">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                  <span className="rounded-full bg-[var(--paper)] px-2 py-0.5 text-[var(--sprout)]">
                    {EVENT_LABEL[ev.type] ?? ev.type}
                  </span>
                  <span>{formatDate(ev.date, timezone)}</span>
                </div>
                <a
                  href={ev.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-start gap-1 text-sm font-medium text-[var(--ink)] hover:underline"
                >
                  {decodeEntities(ev.title)}
                  <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
                {ev.raw_text && (
                  <p className="mt-1 text-sm text-[var(--muted)]">{snippet(ev.raw_text)}</p>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <ul className="mt-3 space-y-2">
            {(company.source_urls ?? []).map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 break-all text-sm text-[var(--ink)] hover:underline"
                >
                  {url}
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-96 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
      }
    >
      <MatchDetails params={params} />
    </Suspense>
  );
}
