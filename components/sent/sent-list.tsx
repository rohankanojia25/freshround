"use client";

import { useState } from "react";
import { CheckCircle2, PauseCircle, Send } from "lucide-react";

export interface SentEmailItem {
  id: string;
  to_email: string;
  subject: string;
  sent_at: string;
  followups_enabled: boolean;
  followups_sent: number;
  next_followup_at: string | null;
  status: "active" | "replied" | "stopped" | "bounced";
}

export function SentList({
  initialItems,
  timezone,
}: {
  initialItems: SentEmailItem[];
  timezone: string;
}) {
  const [items, setItems] = useState<SentEmailItem[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function formatDate(iso: string | null): string {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16);
    }
  }

  async function updateStatus(id: string, status: "replied" | "stopped") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/sent/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not update email status.");
        return;
      }

      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                followups_enabled: false,
                next_followup_at: null,
              }
            : item
        )
      );
    } catch {
      setError("Network error while updating status.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[20px] bg-[var(--primary)]/12 text-[var(--primary)]">
          <Send className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-2xl text-[var(--text)]">
          No sent emails yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
          Once you approve and send a draft, it appears here with follow-up
          controls and one-tap &ldquo;Got a reply&rdquo; tracking.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3.5 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {items.map((item) => {
        const isActive = item.status === "active";
        return (
          <article
            key={item.id}
            className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate font-heading text-2xl text-[var(--text)]">
                  {item.subject}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  To: {item.to_email} · Sent {formatDate(item.sent_at)}
                </p>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                  item.status === "replied"
                    ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                    : item.status === "active"
                      ? "bg-[var(--accent)]/20 text-[var(--text)]"
                      : "border border-[var(--border)] text-[var(--muted)]"
                }`}
              >
                {item.status}
              </span>
            </div>

            <p className="mt-3 text-xs text-[var(--muted)]">
              {item.status === "replied"
                ? "Marked as replied — follow-ups stopped."
                : item.status === "stopped"
                  ? "Follow-ups stopped."
                  : item.followups_enabled && item.next_followup_at
                    ? `Follow-up ${item.followups_sent + 1} of 2 scheduled (${formatDate(
                        item.next_followup_at
                      )})`
                    : `${item.followups_sent} of 2 follow-ups sent`}
            </p>

            {isActive && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void updateStatus(item.id, "replied")}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Got a reply 🎉
                </button>

                {item.followups_enabled && (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void updateStatus(item.id, "stopped")}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-60"
                  >
                    <PauseCircle className="h-4 w-4" aria-hidden="true" />
                    Stop follow-ups
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
