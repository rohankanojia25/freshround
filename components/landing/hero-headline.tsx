/** Headline that rises in line by line once, on page load (CSS only). */
export function HeroHeadline() {
  return (
    <h1
      className="font-heading text-[clamp(2.7rem,8.2vw,5.6rem)] leading-[0.95] tracking-[-0.045em] text-[var(--ink)] [font-variation-settings:'wdth'_92]"
      aria-label="Get hired by startups that just raised."
    >
      <span className="rise-line" aria-hidden="true">
        <span>Get hired by</span>
      </span>
      <span className="rise-line" aria-hidden="true">
        <span>startups that</span>
      </span>
      <span className="rise-line" aria-hidden="true">
        <span>just raised.</span>
      </span>
    </h1>
  );
}
