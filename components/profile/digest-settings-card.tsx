"use client";

import { useState, type FormEvent } from "react";
import { Bell, Check, Loader2 } from "lucide-react";

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 6 AM to 9 PM

function formatHour(hour: number): string {
  if (hour === 0) return "12:00 AM";
  if (hour === 12) return "12:00 PM";
  return hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`;
}

export function DigestSettingsCard({
  initialEnabled,
  initialHour,
  initialWeekends,
}: {
  initialEnabled: boolean;
  initialHour: number;
  initialWeekends: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [hour, setHour] = useState(initialHour);
  const [weekends, setWeekends] = useState(initialWeekends);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/profile/digest", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          digest_enabled: enabled,
          digest_hour: hour,
          digest_weekends: weekends,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not save digest settings.");
        return;
      }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-4 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-start gap-3">
        <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[20px] bg-[var(--primary)]/12 text-[var(--primary)]">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-heading text-2xl text-[var(--text)]">
            Daily Email Digest
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Get today&apos;s startup matches and one-click reply reminders.
          </p>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4">
          <span className="text-sm font-medium text-[var(--text)]">
            Daily digest emails
          </span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-5 w-5 accent-[var(--primary)]"
          />
        </label>

        <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4">
          <label
            htmlFor="digest-hour"
            className="text-sm font-medium text-[var(--text)]"
          >
            Delivery time (your local time)
          </label>
          <select
            id="digest-hour"
            value={hour}
            disabled={!enabled}
            onChange={(e) => setHour(Number(e.target.value))}
            className="min-h-[36px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text)] disabled:opacity-50"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {formatHour(h)}
              </option>
            ))}
          </select>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4">
          <span className="text-sm font-medium text-[var(--text)]">
            Include weekends
          </span>
          <input
            type="checkbox"
            checked={weekends}
            disabled={!enabled}
            onChange={(e) => setWeekends(e.target.checked)}
            className="h-5 w-5 accent-[var(--primary)] disabled:opacity-50"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[var(--ink)]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Saving...
          </>
        ) : saved ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            Saved
          </>
        ) : (
          "Save digest settings"
        )}
      </button>
    </form>
  );
}
