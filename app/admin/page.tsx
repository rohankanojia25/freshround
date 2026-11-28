import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert, Sprout } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth/admin";
import { getAdminMetrics } from "@/lib/services/adminMetrics";
import { RunIngestButton } from "@/components/admin/run-ingest-button";

export const metadata = {
  title: "Admin Pipeline & Metrics",
};

async function AdminContent() {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login?setup=missing-env");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdminEmail(user.email)) {
    return (
      <div className="mx-auto max-w-lg rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)]">
        <ShieldAlert className="mx-auto h-8 w-8 text-[var(--accent)]" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-3xl text-[var(--text)]">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {user.email} is not listed in <code>ADMIN_EMAILS</code>.
        </p>
        <Link
          href="/app"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to app
        </Link>
      </div>
    );
  }

  if (!isAdminSupabaseConfigured()) {
    return (
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--text)]">
        Set <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> to view
        pipeline tables, metrics, and run ingest.
      </div>
    );
  }

  const { companies, jobRuns, metrics } = await getAdminMetrics();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Sprout className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <span>Freshround Admin</span>
          </div>
          <h1 className="mt-1 font-heading text-3xl text-[var(--text)] sm:text-4xl">
            Metrics &amp; Startup Pipeline
          </h1>
        </div>

        <RunIngestButton />
      </div>

      {/* Metrics Grid */}
      <section aria-labelledby="metrics-heading" className="space-y-3">
        <h2 id="metrics-heading" className="font-heading text-2xl text-[var(--text)]">
          Product Metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
            >
              <p className="text-xs font-medium text-[var(--muted)]">{m.label}</p>
              <p className="mt-1.5 text-lg font-semibold text-[var(--text)]">
                {m.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Job runs */}
      <section className="space-y-3">
        <h2 className="font-heading text-2xl text-[var(--text)]">Recent Job Runs</h2>
        <div className="overflow-x-auto rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Started (UTC)</th>
                <th className="px-4 py-3">Counts</th>
                <th className="px-4 py-3">Errors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {(jobRuns ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-[var(--muted)]">
                    No job runs recorded yet.
                  </td>
                </tr>
              ) : (
                (jobRuns ?? []).map((run) => (
                  <tr key={run.id}>
                    <td className="px-4 py-3 font-medium text-[var(--text)]">
                      {run.job}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">
                      {new Date(run.started_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text)]">
                      {JSON.stringify(run.counts ?? {})}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--muted)]">
                      {Array.isArray(run.errors) && run.errors.length > 0 ? (
                        <details>
                          <summary className="cursor-pointer text-[var(--accent)]">
                            {run.errors.length} — show
                          </summary>
                          <ul className="mt-2 max-w-[420px] list-disc space-y-1 pl-4 font-mono text-[11px] leading-snug text-[var(--text)]">
                            {(run.errors as unknown[]).slice(0, 10).map((err, i) => (
                              <li key={i} className="break-words">
                                {String(err).slice(0, 300)}
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : (
                        0
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Companies */}
      <section className="space-y-3">
        <h2 className="font-heading text-2xl text-[var(--text)]">
          Companies ({companies?.length ?? 0})
        </h2>
        <div className="overflow-x-auto rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Raised</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {(companies ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[var(--muted)]">
                    No companies ingested yet. Run ingest to populate.
                  </td>
                </tr>
              ) : (
                (companies ?? []).map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium text-[var(--text)]">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-[var(--primary)]">{c.domain}</td>
                    <td className="px-4 py-3 capitalize text-[var(--text)]">
                      {c.stage}
                    </td>
                    <td className="px-4 py-3 text-[var(--text)]">
                      {c.amount_raised || "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">
                      {c.location || (c.remote_friendly ? "Remote" : "—")}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">
                      {new Date(c.last_seen_at).toISOString().slice(0, 10)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-6xl px-4 py-8 sm:px-6">
      <Suspense
        fallback={
          <div className="h-64 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <AdminContent />
      </Suspense>
    </main>
  );
}
