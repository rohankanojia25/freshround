import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Freshround handles your profile, resume, Gmail send-only access, and data deletion.",
};

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
      </div>

      <p className="mt-2 text-sm text-[var(--muted)]">
        Operated by [COMPANY NAME PLACEHOLDER] · [COMPANY ADDRESS PLACEHOLDER] ·
        Contact: [EMAIL PLACEHOLDER]
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--muted)]">
        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            1. What we store
          </h2>
          <p>
            We store only the information you provide: your account email,
            timezone, uploaded resume (PDF/DOCX in private encrypted storage) or
            pasted background text, structured profile and job preferences,
            startup matches, drafted emails, and sent email metadata (recipient,
            subject, thread IDs, and follow-up schedule). We never scrape
            LinkedIn.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            2. Gmail send-only scope &amp; Google API Limited Use
          </h2>
          <p>
            If you connect Gmail, Freshround requests only the{" "}
            <code className="break-all">https://www.googleapis.com/auth/gmail.send</code> scope. We do
            not request read access to your inbox, contacts, or other emails.
            Your refresh token is encrypted at rest using AES-256-GCM.
          </p>
          <p>
            Freshround&apos;s use and transfer to any other app of information
            received from Google APIs will adhere to the Google API Services
            User Data Policy, including the Limited Use requirements. We never
            use Gmail data for advertising or to train generalized AI models.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            3. Founder email finder use
          </h2>
          <p>
            To identify verified founder contact details for startups you match
            with, Freshround queries startup websites and third-party email
            verification providers using the company&apos;s public domain. We
            never share your personal resume or private profile with email-finder
            providers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-2xl text-[var(--text)]">
            4. Export &amp; one-tap deletion
          </h2>
          <p>
            You can download a JSON copy of your data or permanently hard-delete
            all of your rows, uploaded resume files, OAuth tokens (with automatic
            revocation), and auth account at any time from{" "}
            <Link href="/app/profile" className="underline text-[var(--text)]">
              Profile settings
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
