import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service, outreach rules, and refund policy for Freshround.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Freshround
      </Link>

      <div className="mt-6 flex items-center gap-2">
        <Sprout className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
        <h1 className="font-heading text-4xl text-[var(--text)]">
          Terms of Service
        </h1>
      </div>

      <p className="mt-2 text-sm text-[var(--muted)]">
        Operated by [COMPANY NAME PLACEHOLDER] · [COMPANY ADDRESS PLACEHOLDER] ·
        Contact: [EMAIL PLACEHOLDER]
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--muted)]">
        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            1. No job or visa guarantees
          </h2>
          <p>
            Freshround helps you discover recently funded startups and draft
            personalized outreach. Freshround does not guarantee interviews,
            employment offers, response rates, or visa sponsorship (including
            F-1, OPT, or H-1B).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            2. User responsibility for approved emails
          </h2>
          <p>
            No email is sent without your explicit approval. You are solely
            responsible for reviewing, editing, and approving every message and
            follow-up sent from your account, and for complying with applicable
            cold-email laws (including CAN-SPAM, GDPR, and India DPDP). Every
            outgoing email includes a plain one-line opt-out, and you agree to
            stop follow-ups immediately if a recipient replies or opts out.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            3. Subscriptions, cancellation &amp; refund policy
          </h2>
          <p>
            Paid plans (Starter and Pro) bill monthly or yearly in advance via
            Stripe (USD) or Razorpay (INR). You may cancel anytime from{" "}
            <Link href="/app/billing" className="underline text-[var(--text)]">
              Billing
            </Link>
            ; your paid plan stays active until the end of the current billing
            period, then downgrades to Free. Active follow-ups already scheduled
            will continue until finished or stopped by you.
          </p>
          <p>
            If you experience a billing error or are unsatisfied within 7 days
            of your first paid charge, email [EMAIL PLACEHOLDER] for a full
            refund review.
          </p>
        </section>
      </div>
    </main>
  );
}
