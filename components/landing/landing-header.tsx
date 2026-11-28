"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sprout } from "lucide-react";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#why", label: "Why it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
      <div
        className={`mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-3 rounded-full px-3 pl-4 transition-all duration-300 sm:px-4 sm:pl-5 ${
          scrolled ? "glass shadow-[var(--shadow-card)]" : "border border-transparent"
        }`}
      >
        <Link href="/" className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink)]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--sprout)]/15 ring-1 ring-[var(--sprout)]/40">
            <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
          </span>
          <span className="font-heading text-lg tracking-tight">freshround</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-sm text-[var(--muted)] transition-colors hover:bg-white/5 hover:text-[var(--ink)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href="/login"
            className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Sign in
          </Link>
          <Link href="/login" className="btn-primary !min-h-[40px] !px-4 text-sm">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
