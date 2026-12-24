import { Skeleton } from '../ui/skeleton';

export function LoadingState({
  label = 'Loading data…',
  rows = 4,
}: {
  readonly label?: string;
  readonly rows?: number;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
    >
      <p className="text-sm font-medium text-[#64748b]">{label}</p>
      <div className="flex flex-col gap-2">
        {Array.from({ length: rows }, (_, idx) => (
          <Skeleton key={idx} className="h-5 w-full" />
        ))}
      </div>
    </div>
  );
}
