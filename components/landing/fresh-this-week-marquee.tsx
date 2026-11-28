import type { FreshCompanyChip } from "@/lib/services/heroStats";

function MarqueeCard({ item }: { item: FreshCompanyChip }) {
  const badge = [item.stage, item.amountRaised].filter(Boolean).join(" · ");
  return (
    <div className="flex shrink-0 items-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)]">
      <div>
        <p className="text-sm font-medium text-[var(--ink)]">{item.name}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="rounded-full bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--sprout)]">
            {badge}
          </span>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            {item.ageLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

export function FreshThisWeekMarquee({
  companies,
}: {
  companies: FreshCompanyChip[];
}) {
  const hasEnough = companies.length >= 8;
  if (!hasEnough) return null;
  const half = Math.ceil(companies.length / 2);
  const rowOne = companies.slice(0, half);
  const rowTwo = companies.slice(half);

  return (
    <section
      aria-labelledby="fresh-week-heading"
      className="border-t border-[var(--border)] bg-[var(--paper)] py-16 md:py-20"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <p className="eyebrow">Live from the funding wire</p>
        <h2
          id="fresh-week-heading"
          className="mt-3 font-heading text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.08] text-[var(--ink)]"
        >
          Fresh this <em className="italic text-[var(--sprout)]">week</em>
        </h2>

        {!hasEnough && (
          <p className="mt-3 max-w-[62ch] text-[var(--muted)]">
            New rounds land here every morning.
          </p>
        )}
      </div>

      {hasEnough && (
        <div className="marquee-group marquee-mask mt-8 space-y-4 overflow-hidden">
          {/* Row 1 (always visible, including 1 row on mobile) */}
          <div className="marquee-track-left gap-4 px-2">
            {[...rowOne, ...rowOne].map((item, idx) => (
              <MarqueeCard key={`r1-${item.id}-${idx}`} item={item} />
            ))}
          </div>

          {/* Row 2 (desktop/tablet only, opposite direction) */}
          <div className="marquee-track-right hidden gap-4 px-2 md:flex">
            {[...rowTwo, ...rowTwo].map((item, idx) => (
              <MarqueeCard key={`r2-${item.id}-${idx}`} item={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
