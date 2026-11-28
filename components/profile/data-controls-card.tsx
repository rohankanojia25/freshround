"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, ShieldAlert, Trash2 } from "lucide-react";

export function DataControlsCard() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDeleteAll() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not delete your data.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while deleting data.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-4 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
      <div>
        <h2 className="font-heading text-2xl text-[var(--text)]">Your Data</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Export everything we store for your account or permanently delete it.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <a
          href="/api/account/export"
          download="freshround-data.json"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download my data (JSON)
        </a>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 px-4 text-sm font-medium text-[var(--ink)]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete all my data
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[var(--ink)]">
          {error}
        </p>
      )}

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-data-title"
          className="space-y-4 rounded-[20px] border border-[var(--sunrise)] bg-[var(--bg)] p-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink)]"
              aria-hidden="true"
            />
            <div>
              <h3
                id="delete-data-title"
                className="font-heading text-xl text-[var(--text)]"
              >
                Permanently delete all your data?
              </h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                This hard-deletes your profile, uploaded resume files, matches,
                drafts, sent history, Gmail OAuth tokens, and auth account. This
                cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAll}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[var(--ink)] px-4 text-sm font-medium text-[var(--paper)] disabled:opacity-60"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Deleting...
                </>
              ) : (
                "Yes, delete everything"
              )}
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmOpen(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[20px] border border-[var(--border)] px-4 text-sm font-medium text-[var(--text)]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
