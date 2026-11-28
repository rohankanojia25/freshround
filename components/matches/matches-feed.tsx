"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ExternalLink,
  FileEdit,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { EmptyLineIllustration } from "@/components/app/empty-illustration";
import { SKIP_REASONS } from "@/lib/schemas/matching";
import type { QuotaStatus } from "@/lib/services/matching";

export interface MatchCardItem {
  id: string;
  score: number;
  reason: string;
  top_pick: boolean;
  status: string;
  created_at: string;
  company: {
    id: string;
    name: string;
    domain: string;
    description: string;
    stage: string;
    amount_raised: string | null;
    funding_date: string | null;
    location: string;
    remote_friendly: boolean;
    source_urls: string[];
  };
}

export function MatchesFeed({
  initialMatches,
  initialQuota,
  hasCandidateProfile,
  timezone,
}: {
  initialMatches: MatchCardItem[];
  initialQuota: QuotaStatus;
  hasCandidateProfile: boolean;
  timezone: string;
}) {
  const router = useRouter();
  const [matches, setMatches] = useState<MatchCardItem[]>(initialMatches);
  const [quota, setQuota] = useState<QuotaStatus>(initialQuota);
  const [generating, setGenerating] = useState(false);
  const [skippingId, setSkippingId] = useState<string | null>(null);
  const [busySkipId, setBusySkipId] = useState<string | null>(null);
  const [upgradePrompt, setUpgradePrompt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleMatches = matches.filter((m) => m.status !== "skipped");
  // Show the badge on one match only: the best top pick.
  const topPickId = visibleMatches
    .filter((m) => m.top_pick)
    .sort((a, b) => b.score - a.score)[0]?.id;

  function formatDate(iso: string | null): string {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        month: "short",
        day: "numeric",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  }

  async function handleGenerateNow() {
    setGenerating(true);
    setError(null);
    setUpgradePrompt(null);

    try {
      const res = await fetch("/api/matches/generate", { method: "POST" });
      const data = await res.json();

      if (res.status === 403 && data.upgradeRequired) {
        setUpgradePrompt(
          data.error ||
            "You've reached your match limit. Upgrade to Starter or Pro for more daily matches."
        );
        if (data.quota) setQuota(data.quota);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Could not generate matches right now.");
        return;
      }

      if (data.code === "NO_CANDIDATES") {
        setError(
          "No new startups match your filters yet. New ones arrive every morning."
        );
        return;
      }

      if (data.code === "NO_STRONG_MATCHES") {
        setError(
          "No strong matches among today's startups, so none of your matches were used. New startups arrive every morning."
        );
        return;
      }

      if (data.quota) setQuota(data.quota);
      router.refresh();
    } catch {
      setError("Network error while generating matches.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSkip(
    matchId: string,
    reason?: (typeof SKIP_REASONS)[number]
  ) {
    setBusySkipId(matchId);
    setError(null);

    try {
      const res = await fetch(`/api/matches/${matchId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: "skipped",
          ...(reason ? { skip_reason: reason } : {}),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not skip match.");
        return;
      }

      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, status: "skipped" } : m))
      );
      setSkippingId(null);
    } catch {
      setError("Network error while updating match.");
    } finally {
      setBusySkipId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl text-[var(--text)]">Daily Matches</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {quota.plan.toUpperCase()} plan · {quota.remaining} of {quota.limit}{" "}
            {quota.window === "lifetime" ? "total" : "today"} remaining
          </p>
        </div>

        {hasCandidateProfile && visibleMatches.length > 0 && (
          <button
            type="button"
            onClick={handleGenerateNow}
            disabled={generating}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)] disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Matching...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                Generate matches
              </>
            )}
          </button>
        )}
      </div>

      {upgradePrompt && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-[20px] border border-[var(--accent)]/50 bg-[var(--accent)]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-[var(--text)]">{upgradePrompt}</p>
          <Link
            href="/app/billing"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)]"
          >
            Upgrade plan
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3.5 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {!hasCandidateProfile ? (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            Share your background first
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
            Upload your resume or paste your profile so Freshround can score freshly
            funded startups for you.
          </p>
          <Link
            href="/app/onboarding"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-[var(--primary-foreground)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Start onboarding
          </Link>
        </div>
      ) : visibleMatches.length === 0 ? (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
          <EmptyLineIllustration />
          <h2 className="mt-4 font-heading text-2xl text-[var(--ink)]">
            No fresh rounds yet. They land every morning.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            Your first matches arrive tomorrow at 8 AM — or generate 3 now.
          </p>
          <button
            type="button"
            onClick={handleGenerateNow}
            disabled={generating}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[var(--sprout)] px-6 py-3 text-base font-medium text-[var(--primary-foreground)] font-semibold transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating matches...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Generate my matches now
              </>
            )}
          </button>
        </div>
      ) : (
        <>
        {visibleMatches.length > 1 && (
          <p className="-mb-2 text-[0.88rem] text-[var(--muted)] md:hidden">
            {visibleMatches.length} matches. Swipe to see the next one.
          </p>
        )}
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0">
          {visibleMatches.map((match) => {
            const c = match.company;
            const sourceUrl = c.source_urls?.[0] || `https://${c.domain}`;
            const stageAmount = [
              c.stage !== "unknown" ? c.stage.toUpperCase() : null,
              c.amount_raised,
            ]
              .filter(Boolean)
              .join(" · ");
            const dateLabel = formatDate(c.funding_date || match.created_at);

            return (
              <article
                key={match.id}
                className="flex w-[calc(100vw-2.5rem)] max-w-[360px] shrink-0 snap-center flex-col justify-between rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] md:w-auto md:max-w-none"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-heading text-2xl text-[var(--ink)]">
                        <Link
                          href={`/app/matches/${match.id}`}
                          className="hover:underline decoration-[var(--sprout)] underline-offset-4"
                        >
                          {c.name}
                        </Link>
                      </h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {stageAmount && (
                          <span className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--sprout)]">
                            {stageAmount}
                          </span>
                        )}
                        {dateLabel && (
                          <span className="font-mono text-[11px] text-[var(--muted)]">
                            {dateLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {match.id === topPickId && (
                      <span className="shrink-0 rounded-full bg-[var(--sprout)]/12 px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--sprout)]">
                        Top pick
                      </span>
                    )}
                  </div>

                  {c.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-[var(--muted)]">
                      {c.description}
                    </p>
                  )}

                  <div className="mt-3 rounded-[16px] border border-[var(--border)] bg-[var(--paper)] p-3.5">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--sprout)]">
                      Why you fit
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">
                      {match.reason}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/app/matches/${match.id}`}
                      className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-[var(--sprout)] hover:underline"
                    >
                      View details
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 font-mono text-xs font-medium text-[var(--muted)] underline hover:text-[var(--ink)]"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="mt-4 border-t border-[var(--border)] pt-4">
                  {skippingId === match.id ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[var(--muted)]">
                        Why skip? (optional — improves future matches)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {SKIP_REASONS.map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            disabled={busySkipId === match.id}
                            onClick={() => handleSkip(match.id, reason)}
                            className="min-h-[36px] rounded-full border border-[var(--border)] bg-[var(--paper)] px-3 text-xs font-medium capitalize text-[var(--ink)] hover:border-[var(--sprout)]"
                          >
                            {reason}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={busySkipId === match.id}
                          onClick={() => handleSkip(match.id)}
                          className="min-h-[36px] rounded-full px-2 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                        >
                          Just skip
                        </button>
                        <button
                          type="button"
                          onClick={() => setSkippingId(null)}
                          aria-label="Cancel skip"
                          className="ml-auto min-h-[36px] px-2 text-xs text-[var(--muted)]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/app/drafts?matchId=${match.id}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--sprout)] px-4 text-sm font-medium text-[var(--primary-foreground)] font-semibold transition-transform active:scale-[0.97]"
                      >
                        <FileEdit className="h-4 w-4" aria-hidden="true" />
                        {match.status === "sent"
                          ? "View sent email"
                          : match.status === "drafted"
                            ? "Open draft"
                            : "Draft email"}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSkippingId(match.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--paper)] px-3.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        Skip
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
}
