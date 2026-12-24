export function Skeleton({
  className = 'h-4 w-full',
}: {
  readonly className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[4px] bg-slate-200 ${className}`.trim()}
    />
  );
}
