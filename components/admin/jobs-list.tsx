"use client";

import { useState } from "react";
import { JOB_SCHEDULE, type JobName, type JobRunRow } from "@/lib/adminTypes";
import { duration, summarize, timeAgo } from "@/lib/adminFormat";

export function JobsList({ runs, now }: { runs: JobRunRow[]; now: number }) {
  const [filter, setFilter] = useState<"all" | JobName | "errors">("all");
  const options: { key: typeof filter; label: string }[] = [
    { key: "all", label: "All" },
    ...(Object.keys(JOB_SCHEDULE) as JobName[]).map((k) => ({ key: k, label: JOB_SCHEDULE[k].label })),
    { key: "errors", label: "With errors" },
  ];
  const shown = runs.filter((r) =>
    filter === "all"
      ? true
      : filter === "errors"
        ? Array.isArray(r.errors) && r.errors.length > 0
        : r.job === filter
  );

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Filter jobs" className="no-scrollbar flex gap-1 overflow-x-auto">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-pressed={filter === o.key}
            onClick={() => setFilter(o.key)}
            className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-[0.88rem] font-medium ${
              filter === o.key
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "border border-[var(--border-strong)] text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted)]">
          No runs for this filter yet.
        </p>
      ) : (
        <ol className="divide-y divide-[var(--border)] overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {shown.map((run) => {
            const errors = Array.isArray(run.errors) ? run.errors : [];
            const label = JOB_SCHEDULE[run.job as JobName]?.label ?? run.job;
            return (
              <li key={run.id} className="px-4 py-3.5 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold">
                    {label}
                    {errors.length > 0 && (
                      <span className="ml-2 rounded-full bg-[#fdecd9] px-2 py-0.5 text-[0.75rem] font-medium text-[#8a4b0f]">
                        {errors.length} {errors.length === 1 ? "error" : "errors"}
                      </span>
                    )}
                  </p>
                  <p className="text-[0.85rem] text-[var(--muted)]">
                    {timeAgo(run.started_at, now)}, took {duration(run)}
                  </p>
                </div>
                <p className="mt-1 text-[0.92rem] text-[var(--ink)]/85">{summarize(run)}</p>
                {errors.length > 0 && (
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-[0.85rem] font-medium text-[#8a4b0f]">
                      Show error details
                    </summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.82rem] leading-snug">
                      {errors.slice(0, 10).map((err, i) => (
                        <li key={i} className="break-words">
                          {String(err).slice(0, 300)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
