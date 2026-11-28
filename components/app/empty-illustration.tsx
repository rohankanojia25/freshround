export function EmptyLineIllustration() {
  return (
    <svg
      viewBox="0 0 80 56"
      fill="none"
      aria-hidden="true"
      className="mx-auto h-14 w-20"
    >
      <rect
        x="10"
        y="12"
        width="60"
        height="36"
        rx="8"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-[var(--ink)]/30"
      />
      <path
        d="M12 16L40 34L68 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[var(--ink)]/30"
      />
      <path
        d="M40 24V10M40 10C40 6 43 3 47 3C47 7 44 10 40 10ZM40 14C40 10 37 7 33 7C33 11 36 14 40 14Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[var(--sprout)]"
      />
    </svg>
  );
}
