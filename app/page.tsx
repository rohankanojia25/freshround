import Link from "next/link";
import { Check, MailCheck, Sprout } from "lucide-react";
import { HeroHeadline } from "@/components/landing/hero-headline";
import { HeroBadgeCount } from "@/components/landing/hero-badge-count";
import { HeroPhoneMockup } from "@/components/landing/hero-phone-mockup";
import { LandingHeader } from "@/components/landing/landing-header";
import { FreshThisWeekMarquee } from "@/components/landing/fresh-this-week-marquee";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";
import {
  getFreshRoundsLast24hCount,
  getFreshThisWeekCompanies,
} from "@/lib/services/heroStats";

const STEPS = [
  {
    title: "Upload your resume",
    body: "Freshround learns your skills and your best work.",
  },
  {
    title: "Get morning matches",
    body: "Startups that just raised, with the reason each one fits you.",
  },
  {
    title: "Write to the founder",
    body: "A verified email and a short draft. Edit it, then send from your Gmail.",
  },
];

const REASONS = [
  {
    title: "Fresh funding means hiring",
    body: "Teams hire in the weeks after a raise, often before a job is posted.",
  },
  {
    title: "Founders read their own inbox",
    body: "A short, specific note reaches a decision-maker, not an applicant queue.",
  },
  {
    title: "You approve every email",
    body: "Nothing is sent until you press Send. Delete your data anytime.",
  },
];

export default async function LandingPage() {
  const [freshRoundsCount, freshThisWeek] = await Promise.all([
    getFreshRoundsLast24hCount(),
    getFreshThisWeekCompanies(),
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--paper)] text-[var(--ink)]">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="aurora" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-[1160px] gap-10 px-5 pt-28 pb-14 sm:px-8 sm:pt-32 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-12 lg:pt-36 lg:pb-24">
            <div>
              <HeroHeadline />

              <div className="soft-in">
                <p className="mt-6 max-w-[32ch] text-[1.15rem] leading-relaxed text-[var(--muted)] sm:text-[1.25rem]">
                  Every morning we find startups that fit you, get the founder&apos;s
                  email, and draft the note. You decide what to send.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/login" className="btn-primary w-full sm:w-auto">
                    Start free
                  </Link>
                  <a href="#how-it-works" className="btn-secondary w-full sm:w-auto">
                    See how it works
                  </a>
                </div>

                <p className="mt-5 text-[0.95rem] text-[var(--muted)]">
                  {freshRoundsCount > 0 ? (
                    <>
                      <span className="font-semibold text-[var(--sprout)]">
                        <HeroBadgeCount target={freshRoundsCount} />{" "}
                        {freshRoundsCount === 1 ? "startup" : "startups"}
                      </span>{" "}
                      raised or launched in the last 24 hours. Free plan, no card.
                    </>
                  ) : (
                    <>Free plan with 3 matches. No card needed.</>
                  )}
                </p>
              </div>
            </div>

            {/* Product demo. On phones only the top of it shows, so the page stays short. */}
            <div className="relative mx-auto h-[400px] w-full max-w-[380px] overflow-hidden sm:h-auto sm:overflow-visible">
              <HeroPhoneMockup />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--paper)] to-transparent sm:hidden"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        <FreshThisWeekMarquee companies={freshThisWeek} />

        {/* How it works: a real sequence, so it is numbered */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="mx-auto w-full max-w-[1160px] scroll-mt-20 px-5 py-16 sm:px-8 md:py-24"
        >
          <h2
            id="how-heading"
            className="font-heading text-[clamp(2rem,4.6vw,3.25rem)] leading-[1.02]"
          >
            How it works
          </h2>

          <ol className="mt-8 grid gap-0 md:mt-12 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t border-[var(--border-strong)] py-6 md:block md:py-0 md:pt-6"
              >
                <span className="font-heading text-[2rem] leading-none text-[var(--sprout)] md:text-[2.75rem]">
                  {i + 1}
                </span>
                <div className="md:mt-5">
                  <h3 className="text-[1.3rem] leading-tight">{step.title}</h3>
                  <p className="mt-1.5 max-w-[34ch] text-[var(--muted)]">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Why: one real object (an email) beside three plain reasons */}
        <section aria-labelledby="why-heading" className="bg-[var(--leaf)]">
          <div className="mx-auto grid w-full max-w-[1160px] gap-10 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <h2
                id="why-heading"
                className="max-w-[16ch] font-heading text-[clamp(2rem,4.6vw,3.25rem)] leading-[1.02]"
              >
                Reach the founder before the job post.
              </h2>
              <dl className="mt-8 space-y-6">
                {REASONS.map((r) => (
                  <div key={r.title} className="flex gap-3">
                    <Check className="mt-1 h-5 w-5 shrink-0 text-[var(--sprout)]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold">{r.title}</dt>
                      <dd className="mt-0.5 text-[var(--muted)]">{r.body}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            <figure className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-7">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-4 text-[0.9rem]">
                <span className="truncate text-[var(--muted)]">
                  To <span className="text-[var(--ink)]">maya@northwind.example</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--sprout)]">
                  <MailCheck className="h-4 w-4" aria-hidden="true" />
                  Verified
                </span>
              </div>
              <p className="mt-4 font-semibold">Saw your seed round, quick idea</p>
              <div className="mt-3 space-y-3 leading-relaxed text-[var(--ink)]/85">
                <p>Hi Maya,</p>
                <p>
                  Congrats on Northwind&apos;s $4M seed. At my last startup I raised
                  trial-to-paid conversion by 28%, and I&apos;d like to help you build
                  that motion from day one.
                </p>
                <p>Open to a 15-minute call next week?</p>
              </div>
              <figcaption className="mt-5 text-[0.85rem] text-[var(--muted)]">
                An example of the kind of note Freshround drafts for you.
              </figcaption>
            </figure>
          </div>
        </section>

        <PricingSection />

        <FaqSection />

        {/* Closing band */}
        <section className="bg-[var(--sprout)] text-white">
          <div className="mx-auto flex w-full max-w-[1160px] flex-col items-start gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between md:py-20">
            <h2 className="max-w-[18ch] font-heading text-[clamp(2rem,4.8vw,3.4rem)] leading-[1.02]">
              Your first matches can be ready tomorrow morning.
            </h2>
            <Link
              href="/login"
              className="inline-flex min-h-[52px] w-full shrink-0 items-center justify-center rounded-[14px] bg-[var(--paper)] px-7 font-semibold text-[var(--ink)] transition-colors hover:bg-white sm:w-auto"
            >
              Start free
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-[var(--paper)]">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="inline-flex items-center gap-2">
            <Sprout className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
            <span className="font-heading text-[1.3rem] tracking-[-0.03em]">freshround</span>
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem] text-[var(--muted)]">
            <a href="#how-it-works" className="inline-flex min-h-[44px] items-center hover:text-[var(--ink)]">
              How it works
            </a>
            <a href="#pricing" className="inline-flex min-h-[44px] items-center hover:text-[var(--ink)]">
              Pricing
            </a>
            <Link href="/privacy" className="inline-flex min-h-[44px] items-center hover:text-[var(--ink)]">
              Privacy
            </Link>
            <Link href="/terms" className="inline-flex min-h-[44px] items-center hover:text-[var(--ink)]">
              Terms
            </Link>
            <a href="mailto:hello@freshround.app" className="inline-flex min-h-[44px] items-center hover:text-[var(--ink)]">
              hello@freshround.app
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
