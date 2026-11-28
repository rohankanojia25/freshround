import { Plus } from "lucide-react";

const FAQS = [
  {
    q: "Will anything send without me?",
    a: "Never. You approve every email and follow-up. Emails go from your own Gmail, or you copy them.",
  },
  {
    q: "Which startups do you find?",
    a: "Young companies (pre-seed to Series B) in India and worldwide that just raised, launched, or started hiring.",
  },
  {
    q: "Do you guarantee a job?",
    a: "No. We get you in front of the right founder at the right time. The hiring decision is theirs.",
  },
  {
    q: "Do you scrape LinkedIn?",
    a: "No. You upload your resume or paste your experience. You can delete all your data in one tap.",
  },
  {
    q: "Visa sponsorship?",
    a: "We never promise it. If you add your work status, we mention it only where it matters.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-[760px] scroll-mt-24 px-5 py-20 sm:px-6 md:py-28"
    >
      <div className="text-center">
        <p className="eyebrow">FAQ</p>
        <h2
          id="faq-heading"
          className="mt-3 text-balance font-heading text-[clamp(2rem,5vw,3.4rem)] leading-[1.02] text-[var(--ink)]"
        >
          Good <em>questions.</em>
        </h2>
      </div>

      <div className="faq-accordion mt-10 border-t border-[var(--border)]">
        {FAQS.map((item) => (
          <details key={item.q}>
            <summary>
              <span>{item.q}</span>
              <Plus className="faq-plus h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
            </summary>
            <p className="pb-5 text-[var(--muted)]">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
