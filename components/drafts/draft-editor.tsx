"use client";

import { useState, type FormEvent, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  Mail,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { PlanTier } from "@/lib/config/plans";

export interface DraftVersion {
  id: string;
  version: number;
  subject: string;
  body: string;
  status: string;
  created_at: string;
}

const QUICK_CHIPS = [
  "Make it shorter",
  "More casual",
  "Mention my strongest project",
];

export function DraftEditor({
  matchId,
  founderId,
  founderEmail,
  gmailConnectedEmail,
  plan,
  initialVersions,
  autoGenerate = false,
}: {
  matchId: string;
  founderId?: string | null;
  founderEmail?: string | null;
  gmailConnectedEmail?: string | null;
  plan: PlanTier;
  initialVersions: DraftVersion[];
  /** Write the first draft automatically (once the founder lookup is done). */
  autoGenerate?: boolean;
}) {
  const router = useRouter();
  const [versions, setVersions] = useState<DraftVersion[]>(initialVersions);
  const [selectedId, setSelectedId] = useState<string>(
    initialVersions[0]?.id ?? ""
  );

  const activeDraft =
    versions.find((v) => v.id === selectedId) ?? versions[0] ?? null;

  const [isEditing, setIsEditing] = useState(false);
  const [editSubject, setEditSubject] = useState(activeDraft?.subject ?? "");
  const [editBody, setEditBody] = useState(activeDraft?.body ?? "");

  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState<
    "generate" | "refine" | "save" | "skip" | "send" | null
  >(null);
  const [copied, setCopied] = useState(false);
  const [gmailNotice, setGmailNotice] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [followupsEnabled, setFollowupsEnabled] = useState(true);
  // null = not edited yet, so it follows the founder email (often found a moment later).
  const [recipientEdit, setSendRecipient] = useState<string | null>(null);
  const sendRecipient = recipientEdit ?? founderEmail ?? "";
  const autoStarted = useRef(false);
  const [upgradePrompt, setUpgradePrompt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function selectVersion(id: string) {
    setSelectedId(id);
    const found = versions.find((v) => v.id === id);
    if (found) {
      setEditSubject(found.subject);
      setEditBody(found.body);
      setIsEditing(false);
    }
  }

  async function handleGenerate() {
    setBusy("generate");
    setError(null);
    setUpgradePrompt(null);

    try {
      const res = await fetch("/api/drafts/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ matchId, founderId: founderId ?? null }),
      });
      const data = await res.json();

      if (res.status === 403 && data.upgradeRequired) {
        setUpgradePrompt(data.error);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Could not generate draft.");
        return;
      }

      const nextVersions = (data.versions ?? [data.draft]) as DraftVersion[];
      setVersions(nextVersions);
      if (data.draft) {
        setSelectedId(data.draft.id);
        setEditSubject(data.draft.subject);
        setEditBody(data.draft.body);
      }
    } catch {
      setError("Network error while generating draft.");
    } finally {
      setBusy(null);
    }
  }

  // One click from Matches: write the first draft as soon as we're ready.
  useEffect(() => {
    if (!autoGenerate || autoStarted.current || versions.length > 0) return;
    autoStarted.current = true;
    void handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when ready
  }, [autoGenerate, versions.length]);

  async function runRefine(customInstruction: string) {
    if (!activeDraft || !customInstruction.trim()) return;
    setBusy("refine");
    setError(null);

    try {
      const res = await fetch("/api/drafts/refine", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          matchId,
          founderId: founderId ?? null,
          subject: activeDraft.subject,
          body: activeDraft.body,
          instruction: customInstruction.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not refine draft.");
        return;
      }

      const nextVersions = (data.versions ?? []) as DraftVersion[];
      setVersions(nextVersions);
      if (data.draft) {
        setSelectedId(data.draft.id);
        setEditSubject(data.draft.subject);
        setEditBody(data.draft.body);
        setIsEditing(false);
      }
      setInstruction("");
    } catch {
      setError("Network error while refining draft.");
    } finally {
      setBusy(null);
    }
  }

  function handleRefineSubmit(e: FormEvent) {
    e.preventDefault();
    void runRefine(instruction);
  }

  async function handleSaveInline(e: FormEvent) {
    e.preventDefault();
    if (!activeDraft) return;
    setBusy("save");
    setError(null);

    try {
      const res = await fetch(`/api/drafts/${activeDraft.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject: editSubject, body: editBody }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save edits.");
        return;
      }

      const updated = data.draft as DraftVersion;
      setVersions((prev) =>
        prev.map((v) => (v.id === updated.id ? updated : v))
      );
      setIsEditing(false);
    } catch {
      setError("Network error while saving edit.");
    } finally {
      setBusy(null);
    }
  }

  async function handleSkip() {
    if (!activeDraft) return;
    setBusy("skip");
    setError(null);

    try {
      const res = await fetch(`/api/drafts/${activeDraft.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "skipped" }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not skip draft.");
        return;
      }
      router.push("/app/matches");
      router.refresh();
    } catch {
      setError("Network error while skipping.");
    } finally {
      setBusy(null);
    }
  }

  async function handleCopy() {
    if (!activeDraft) return;
    const text = `Subject: ${activeDraft.subject}\n\n${activeDraft.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  }

  async function handleConfirmSend() {
    if (!activeDraft) return;
    if (!sendRecipient.trim()) {
      setError("Enter a valid recipient email address.");
      return;
    }

    setBusy("send");
    setError(null);

    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          draftId: activeDraft.id,
          toEmail: sendRecipient.trim(),
          followupsEnabled,
          approved: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send email.");
        return;
      }

      setConfirmOpen(false);
      router.push("/app/sent");
      router.refresh();
    } catch {
      setError("Network error while sending email.");
    } finally {
      setBusy(null);
    }
  }

  const mailtoHref = activeDraft
    ? `mailto:${encodeURIComponent(founderEmail || "")}?subject=${encodeURIComponent(
        activeDraft.subject
      )}&body=${encodeURIComponent(activeDraft.body)}`
    : "#";

  if (!activeDraft) {
    return (
      <div className="space-y-4">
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

        <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <h3 className="font-heading text-2xl text-[var(--text)]">
            Draft your cold email
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            90–140 words, grounded in your wins and their recent news, with the
            required opt-out line.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={busy === "generate"}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 text-base font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
          >
            {busy === "generate" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Writing your draft…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Generate cold email
              </>
            )}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16 md:pb-0">
      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3.5 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {/* Chat-style Draft Card */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            AI Draft
          </span>

          <div className="flex items-center gap-2">
            <label htmlFor="draft-version" className="sr-only">
              Draft version
            </label>
            <select
              id="draft-version"
              value={activeDraft.id}
              onChange={(e) => selectVersion(e.target.value)}
              className="min-h-[36px] rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-medium text-[var(--text)]"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  Version {v.version}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setEditSubject(activeDraft.subject);
                setEditBody(activeDraft.body);
                setIsEditing((prev) => !prev);
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--primary)]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              {isEditing ? "Cancel" : "Edit"}
            </button>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveInline} className="space-y-3">
            <div>
              <label htmlFor="edit-subject" className="block text-xs font-medium text-[var(--muted)]">
                Subject
              </label>
              <input
                id="edit-subject"
                type="text"
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]"
              />
            </div>

            <div>
              <label htmlFor="edit-body" className="block text-xs font-medium text-[var(--muted)]">
                Body
              </label>
              <textarea
                id="edit-body"
                rows={8}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                className="mt-1 w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-3 text-base leading-relaxed text-[var(--text)]"
              />
            </div>

            <button
              type="submit"
              disabled={busy === "save"}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)]"
            >
              {busy === "save" ? "Saving..." : "Save edit"}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Subject</p>
              <p className="mt-0.5 text-base font-medium text-[var(--text)]">
                {activeDraft.subject}
              </p>
            </div>
            <div className="rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text)]">
                {activeDraft.body}
              </p>
            </div>
          </div>
        )}

        {/* Quick-edit chat box */}
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">
            Ask Freshround to tweak it (creates a new version)
          </p>

          <div className="mb-3 flex flex-wrap gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={busy === "refine"}
                onClick={() => void runRefine(chip)}
                className="min-h-[36px] rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--primary)] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleRefineSubmit} className="flex gap-2">
            <label htmlFor="quick-edit-input" className="sr-only">
              Edit instruction
            </label>
            <input
              id="quick-edit-input"
              type="text"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder='e.g. "shorter" or "mention my fintech work"'
              className="min-h-[44px] flex-1 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)] placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              disabled={busy === "refine" || !instruction.trim()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)] disabled:opacity-50"
            >
              {busy === "refine" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Apply"
              )}
            </button>
          </form>
        </div>

        {/* Action bar — fixed above bottom tab bar on mobile, static on desktop */}
        <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-2 border-t border-[var(--border)] bg-[var(--paper)]/95 px-4 py-2.5 backdrop-blur-md md:static md:mt-5 md:border-0 md:border-t md:border-[var(--border)] md:bg-transparent md:px-0 md:py-0 md:pt-4 md:backdrop-blur-none">
          {plan === "free" ? (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--sprout)] px-4 text-sm font-medium text-[var(--primary-foreground)] font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy email
                  </>
                )}
              </button>

              <a
                href={mailtoHref}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:border-[var(--sprout)]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                Mail app
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!gmailConnectedEmail) {
                  setGmailNotice(true);
                } else {
                  setSendRecipient(founderEmail ?? "");
                  setConfirmOpen(true);
                }
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--sprout)] px-4 font-mono text-xs font-medium uppercase tracking-wider text-[var(--primary-foreground)] font-semibold"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              SEND
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setEditSubject(activeDraft.subject);
              setEditBody(activeDraft.body);
              setIsEditing((prev) => !prev);
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--sprout)] md:hidden"
          >
            EDIT
          </button>

          <button
            type="button"
            onClick={handleSkip}
            disabled={busy === "skip"}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            SKIP
          </button>
        </div>

        {gmailNotice && (
          <div
            role="status"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[var(--primary)]/30 bg-[var(--primary)]/10 p-3 text-sm text-[var(--text)]"
          >
            <span>Connect Gmail in Profile to send directly from your inbox.</span>
            <Link
              href="/app/profile"
              className="inline-flex min-h-[36px] items-center rounded-[20px] bg-[var(--primary)] px-3 text-xs font-medium text-[var(--primary-foreground)]"
            >
              Connect Gmail
            </Link>
          </div>
        )}

        {confirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-send-title"
            className="mt-4 space-y-4 rounded-[20px] border border-[var(--primary)] bg-[var(--bg)] p-4 shadow-[var(--shadow-card)]"
          >
            <div>
              <h4 id="confirm-send-title" className="font-heading text-xl text-[var(--text)]">
                Confirm &amp; send from {gmailConnectedEmail}
              </h4>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Max 15 new emails/day to protect your Gmail deliverability.
              </p>
            </div>

            <div>
              <label htmlFor="confirm-to" className="block text-xs font-medium text-[var(--muted)]">
                Recipient email
              </label>
              <input
                id="confirm-to"
                type="email"
                value={sendRecipient}
                onChange={(e) => setSendRecipient(e.target.value)}
                placeholder="founder@startup.com"
                className="mt-1 min-h-[44px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3 text-base text-[var(--text)]"
              />
            </div>

            <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <p className="font-medium text-[var(--text)]">
                Subject: {activeDraft.subject}
              </p>
              <p className="mt-2 whitespace-pre-line text-[var(--muted)]">
                {activeDraft.body}
              </p>
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={followupsEnabled}
                onChange={(e) => setFollowupsEnabled(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <span>
                Send up to 2 short follow-ups (day 4 &amp; day 9, weekdays 9am–6pm)
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={busy === "send"}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] disabled:opacity-60"
              >
                {busy === "send" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Approve &amp; Send
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[20px] border border-[var(--border)] px-4 text-sm font-medium text-[var(--muted)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
