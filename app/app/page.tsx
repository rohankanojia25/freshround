import Link from "next/link";
import { Inbox, Sparkles } from "lucide-react";

export default function MatchesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text)]">Daily Matches</h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Startups that just raised, launched, or started hiring.
        </p>
      </div>

      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--primary)]/12 text-[var(--primary)]">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-2xl text-[var(--text)]">
          No matches yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
          Share your resume or background in Profile so Freshround can match you with
          newly funded startups every morning.
        </p>
        <Link
          href="/app/onboarding"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Set up your profile
        </Link>
      </div>
    </div>
  );
}
