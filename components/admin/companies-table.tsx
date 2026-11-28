"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { AdminCompanyRow } from "@/lib/adminTypes";

const STAGES = [
  { key: "all", label: "All" },
  { key: "pre-seed", label: "Pre-seed" },
  { key: "seed", label: "Seed" },
  { key: "series-a", label: "Series A" },
  { key: "series-b", label: "Series B" },
  { key: "later", label: "Later" },
  { key: "unknown", label: "Unknown" },
];

function stageLabel(stage: string): string {
  return STAGES.find((s) => s.key === stage)?.label ?? "Unknown";
}

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function CompaniesTable({
  companies,
  total,
}: {
  companies: AdminCompanyRow[];
  total: number;
}) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("all");

  const stageCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of companies) m.set(c.stage || "unknown", (m.get(c.stage || "unknown") ?? 0) + 1);
    return m;
  }, [companies]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (stage !== "all" && (c.stage || "unknown") !== stage) return false;
      if (!q) return true;
      return [c.name, c.domain, c.location, ...(c.industries ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [companies, query, stage]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by stage" className="no-scrollbar flex gap-1 overflow-x-auto">
          {STAGES.filter((s) => s.key === "all" || stageCounts.has(s.key)).map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={stage === s.key}
              onClick={() => setStage(s.key)}
              className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-[0.88rem] font-medium ${
                stage === s.key
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "border border-[var(--border-strong)] text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {s.label}{" "}
              <span className="opacity-70">
                {s.key === "all" ? companies.length : stageCounts.get(s.key)}
              </span>
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search startups</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, location, industry"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pr-3 pl-9 text-[0.95rem]"
          />
        </label>
      </div>

      <p className="text-[0.88rem] text-[var(--muted)]">
        {total > companies.length
          ? `Showing the ${companies.length} newest of ${total}.`
          : `${filtered.length} of ${total} startups.`}
      </p>

      {filtered.length === 0 ? (
        <p className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted)]">
          {companies.length === 0
            ? "No startups yet. Click Run ingest now to collect some."
            : "No startups match these filters."}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] md:hidden">
            {filtered.map((c) => (
              <li key={c.id} className="px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold">{c.name}</p>
                  <span className="shrink-0 text-[0.82rem] text-[var(--muted)]">{stageLabel(c.stage)}</span>
                </div>
                <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" className="text-[0.9rem] text-[var(--sprout)] hover:underline">
                  {c.domain}
                </a>
                <p className="mt-0.5 text-[0.86rem] text-[var(--muted)]">
                  {[c.amount_raised, c.location || (c.remote_friendly ? "Remote" : ""), `${c.matchCount} matched`, `added ${day(c.created_at)}`]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] md:block">
            <table className="w-full text-left text-[0.92rem]">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-2)] text-[0.82rem] text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Startup</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Stage</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Raised</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Location</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Matched to users</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" className="text-[0.85rem] text-[var(--sprout)] hover:underline">
                        {c.domain}
                      </a>
                      {(c.industries ?? []).length > 0 && (
                        <p className="mt-0.5 text-[0.8rem] text-[var(--muted)]">
                          {(c.industries ?? []).slice(0, 3).join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">{stageLabel(c.stage)}</td>
                    <td className="px-4 py-3">{c.amount_raised || <span className="text-[var(--muted)]">Not stated</span>}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{c.location || (c.remote_friendly ? "Remote" : "Not stated")}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.matchCount}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">{day(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
