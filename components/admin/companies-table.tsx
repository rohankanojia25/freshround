"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { AdminCompanyRow } from "@/lib/services/adminMetrics";

function stageLabel(stage: string): string {
  if (!stage || stage === "unknown") return "Unknown";
  return stage.replace("-", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CompaniesTable({
  companies,
  total,
}: {
  companies: AdminCompanyRow[];
  total: number;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.name, c.domain, c.stage, c.location, ...(c.industries ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [companies, query]);

  return (
    <section aria-labelledby="companies-heading" className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="companies-heading"
            className="font-heading text-[1.6rem] tracking-[-0.03em] text-[var(--ink)]"
          >
            Companies
          </h2>
          <p className="text-[0.9rem] text-[var(--muted)]">
            {total > companies.length
              ? `Showing the ${companies.length} most recent of ${total}.`
              : `${total} total.`}
          </p>
        </div>
        <label className="relative block sm:w-72">
          <span className="sr-only">Search companies</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, stage, location"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pr-3 pl-9 text-[0.95rem] text-[var(--ink)] placeholder:text-[var(--muted)]"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted)]">
          {companies.length === 0
            ? "No companies yet. Click Run ingest now to collect startups."
            : "No companies match that search."}
        </p>
      ) : (
        <>
          {/* Phones: stacked list */}
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] md:hidden">
            {filtered.map((c) => (
              <li key={c.id} className="px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-[var(--ink)]">{c.name}</p>
                  <p className="shrink-0 text-[0.85rem] text-[var(--muted)]">
                    {c.last_seen_at.slice(0, 10)}
                  </p>
                </div>
                <a
                  href={`https://${c.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[0.9rem] text-[var(--sprout)] hover:underline"
                >
                  {c.domain}
                </a>
                <p className="mt-0.5 text-[0.88rem] text-[var(--muted)]">
                  {[stageLabel(c.stage), c.amount_raised, c.location || (c.remote_friendly ? "Remote" : "")]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </li>
            ))}
          </ul>

          {/* Tablet and up: table */}
          <div className="hidden overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] md:block">
            <table className="w-full text-left text-[0.92rem]">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-2)] text-[0.82rem] text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Company</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Stage</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Raised</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Location</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--ink)]">{c.name}</p>
                      <a
                        href={`https://${c.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[0.85rem] text-[var(--sprout)] hover:underline"
                      >
                        {c.domain}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-[var(--ink)]">{stageLabel(c.stage)}</td>
                    <td className="px-4 py-3 text-[var(--ink)]">{c.amount_raised || "Not stated"}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">
                      {c.location || (c.remote_friendly ? "Remote" : "Not stated")}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">
                      {c.last_seen_at.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
