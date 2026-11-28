"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  ExternalLink,
  Loader2,
  Mail,
  Search,
  UserCheck,
} from "lucide-react";
import type {
  FounderLookupResult,
  FounderRecord,
  LookupUsageStatus,
} from "@/lib/services/founderLookup";

export function FounderLookupPanel({
  matchId,
  companyName,
  companyDomain,
  initialFounder,
  initialUsage,
  onResolved,
}: {
  matchId: string;
  companyName: string;
  companyDomain: string;
  initialFounder: FounderRecord | null;
  initialUsage: LookupUsageStatus;
  /** Called once the lookup finishes: the founder, or null if none was found. */
  onResolved?: (founder: FounderRecord | null) => void;
}) {
  const [founder, setFounder] = useState<FounderRecord | null>(initialFounder);
  const [usage, setUsage] = useState<LookupUsageStatus>(initialUsage);
  const [cached, setCached] = useState<boolean>(Boolean(initialFounder));
  const [loading, setLoading] = useState(!initialFounder);
  const [notFoundUrls, setNotFoundUrls] = useState<{
    careersUrl: string;
    contactUrl: string;
  } | null>(null);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialFounder) return;
    let cancelled = false;

    fetch("/api/founders/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ matchId }),
    })
      .then(async (res) => {
        const data = (await res.json()) as FounderLookupResult & {
          error?: string;
        };
        if (cancelled) return;

        if (data.usage) setUsage(data.usage);

        if (res.status === 403 && data.code === "LIMIT_REACHED") {
          setLimitMessage(
            data.message || "You have reached your founder lookup limit."
          );
          onResolved?.(null);
          return;
        }

        if (!res.ok) {
          setError(data.error || "Could not look up founder.");
          onResolved?.(null);
          return;
        }

        if (data.ok && data.founder) {
          setFounder(data.founder);
          setCached(data.cached);
          onResolved?.(data.founder);
        } else {
          onResolved?.(null);
          setNotFoundUrls({
            careersUrl: data.careersUrl || `https://${companyDomain}/careers`,
            contactUrl: data.contactUrl || `https://${companyDomain}`,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while looking up founder.");
          onResolved?.(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run the lookup once per match
  }, [initialFounder, matchId, companyDomain]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-2xl text-[var(--text)]">
            {companyName}
          </h2>
          <p className="text-xs text-[var(--muted)]">{companyDomain}</p>
        </div>

        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
          Lookups: {usage.used} / {usage.limit}{" "}
          {usage.window === "lifetime" ? "total" : "this month"}
        </span>
      </div>

      {loading && (
        <div className="flex items-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" aria-hidden="true" />
          Finding verified founder email for {companyName}...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-4 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {limitMessage && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-[20px] border border-[var(--accent)]/50 bg-[var(--accent)]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-[var(--text)]">{limitMessage}</p>
          <Link
            href="/app/billing"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)]"
          >
            Upgrade plan
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      {founder && (
        <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[20px] bg-[var(--primary)]/12 text-[var(--primary)]">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-heading text-2xl text-[var(--text)]">
                  {founder.name}
                </h3>
                <p className="text-sm text-[var(--muted)]">{founder.title}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/12 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {founder.email_confidence}% verified
              </span>
              {cached && (
                <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--muted)]">
                  Cached (0 lookups used)
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
            <Mail className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--text)]">
              {founder.email}
            </span>
          </div>
        </section>
      )}

      {notFoundUrls && !founder && !loading && (
        <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-3">
            <Search className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
            <div className="space-y-3">
              <div>
                <h3 className="font-heading text-2xl text-[var(--text)]">
                  Couldn&apos;t find a verified email
                </h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  We never guess unverified addresses. This check did not count
                  toward your lookup quota.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={notFoundUrls.careersUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)]"
                >
                  Careers page
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={notFoundUrls.contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)]"
                >
                  Company site
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
