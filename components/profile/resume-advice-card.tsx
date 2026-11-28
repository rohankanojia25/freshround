"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

export function ResumeAdviceCard({ hasProfile }: { hasProfile: boolean }) {
  const [suggestions, setSuggestions] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGetAdvice() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/resume-advice", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate suggestions.");
        return;
      }
      setSuggestions(data.suggestions ?? []);
    } catch {
      setError("Network error while fetching suggestions.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-2xl text-[var(--text)]">
            Improve my resume
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Get 5 specific suggestions tailored to early-stage founders — no generic
            rewrites.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGetAdvice}
          disabled={loading || !hasProfile}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Improve my resume
            </>
          )}
        </button>
      </div>

      {!hasProfile && (
        <p className="mt-3 text-xs text-[var(--muted)]">
          Complete onboarding first to unlock resume suggestions.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {suggestions && suggestions.length > 0 && (
        <ol className="mt-4 space-y-2.5 border-t border-[var(--border)] pt-4">
          {suggestions.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text)]"
            >
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/12 text-xs font-semibold text-[var(--primary)]">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
