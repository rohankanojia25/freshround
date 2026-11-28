import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, FileEdit } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  getCachedFounder,
  getLookupUsageStatus,
} from "@/lib/services/founderLookup";
import { getPlanConfig } from "@/lib/config/plans";
import { FounderLookupPanel } from "@/components/drafts/founder-lookup-panel";
import {
  DraftEditor,
  type DraftVersion,
} from "@/components/drafts/draft-editor";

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
        "id, match_id, subject, version, status, created_at, matches(companies(name, domain))"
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
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--primary)]/12 text-[var(--primary)]">
            <FileEdit className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-2xl text-[var(--text)]">
            Your draft queue is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            Pick a startup from Matches and tap &ldquo;Draft email&rdquo; to look
            up the founder&apos;s verified email and draft your note.
          </p>
          <Link
            href="/app/matches"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)]"
          >
            Go to Matches
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {uniqueDrafts.map((d) => {
          const matchRel = d.matches as
            | { companies?: { name?: string; domain?: string } | Array<{ name?: string; domain?: string }> }
            | Array<{ companies?: { name?: string; domain?: string } | Array<{ name?: string; domain?: string }> }>
            | null;
          const matchObj = Array.isArray(matchRel) ? matchRel[0] : matchRel;
          const compObj = Array.isArray(matchObj?.companies)
            ? matchObj?.companies[0]
            : matchObj?.companies;

          return (
            <Link
              key={d.id}
              href={`/app/drafts?matchId=${d.match_id}`}
              className="flex min-h-[64px] items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--primary)]"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--text)]">
                  {compObj?.name || "Startup"} · v{d.version}
                </p>
                <p className="truncate text-sm text-[var(--muted)]">
                  {d.subject}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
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
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p className="text-sm text-[var(--muted)]">Match not found.</p>
        <Link
          href="/app/matches"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium"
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
    <div className="space-y-6">
      <FounderLookupPanel
        matchId={matchRow.id}
        companyName={company.name}
        companyDomain={company.domain}
        initialFounder={cachedFounder}
        initialUsage={usage}
      />

      <DraftEditor
        matchId={matchRow.id}
        founderId={cachedFounder?.id ?? null}
        founderEmail={cachedFounder?.email ?? null}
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
          <div className="h-48 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <DraftsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
