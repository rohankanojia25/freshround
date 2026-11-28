"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sprout } from "lucide-react";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "Questions" },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
        scrolled
          ? "border-b border-[var(--border)] bg-[var(--paper)]/92 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink)]">
          <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
          <span className="font-heading text-[1.35rem] tracking-[-0.03em]">freshround</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center text-[0.95rem] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center px-2 text-[0.95rem] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Sign in
          </Link>
          <Link href="/login" className="btn-primary !min-h-[42px] !rounded-xl !px-4 text-[0.95rem]">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
