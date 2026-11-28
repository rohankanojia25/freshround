export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="font-heading text-[2rem] leading-tight tracking-[-0.035em] sm:text-[2.25rem]">
          {title}
        </h1>
        <p className="mt-1 text-[var(--muted)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function PanelSkeleton({ height = 320 }: { height?: number }) {
  return (
    <div
      className="animate-pulse rounded-[18px] border border-[var(--border)] bg-[var(--surface)]"
      style={{ height }}
    />
  );
}
