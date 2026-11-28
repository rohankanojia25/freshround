import { Plus } from "lucide-react";

const FAQS = [
  {
    q: "Do you guarantee a job?",
    a: "No. Freshround gives you higher-signal timing, verified founder emails, and sharper cold notes—but hiring decisions always belong to the startup.",
  },
  {
    q: "What about visa sponsorship (F-1, OPT, H-1B)?",
    a: "We never promise visa sponsorship. During onboarding you can note your work authorization or location context, and we mention it only where relevant without making guarantees.",
  },
  {
    q: "Will Freshround ever send an email without my permission?",
    a: "Never. Every initial email and every follow-up requires your explicit approval. Nothing leaves your inbox unless you tap Send.",
  },
  {
    q: "How do follow-ups work?",
    a: "On Starter and Pro, you can enable up to 2 follow-ups on threads you approved. Follow-ups stop the instant you mark 'Got a reply' or tap Cancel.",
  },
  {
    q: "Do you scrape LinkedIn?",
    a: "No. We never scrape LinkedIn. You upload your resume (PDF or DOCX) or paste your background text, and share your preferences in a short chat.",
  },
  {
    q: "Which startups are included?",
    a: "Early-stage startups (pre-seed through Series B) across India and global hubs that recently raised a round, launched a product, or started hiring.",
  },
  {
    q: "Can I use Freshround without connecting Gmail?",
    a: "Yes. On the Free plan—or anytime you prefer—you can copy any drafted email or open it in your default mail app via mailto.",
  },
  {
    q: "How do I delete my data?",
    a: "In Profile settings, tap 'Delete all my data' to hard-delete your account rows, uploaded resume files, and any connected OAuth tokens.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6 md:py-28"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow">FAQ</p>
          <h2
            id="faq-heading"
            className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
          >
            Questions, <em className="italic text-[var(--sprout)]">answered</em>
          </h2>
          <p className="mt-4 max-w-[42ch] text-[var(--muted)]">
            No hype, no hidden terms. Everything you need to know before your
            first morning digest.
          </p>
        </div>

        <div className="faq-accordion border-t border-[var(--border)] lg:col-span-7">
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>
                <span>{item.q}</span>
                <Plus
                  className="faq-plus h-5 w-5 text-[var(--muted)]"
                  aria-hidden="true"
                />
              </summary>
              <div className="max-w-[62ch] pb-5 text-base leading-relaxed text-[var(--muted)]">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
