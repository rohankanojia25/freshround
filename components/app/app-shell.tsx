"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CreditCard,
  FileEdit,
  Inbox,
  LogOut,
  Send,
  ShieldCheck,
  Sprout,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const TABS = [
  { href: "/app/matches", label: "Matches", icon: Inbox },
  { href: "/app/drafts", label: "Drafts", icon: FileEdit },
  { href: "/app/sent", label: "Sent", icon: Send },
  { href: "/app/profile", label: "Profile", icon: User },
];

// Extra desktop-only links (the phone tab bar keeps the 4 main tabs).
const DESKTOP_EXTRA = [
  { href: "/app/billing", label: "Billing & usage", icon: CreditCard },
];

export function AppShell({
  userEmail,
  isAdmin = false,
  children,
}: {
  userEmail?: string | null;
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await createClient().auth.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isActive(href: string) {
    if (href === "/app/matches") {
      return pathname === "/app" || pathname.startsWith("/app/matches");
    }
    return pathname.startsWith(href);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--paper)] md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/60 backdrop-blur-xl md:sticky md:top-0 md:flex md:h-[100dvh] md:flex-col md:justify-between md:self-start md:overflow-y-auto">
        <div className="p-4">
          <Link
            href="/app/matches"
            className="mb-6 flex min-h-[44px] items-center gap-2 px-2 text-[var(--ink)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--sprout)]/15 ring-1 ring-[var(--sprout)]/40">
              <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg tracking-tight">freshround</span>
          </Link>

          <nav aria-label="App navigation" className="space-y-1">
            {[...TABS, ...DESKTOP_EXTRA].map(({ href, label, icon: Icon }) => {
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
          <div className="mb-3 space-y-1">
            {isAdmin && (
              <Link
                href="/admin"
                className="flex min-h-[40px] items-center gap-3 rounded-[14px] px-3 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--paper)] hover:text-[var(--ink)]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex min-h-[40px] w-full items-center gap-3 rounded-[14px] px-3 text-left text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--paper)] hover:text-[var(--ink)] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
          <p className="truncate px-3 font-medium text-[var(--ink)]">
            {userEmail ?? "Signed in"}
          </p>
          <p className="mt-0.5 px-3 font-mono text-[11px]">Morning Edition</p>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--paper)]/90 px-4 backdrop-blur-md md:hidden">
        <Link href="/app/matches" className="inline-flex min-h-[44px] items-center gap-2">
          <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
          <span className="font-heading text-xl tracking-tight">freshround</span>
        </Link>
        <Link
          href="/app/billing"
          className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] font-medium text-[var(--muted)]"
        >
          Plan &amp; usage
        </Link>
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
