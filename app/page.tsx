import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  ShieldCheck,
  Sprout,
  Trash2,
} from "lucide-react";
import { HeroHeadline } from "@/components/landing/hero-headline";
import { HeroBadgeCount } from "@/components/landing/hero-badge-count";
import { HeroPhoneMockup } from "@/components/landing/hero-phone-mockup";
import { LandingHeader } from "@/components/landing/landing-header";
import { ScrollProgress } from "@/components/landing/scroll-progress";
import { FreshThisWeekMarquee } from "@/components/landing/fresh-this-week-marquee";
import { WhyItWorksSection } from "@/components/landing/why-it-works-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { EmailDifferenceSection } from "@/components/landing/email-difference-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/reveal";
import {
  getFreshRoundsLast24hCount,
  getFreshThisWeekCompanies,
} from "@/lib/services/heroStats";

export default async function LandingPage() {
  const [freshRoundsCount, freshThisWeek] = await Promise.all([
    getFreshRoundsLast24hCount(),
    getFreshThisWeekCompanies(),
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--paper)] text-[var(--ink)]">
      <ScrollProgress />
      <LandingHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="hero-sky paper-grain">
          <Image
            src="/images/hero-sunrise.webp"
            alt=""
            fill
            priority
            placeholder="blur"
            blurDataURL="data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADQAQCdASoQAAkAA4BaJQBOgCHZhA1mYAD+7iArr1JK6fa4WeqT5FnZFU15DaEFyLKKN24AAAA="
            sizes="100vw"
            className="pointer-events-none object-cover opacity-35"
            style={{
              maskImage:
                "linear-gradient(to bottom, black 50%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 50%, transparent 100%)",
            }}
          />
          <div className="hero-sun-glow" aria-hidden="true" />
          <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-12 px-4 pt-28 pb-16 sm:px-6 md:pt-36 md:pb-28 lg:grid-cols-12">
            <div className="lg:col-span-6">
              {freshRoundsCount > 0 && (
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-xs text-[var(--ink)] shadow-[var(--shadow-card)]">
                  <span
                    className="inline-block h-2 w-2 rounded-full bg-[var(--sprout)]"
                    aria-hidden="true"
                  />
                  <span>
                    <HeroBadgeCount target={freshRoundsCount} /> fresh{" "}
                    {freshRoundsCount === 1 ? "round" : "rounds"} tracked today
                  </span>
                </div>
              )}

              <HeroHeadline />

              <p className="mt-6 max-w-[52ch] text-[var(--muted)]">
                Every morning Freshround finds startups that just closed a round and fit
                your background, finds the founder&apos;s email, and writes the note. You
                hit send.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/login" className="btn-primary">
                  Start free, no card
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="btn-secondary">
                  See how it works
                </a>
              </div>

              <p className="mt-5 font-mono text-xs text-[var(--muted)]">
                Free to start · Sends from your Gmail · Nothing goes out without your OK
              </p>
            </div>

            <div className="lg:col-span-6">
              <HeroPhoneMockup />
            </div>
          </div>
        </section>

        {/* Fresh this week marquee */}
        <FreshThisWeekMarquee companies={freshThisWeek} />

        {/* Why it works split comparison */}
        <WhyItWorksSection />

        {/* How it works */}
        <HowItWorksSection />

        {/* The email difference */}
        <EmailDifferenceSection />

        {/* Pricing */}
        <div className="border-t border-[var(--border)] bg-[var(--paper)]">
          <PricingSection />
        </div>

        {/* Trust & Privacy */}
        <section
          aria-labelledby="trust-heading"
          className="border-y border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6 md:py-28">
            <Reveal className="max-w-[62ch]">
              <p className="eyebrow">Trust &amp; privacy</p>
              <h2
                id="trust-heading"
                className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
              >
                Your inbox, your{" "}
                <em className="italic text-[var(--sprout)]">rules</em>.
              </h2>
              <p className="mt-4 text-[var(--muted)]">
                Built with strict outreach guardrails from day one.
              </p>
            </Reveal>

            <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-3">
              <StaggerItem className="card-hover rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <ShieldCheck
                  className="h-6 w-6 text-[var(--sprout)]"
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                  Nothing sends without approval
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  You review and approve every single email and follow-up. Every note
                  includes a plain one-line opt-out.
                </p>
              </StaggerItem>

              <StaggerItem className="card-hover rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <Lock className="h-6 w-6 text-[var(--sprout)]" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                  Sends from your own Gmail
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Connect Gmail to send directly from your real address, or copy any draft
                  and send it yourself.
                </p>
              </StaggerItem>

              <StaggerItem className="card-hover rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <Trash2 className="h-6 w-6 text-[var(--sprout)]" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                  Delete all data in one tap
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Hard-delete your profile, uploaded resume, drafts, and connected tokens
                  whenever you want.
                </p>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        {/* FAQ */}
        <FaqSection />

        {/* Final CTA */}
        <FinalCtaSection />
      </main>

      {/* Footer (End Dark Section) */}
      <footer className="paper-grain overflow-hidden bg-[var(--ink)] text-[var(--paper)]">
        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 pt-16 pb-6 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2 text-[var(--paper)]">
                <Sprout
                  className="h-5 w-5 text-[var(--sprout)]"
                  aria-hidden="true"
                />
                <span className="font-heading text-2xl">freshround</span>
              </div>
              <p className="mt-3 max-w-[36ch] text-sm text-[var(--paper)]/70">
                Made for people who&apos;d rather talk to founders.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--paper)]/50">
                  Product
                </p>
                <ul className="mt-3 space-y-1 text-sm text-[var(--paper)]/80">
                  <li>
                    <a
                      href="#how-it-works"
                      className="link-underline inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      How it works
                    </a>
                  </li>
                  <li>
                    <a
                      href="#pricing"
                      className="link-underline inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Pricing
                    </a>
                  </li>
                  <li>
                    <a
                      href="#faq"
                      className="link-underline inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--paper)]/50">
                  Account
                </p>
                <ul className="mt-3 space-y-1 text-sm text-[var(--paper)]/80">
                  <li>
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/app/billing"
                      className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Billing
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/app/profile"
                      className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Profile
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--paper)]/50">
                  Legal
                </p>
                <ul className="mt-3 space-y-1 text-sm text-[var(--paper)]/80">
                  <li>
                    <Link
                      href="/privacy"
                      className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Privacy
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/terms"
                      className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
                    >
                      Terms
                    </Link>
                  </li>
                  <li>
                    <a
                      href="mailto:hello@freshround.app"
                      className="inline-flex min-h-[44px] items-center font-mono text-xs text-[var(--paper)]/60 hover:text-[var(--paper)]"
                    >
                      hello@freshround.app
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none mt-12 select-none text-center font-heading text-[12vw] leading-[0.85] tracking-tight text-[var(--paper)] opacity-[0.06]"
          >
            freshround
          </div>
        </div>
      </footer>
    </div>
  );
}
