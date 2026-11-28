import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EmptyLineIllustration } from "@/components/app/empty-illustration";
import { createClient } from "@/lib/supabase/server";
import {
  getCachedFounder,
  getLookupUsageStatus,
} from "@/lib/services/founderLookup";
import { getPlanConfig } from "@/lib/config/plans";
import type { DraftVersion } from "@/components/drafts/draft-editor";
import { DraftWorkspace } from "@/components/drafts/draft-workspace";

async function DraftsContent({
  searchParams,
}: {
  searchParams: Promise<{ matchId?: string }>;
}) {
  const { matchId } = await searchParams;
  const supabase = await createClient();

  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  if (!matchId) {
    const { data: recentDrafts } = await supabase
      .from("drafts")
      .select(
        "id, match_id, subject, version, status, created_at, matches(status, companies(name, domain)), founders(name, title)"
      )
      .eq("user_id", user.id)
      .neq("status", "skipped")
      .order("created_at", { ascending: false })
      .limit(20);

    // Keep latest version per match_id
    const seenMatches = new Set<string>();
    const uniqueDrafts = (recentDrafts ?? []).filter((d) => {
      if (seenMatches.has(d.match_id)) return false;
      seenMatches.add(d.match_id);
      return true;
    });

    if (uniqueDrafts.length === 0) {
      return (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
          <EmptyLineIllustration />
          <h2 className="mt-4 font-heading text-2xl text-[var(--ink)]">
            No drafts yet. Pick a fresh round to write your note.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            Tap &ldquo;Draft email&rdquo; on any match to look up the founder and
            prepare a tailored cold email.
          </p>
          <Link
            href="/app/matches"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border)] bg-[var(--paper)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--sprout)]"
          >
            Go to Matches
          </Link>
        </div>
      );
    }

    type CompanyLite = { name?: string; domain?: string };
    type MatchLite = { status?: string; companies?: CompanyLite | CompanyLite[] };
    const one = <T,>(v: T | T[] | null | undefined): T | undefined =>
      Array.isArray(v) ? v[0] : (v ?? undefined);

    return (
      <ul className="space-y-3">
        {uniqueDrafts.map((d) => {
          const matchObj = one(d.matches as MatchLite | MatchLite[] | null);
          const compObj = one(matchObj?.companies);
          const founder = one(d.founders as { name?: string; title?: string } | Array<{ name?: string; title?: string }> | null);
          const sent = matchObj?.status === "sent" || d.status === "sent";

          return (
            <li key={d.id}>
              <Link
                href={`/app/drafts?matchId=${d.match_id}`}
                className="flex min-h-[72px] items-center justify-between gap-4 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--sprout)]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-[var(--ink)]">
                      {compObj?.name || "Startup"}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.75rem] font-medium ${
                        sent
                          ? "bg-[var(--leaf)] text-[var(--sprout)]"
                          : "bg-[var(--surface-2)] text-[var(--muted)]"
                      }`}
                    >
                      {sent ? "Sent" : "Ready to review"}
                    </span>
                  </div>
                  <p className="truncate text-[0.9rem] text-[var(--muted)]">
                    {founder?.name ? `To ${founder.name}` : "Founder not found yet"}: {d.subject}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  const [{ data: matchRow }, { data: profileRow }, { data: draftRows }] =
    await Promise.all([
      supabase
        .from("matches")
        .select("id, company_id, companies(id, name, domain)")
        .eq("id", matchId)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle(),
      supabase
        .from("drafts")
        .select("id, version, subject, body, status, created_at")
        .eq("user_id", user.id)
        .eq("match_id", matchId)
        .order("version", { ascending: false }),
    ]);

  const compRel = matchRow?.companies as
    | { id: string; name: string; domain: string }
    | Array<{ id: string; name: string; domain: string }>
    | null;
  const company = Array.isArray(compRel) ? compRel[0] : compRel;

  if (!matchRow || !company) {
    return (
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p className="text-sm text-[var(--muted)]">Match not found.</p>
        <Link
          href="/app/matches"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium"
        >
          Back to Matches
        </Link>
      </div>
    );
  }

  const [cachedFounder, usage, gmailConnRes] = await Promise.all([
    getCachedFounder(company.id),
    getLookupUsageStatus(user.id, profileRow?.plan),
    supabase
      .from("gmail_connections")
      .select("email")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const plan = getPlanConfig(profileRow?.plan).id;

  return (
    <div className="space-y-4">
      <Link
        href="/app/drafts"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-[0.9rem] text-[var(--muted)] hover:text-[var(--ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All drafts
      </Link>
      <DraftWorkspace
        key={matchRow.id}
        matchId={matchRow.id}
        companyName={company.name}
        companyDomain={company.domain}
        initialFounder={cachedFounder}
        initialUsage={usage}
        gmailConnectedEmail={gmailConnRes.data?.email ?? null}
        plan={plan}
        initialVersions={(draftRows ?? []) as DraftVersion[]}
      />
    </div>
  );
}

export default function DraftsPage({
  searchParams,
}: {
  searchParams: Promise<{ matchId?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text)]">Drafts</h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Review founder contact and approve every note before anything is sent.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <DraftsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
