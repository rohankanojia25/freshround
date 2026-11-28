"use client";

import { useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import type { AdminUserRow } from "@/lib/adminTypes";

type SortKey = "created_at" | "lastActive" | "matches" | "sent";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "created_at", label: "Newest" },
  { key: "lastActive", label: "Recently active" },
  { key: "matches", label: "Most matches" },
  { key: "sent", label: "Most emails" },
];

function day(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Change a user's plan right from the table. */
function PlanSelect({ user }: { user: AdminUserRow }) {
  const [plan, setPlan] = useState(user.plan);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function change(next: string) {
    const previous = plan;
    setPlan(next);
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/plan`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not change plan.");
      }
      setMessage("Saved");
    } catch (err) {
      setPlan(previous);
      setMessage(err instanceof Error ? err.message : "Could not change plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <select
        aria-label={`Plan for ${user.email}`}
        value={plan}
        disabled={saving}
        onChange={(e) => change(e.target.value)}
        className="min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[0.88rem] capitalize"
      >
        <option value="free">Free</option>
        <option value="starter">Starter</option>
        <option value="pro">Pro</option>
      </select>
      {saving && <Loader2 className="h-4 w-4 animate-spin text-[var(--muted)]" aria-label="Saving" />}
      {message && !saving && (
        <span role="status" className="text-[0.8rem] text-[var(--muted)]">
          {message}
        </span>
      )}
    </span>
  );
}

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("created_at");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? users.filter((u) => u.email.toLowerCase().includes(q)) : [...users];
    return list.sort((a, b) => {
      const av = a[sort] ?? "";
      const bv = b[sort] ?? "";
      return av < bv ? 1 : av > bv ? -1 : 0;
    });
  }, [users, query, sort]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block sm:w-72">
          <span className="sr-only">Search users by email</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pr-3 pl-9 text-[0.95rem]"
          />
        </label>
        <div role="group" aria-label="Sort users" className="no-scrollbar flex gap-1 overflow-x-auto">
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={sort === s.key}
              onClick={() => setSort(s.key)}
              className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-[0.88rem] font-medium ${
                sort === s.key
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "border border-[var(--border-strong)] text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted)]">
          No users match that search.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] md:hidden">
            {rows.map((u) => (
              <li key={u.id} className="px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate font-medium">{u.email}</p>
                  <PlanSelect user={u} />
                </div>
                <p className="mt-1 text-[0.88rem] text-[var(--muted)]">
                  Joined {day(u.created_at)}, active {day(u.lastActive)}.{" "}
                  {u.onboarded ? "" : "Not onboarded. "}
                  {plural(u.matches, "match").replace("matchs", "matches")}, {plural(u.drafts, "draft")},{" "}
                  {u.sent} sent{u.replies ? `, ${plural(u.replies, "reply").replace("replys", "replies")}` : ""}.
                </p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] md:block">
            <table className="w-full text-left text-[0.92rem]">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-2)] text-[0.82rem] text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">User</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Plan</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Onboarded</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Matches</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Drafts</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Sent</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Replies</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Joined</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td className="max-w-[260px] truncate px-4 py-3 font-medium">{u.email}</td>
                    <td className="px-4 py-3"><PlanSelect user={u} /></td>
                    <td className="px-4 py-3">
                      {u.onboarded ? (
                        <span className="text-[var(--sprout)]">Yes</span>
                      ) : (
                        <span className="text-[var(--muted)]">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.matches}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.drafts}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.sent}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.replies}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">{day(u.created_at)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">{day(u.lastActive)}</td>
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
