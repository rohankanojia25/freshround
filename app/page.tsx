import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  UserCheck,
} from "lucide-react";
import { HeroHeadline } from "@/components/landing/hero-headline";
import { HeroChatCard } from "@/components/landing/hero-chat-card";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Share your background",
    body: "Upload a PDF/DOCX resume or paste your profile text, then answer a quick preference chat.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Daily matches",
    body: "Every morning see early-stage startups that just raised, launched, or started hiring—with a 1-line why you fit.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Review the draft",
    body: "Get the founder's email and a short, tailored cold note. Edit it, or ask to make it shorter or more casual.",
    icon: Mail,
  },
  {
    step: "04",
    title: "Send & follow up",
    body: "Tap Send from your own Gmail (or copy to send yourself). Approval-gated follow-ups stop the moment you get a reply.",
    icon: Send,
  },
];

const WHY_FOUNDERS = [
  {
    title: "Before the job post goes live",
    body: "Startups that just closed a pre-seed to Series B round need builders immediately—often weeks before a formal listing hits job boards.",
    icon: Clock,
  },
  {
    title: "Straight to the decision-maker",
    body: "Skip the 400-applicant ATS queue. Your note lands directly in the founder's or hiring lead's inbox with clear context.",
    icon: ArrowRight,
  },
  {
    title: "Tailored to your actual work",
    body: "No generic templates. Every draft connects a real detail from your background to what the startup just shipped or raised.",
    icon: CheckCircle2,
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--paper)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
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
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              How it works
            </a>
            <a
              href="#pricing"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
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

      <main className="flex-1">
        {/* Hero */}
        <section className="hero-sky paper-grain">
          <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-12 px-4 py-24 sm:px-6 md:py-36 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow mb-4">Morning Edition</p>
              <HeroHeadline />

              <p className="mt-6 max-w-[62ch] text-[var(--muted)]">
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
            </div>

            <div className="lg:col-span-6">
              <HeroChatCard />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="border-y border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 md:py-36">
            <div className="max-w-[62ch]">
              <p className="eyebrow">How it works</p>
              <h2
                id="how-heading"
                className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
              >
                How Freshround <em className="italic text-[var(--sprout)]">works</em>
              </h2>
              <p className="mt-4 text-[var(--muted)]">
                Four quiet steps every morning—built to feel like an inbox, not a
                spreadsheet.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold tracking-wider text-[var(--sprout)]">
                        STEP {item.step}
                      </span>
                      <Icon className="h-5 w-5 text-[var(--muted)]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why founders, not job boards (Middle Dark Section) */}
        <section
          aria-labelledby="why-heading"
          className="paper-grain bg-[var(--ink)] text-[var(--paper)]"
        >
          <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 md:py-36">
            <div className="max-w-[62ch]">
              <p className="eyebrow">Direct outreach</p>
              <h2
                id="why-heading"
                className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--paper)]"
              >
                Why <em className="italic text-[var(--sprout)]">founders</em>, not job
                boards.
              </h2>
              <p className="mt-4 text-[var(--paper)]/75">
                Fresh funding means urgent problems to solve—and small teams that
                actually read short, thoughtful emails.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {WHY_FOUNDERS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-[20px] border border-[var(--paper)]/15 bg-[var(--paper)]/5 p-6 shadow-[var(--shadow-card)]"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sprout)]/20 text-[var(--sunrise)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-heading text-2xl text-[var(--paper)]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--paper)]/75">
                      {card.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <div className="border-t border-[var(--border)] bg-[var(--paper)]">
          <PricingSection />
        </div>

        {/* Trust & Privacy */}
        <section
          aria-labelledby="trust-heading"
          className="border-y border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 md:py-36">
            <div className="max-w-[62ch]">
              <p className="eyebrow">Trust &amp; Privacy</p>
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
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              <div className="rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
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
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <Lock className="h-6 w-6 text-[var(--sprout)]" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                  Sends from your own Gmail
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Connect Gmail to send directly from your real address, or copy any draft
                  and send it yourself.
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <Trash2 className="h-6 w-6 text-[var(--sprout)]" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-2xl text-[var(--ink)]">
                  Delete all data in one tap
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Hard-delete your profile, uploaded resume, drafts, and connected tokens
                  whenever you want.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <FaqSection />
      </main>

      {/* Footer (End Dark Section) */}
      <footer className="paper-grain bg-[var(--ink)] text-[var(--paper)]">
        <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-12 text-sm text-[var(--paper)]/75 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-[var(--paper)]">
            <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            <span className="font-heading text-lg">freshround</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center hover:text-[var(--paper)]"
            >
              Terms
            </Link>
            <span className="font-mono text-xs">Contact: [EMAIL PLACEHOLDER]</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
