import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  action,
}: {
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[4px] border border-[#e2e2e2] bg-white px-6 py-10 text-center">
      <div className="flex max-w-md flex-col gap-1">
        <h2 className="text-base font-semibold text-[#1a1c1e]">{title}</h2>
        <p className="text-sm text-[#64748b]">{description}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
