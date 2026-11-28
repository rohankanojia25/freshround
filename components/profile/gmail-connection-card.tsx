"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Mail, Unplug } from "lucide-react";

export function GmailConnectionCard({
  connectedEmail,
  connectedAt,
}: {
  connectedEmail?: string | null;
  connectedAt?: string | null;
}) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDisconnect() {
    setDisconnecting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/gmail/disconnect", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not disconnect Gmail.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while disconnecting.");
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[20px] bg-[var(--primary)]/12 text-[var(--primary)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-2xl text-[var(--text)]">
              Gmail Sending
            </h2>
            {connectedEmail ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--primary)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Connected as {connectedEmail}
                {connectedAt ? ` (${connectedAt.slice(0, 10)})` : ""}
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                Connect Gmail with send-only permission (<code>gmail.send</code>)
                to send approved notes from your own inbox.
              </p>
            )}
          </div>
        </div>

        {connectedEmail ? (
          <button
            type="button"
            onClick={handleDisconnect}
            disabled={disconnecting}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)] hover:border-[var(--ink)] disabled:opacity-60"
          >
            {disconnecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Disconnecting...
              </>
            ) : (
              <>
                <Unplug className="h-4 w-4" aria-hidden="true" />
                Disconnect
              </>
            )}
          </button>
        ) : (
          <a
            href="/api/auth/gmail/connect"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95"
          >
            Connect Gmail
          </a>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--ink)]">
          {error}
        </p>
      )}
    </section>
  );
}
