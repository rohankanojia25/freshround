"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Building2, LayoutDashboard, ListChecks, Sprout, Users } from "lucide-react";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/startups", label: "Startups", icon: Building2 },
  { href: "/admin/jobs", label: "Jobs", icon: ListChecks },
];

export function AdminShell({
  email,
  children,
}: {
  email?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] md:sticky md:top-0 md:flex md:h-[100dvh] md:flex-col md:justify-between">
        <div className="p-4">
          <div className="flex items-center gap-2 px-2 pt-1 pb-5">
            <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
            <span className="font-heading text-[1.25rem] tracking-[-0.03em]">freshround</span>
            <span className="ml-auto rounded-md bg-[var(--ink)] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[var(--paper)]">
              Admin
            </span>
          </div>
          <nav aria-label="Admin" className="space-y-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors ${
                    active
                      ? "bg-[var(--leaf)] text-[var(--sprout)]"
                      : "text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="border-t border-[var(--border)] p-4">
          <Link
            href="/app/matches"
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-[0.9rem] text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to app
          </Link>
          <p className="mt-2 truncate px-3 text-[0.82rem] text-[var(--muted)]">{email}</p>
        </div>
      </aside>

      {/* Phone/tablet top bar with tabs */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--paper)]/95 backdrop-blur md:hidden">
        <div className="flex h-12 items-center justify-between px-4">
          <span className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            <span className="font-heading text-[1.1rem] tracking-[-0.03em]">Admin</span>
          </span>
          <Link href="/app/matches" className="text-[0.88rem] text-[var(--muted)]">
            Back to app
          </Link>
        </div>
        <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {NAV.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 text-[0.9rem] font-medium ${
                  active ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--muted)]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-10">{children}</div>
      </main>
    </div>
  );
}
