"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sprout } from "lucide-react";

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200 ${
        scrolled
          ? "border-b border-[var(--border)] bg-[var(--paper)]/80 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 transition-[height] duration-200 sm:px-6 ${
          scrolled ? "h-[60px]" : "h-[72px]"
        }`}
      >
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink)]"
        >
          <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
          <span className="font-heading text-2xl tracking-tight">freshround</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
          <a
            href="#how-it-works"
            className="link-underline inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            How it works
          </a>
          <a
            href="#pricing"
            className="link-underline inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Pricing
          </a>
          <a
            href="#faq"
            className="link-underline inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--ink)] px-5 py-2 text-sm font-medium text-[var(--paper)] transition-transform active:scale-[0.97]"
          >
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
