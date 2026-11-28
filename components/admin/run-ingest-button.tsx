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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ingest failed.");
        return;
      }

      const c = data.counts ?? {};
      setStatusMessage(
        `Done: ${c.new_companies ?? 0} new companies, ${c.updated_companies ?? 0} updated, ${c.inserted_events ?? 0} events inserted (${c.skipped_existing ?? 0} already seen).`
      );
      router.refresh();
    } catch {
      setError("Network error while running ingest.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleRun}
        disabled={loading}
        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95 disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Running ingest...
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
