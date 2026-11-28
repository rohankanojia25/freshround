import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  FileText,
  Inbox,
  MailCheck,
  Radar,
  Send,
  ShieldCheck,
  Sprout,
  Zap,
} from "lucide-react";
import { HeroHeadline } from "@/components/landing/hero-headline";
import { HeroBadgeCount } from "@/components/landing/hero-badge-count";
import { HeroPhoneMockup } from "@/components/landing/hero-phone-mockup";
import { LandingHeader } from "@/components/landing/landing-header";
import { ScrollProgress } from "@/components/landing/scroll-progress";
import { FreshThisWeekMarquee } from "@/components/landing/fresh-this-week-marquee";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/reveal";
import {
  getFreshRoundsLast24hCount,
  getFreshThisWeekCompanies,
} from "@/lib/services/heroStats";

const STEPS = [
  {
    icon: FileText,
    title: "Add your resume",
    body: "We learn what you're great at.",
  },
  {
    icon: Radar,
    title: "Get fresh matches",
    body: "Startups that just raised and fit you.",
  },
  {
    icon: Send,
    title: "Email the founder",
    body: "Verified email + a ready draft. You hit send.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  accent,
  id,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  id: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 text-balance font-heading text-[clamp(2rem,5vw,3.4rem)] leading-[1.02] text-[var(--ink)]"
      >
        {title} <em>{accent}</em>
      </h2>
    </div>
  );
}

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
        {/* ---------------- Hero ---------------- */}
        <section className="bg-grid relative overflow-hidden">
          <div className="aurora" aria-hidden="true" />
          <div className="relative z-10 mx-auto grid w-full max-w-[1120px] items-center gap-12 px-5 pt-32 pb-16 sm:px-6 md:pt-40 lg:grid-cols-12 lg:gap-8 lg:pb-24">
            <div className="text-center lg:col-span-6 lg:text-left">
              <div className="glass mb-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-[var(--ink)]">
                <span className="live-dot" aria-hidden="true" />
                {freshRoundsCount > 0 ? (
                  <span>
                    <HeroBadgeCount target={freshRoundsCount} /> fresh{" "}
                    {freshRoundsCount === 1 ? "round" : "rounds"} today
                  </span>
                ) : (
                  <span>New startups every morning</span>
                )}
              </div>

              <HeroHeadline />

              <p className="mx-auto mt-5 max-w-[34ch] text-lg text-[var(--muted)] sm:text-xl lg:mx-0">
                We find them, get the founder&apos;s email, and write the note.{" "}
                <span className="text-[var(--ink)]">You hit send.</span>
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link href="/login" className="btn-primary w-full sm:w-auto">
                  Start free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="btn-secondary w-full sm:w-auto">
                  How it works
                </a>
              </div>

              <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[var(--muted)] lg:justify-start">
                {["Free to start", "No card", "You approve every email"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="h-3.5 w-3.5 text-[var(--sprout)]" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative lg:col-span-6">
              {/* On phones show the top of the mockup only, so the page stays short */}
              <div className="relative mx-auto h-[440px] overflow-hidden sm:h-auto sm:overflow-visible">
                <HeroPhoneMockup />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--paper)] to-transparent sm:hidden"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Live startups (shows once there are enough real rounds) */}
        <FreshThisWeekMarquee companies={freshThisWeek} />

        {/* ---------------- How it works ---------------- */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="mx-auto w-full max-w-[1120px] scroll-mt-24 px-5 py-20 sm:px-6 md:py-28"
        >
          <Reveal>
            <SectionHeading
              id="how-heading"
              eyebrow="How it works"
              title="Three steps."
              accent="Two minutes a day."
            />
          </Reveal>

          <StaggerGroup className="relative mt-12 grid gap-4 md:grid-cols-3">
            {/* connecting line on desktop */}
            <div
              className="pointer-events-none absolute top-11 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-[var(--sprout)]/40 to-transparent md:block"
              aria-hidden="true"
            />
            {STEPS.map((step, i) => (
              <StaggerItem
                key={step.title}
                className="glass card-hover relative flex items-center gap-4 rounded-[20px] p-4 text-left md:block md:p-6 md:text-center"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--paper)] ring-1 ring-[var(--sprout)]/40 md:mx-auto">
                  <step.icon className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
                </div>
                <div>
                  <p className="hidden font-mono text-[11px] text-[var(--muted)] md:mt-4 md:block">
                    0{i + 1}
                  </p>
                  <h3 className="text-lg text-[var(--ink)] md:mt-1 md:text-xl">{step.title}</h3>
                  <p className="mt-0.5 text-sm text-[var(--muted)] md:mt-1.5">{step.body}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>

        {/* ---------------- Why it works (bento) ---------------- */}
        <section
          id="why"
          aria-labelledby="why-heading"
          className="mx-auto w-full max-w-[1120px] scroll-mt-24 px-5 pb-20 sm:px-6 md:pb-28"
        >
          <Reveal>
            <SectionHeading
              id="why-heading"
              eyebrow="Why it works"
              title="Skip the queue."
              accent="Talk to founders."
            />
          </Reveal>

          <StaggerGroup className="mt-12 grid gap-4 md:grid-cols-6">
            {/* Big tile: sample email */}
            <StaggerItem className="glow-card p-6 md:col-span-4 md:row-span-2 md:p-8">
              <div className="flex items-center gap-2 text-sm text-[var(--sprout)]">
                <Zap className="h-4 w-4" aria-hidden="true" />
                Fresh money = fresh hiring
              </div>
              <p className="mt-2 max-w-md text-[var(--muted)]">
                Teams hire right after they raise, often before a job is posted.
              </p>

              <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--paper)]/70 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3 font-mono text-[11px] text-[var(--muted)]">
                  <span className="truncate">To: maya@northwind.example</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[var(--sprout)]">
                    <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    verified
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--ink)]">
                  Subject: growth at northwind
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  Hi Maya, congrats on the $4M seed. At my last startup I lifted
                  trial-to-paid 28%. Open to a 15-minute call next week?
                </p>
                <div className="mt-4 flex gap-2 font-mono text-[11px]">
                  <span className="rounded-full bg-[var(--sprout)] px-3 py-1 font-semibold text-[var(--primary-foreground)]">
                    Send
                  </span>
                  <span className="rounded-full border border-[var(--border)] px-3 py-1 text-[var(--muted)]">
                    Edit
                  </span>
                </div>
              </div>
              <p className="mt-3 font-mono text-[10px] text-[var(--muted)]">Example email</p>
            </StaggerItem>

            <StaggerItem className="glass card-hover rounded-[20px] p-6 md:col-span-2">
              <Inbox className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
              <h3 className="mt-3 text-lg text-[var(--ink)]">Straight to the founder</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Verified emails. No portals, no recruiters.
              </p>
            </StaggerItem>

            <StaggerItem className="glass card-hover rounded-[20px] p-6 md:col-span-2">
              <ShieldCheck className="h-5 w-5 text-[var(--sprout)]" aria-hidden="true" />
              <h3 className="mt-3 text-lg text-[var(--ink)]">You stay in control</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Nothing sends without your OK. Sent from your own Gmail.
              </p>
            </StaggerItem>
          </StaggerGroup>
        </section>

        {/* ---------------- Pricing ---------------- */}
        <PricingSection />

        {/* ---------------- FAQ ---------------- */}
        <FaqSection />

        {/* ---------------- Final CTA ---------------- */}
        <section className="px-5 pb-20 sm:px-6 md:pb-28">
          <Reveal className="glow-card bg-grid relative mx-auto max-w-[1120px] overflow-hidden px-6 py-14 text-center sm:py-20">
            <div className="aurora !h-[420px] opacity-70" aria-hidden="true" />
            <div className="relative z-10">
              <h2 className="mx-auto max-w-2xl text-balance font-heading text-[clamp(2rem,5.4vw,3.8rem)] leading-[1.02] text-[var(--ink)]">
                Your next job starts with <em>one email.</em>
              </h2>
              <p className="mx-auto mt-4 max-w-sm text-[var(--muted)]">
                Get your first matches in minutes.
              </p>
              <Link href="/login" className="btn-primary mt-8">
                Start free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--sprout)]/15 ring-1 ring-[var(--sprout)]/40">
              <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg">freshround</span>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--muted)]"
          >
            <a href="#how-it-works" className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]">
              How it works
            </a>
            <a href="#pricing" className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]">
              Pricing
            </a>
            <Link href="/login" className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]">
              Sign in
            </Link>
            <Link href="/privacy" className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]">
              Privacy
            </Link>
            <Link href="/terms" className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]">
              Terms
            </Link>
            <a
              href="mailto:hello@freshround.app"
              className="inline-flex min-h-[40px] items-center hover:text-[var(--ink)]"
            >
              hello@freshround.app
            </a>
          </nav>
        </div>
        <p className="pb-8 text-center font-mono text-[11px] text-[var(--muted)]">
          © Freshround · Made for people who&apos;d rather talk to founders.
        </p>
      </footer>
    </div>
  );
}
