"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play } from "lucide-react";

export function RunIngestButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRun() {
    setLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/ingest", { method: "POST" });
      const text = await res.text();
      let data: { error?: string; counts?: Record<string, number>; errors?: unknown[] } = {};
      try {
        data = JSON.parse(text);
      } catch {
        setError(
          res.status === 504
            ? "The run took too long and was stopped. Try again; it continues where it left off."
            : `Server error (${res.status}). Try again in a minute.`
        );
        return;
      }
      if (!res.ok) {
        setError(data.error || "Ingest failed.");
        return;
      }

      const c = data.counts ?? {};
      const errCount = Array.isArray(data.errors) ? data.errors.length : 0;
      setStatusMessage(
        `Added ${c.new_companies ?? 0} new companies and updated ${c.updated_companies ?? 0}. Skipped ${c.skipped_non_startups ?? 0} non-startups.${
          errCount ? ` ${errCount} ${errCount === 1 ? "error" : "errors"}, see Job history.` : ""
        }`
      );
      router.refresh();
    } catch {
      setError("Network error while running ingest.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2 sm:max-w-xs sm:text-right">
      <button
        type="button"
        onClick={handleRun}
        disabled={loading}
        className="inline-flex min-h-[48px] items-center justify-center gap-2 w-full rounded-[14px] bg-[var(--primary)] px-5 py-2.5 text-[0.95rem] font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--sprout-2)] disabled:opacity-60 sm:w-auto"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Collecting startups…
          </>
        ) : (
          <>
            <Play className="h-4 w-4" aria-hidden="true" />
            Run ingest now
          </>
        )}
      </button>

      {statusMessage && (
        <p role="status" className="text-sm text-[var(--primary)]">
          {statusMessage}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--ink)]">
          {error}
        </p>
      )}
    </div>
  );
}
