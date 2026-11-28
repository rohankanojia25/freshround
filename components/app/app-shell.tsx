"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { FileEdit, Inbox, Send, Sprout, User } from "lucide-react";

const TABS = [
  { href: "/app/matches", label: "Matches", icon: Inbox },
  { href: "/app/drafts", label: "Drafts", icon: FileEdit },
  { href: "/app/sent", label: "Sent", icon: Send },
  { href: "/app/profile", label: "Profile", icon: User },
];

export function AppShell({
  userEmail,
  children,
}: {
  userEmail?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  function isActive(href: string) {
    if (href === "/app/matches") {
      return pathname === "/app" || pathname.startsWith("/app/matches");
    }
    return pathname.startsWith(href);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--paper)] md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] md:flex md:flex-col md:justify-between">
        <div className="p-4">
          <Link
            href="/app/matches"
            className="mb-6 flex min-h-[44px] items-center gap-2 px-2 text-[var(--ink)]"
          >
            <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
            <span className="font-heading text-2xl tracking-tight">freshround</span>
          </Link>

          <nav aria-label="App navigation" className="space-y-1">
            {TABS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-[14px] px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--sprout)]/12 text-[var(--sprout)]"
                      : "text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[var(--border)] p-4 text-xs text-[var(--muted)]">
          <p className="truncate font-medium text-[var(--ink)]">
            {userEmail ?? "Signed in"}
          </p>
          <p className="mt-0.5 font-mono text-[11px]">Morning Edition</p>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--paper)]/90 px-4 backdrop-blur-md md:hidden">
        <Link href="/app/matches" className="inline-flex min-h-[44px] items-center gap-2">
          <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
          <span className="font-heading text-xl tracking-tight">freshround</span>
        </Link>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--muted)]">
          Inbox
        </span>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-8">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (64px + safe-area, paper/90 + blur) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--paper)]/90 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid h-16 grid-cols-4">
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  active ? "text-[var(--sprout)]" : "text-[var(--muted)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="app-tab-indicator"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 450, damping: 32 }
                    }
                    className="absolute top-0 h-[2.5px] w-10 rounded-full bg-[var(--sprout)]"
                  />
                )}
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
