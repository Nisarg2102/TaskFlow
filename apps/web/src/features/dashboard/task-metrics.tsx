export function TaskMetrics({
  total,
  counts,
}: {
  total: number;
  counts: Record<
    'ASSIGNED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'REOPENED' | 'urgent',
    number
  >;
}) {
  const metrics = {
    'Total Active Tasks': total,
    Assigned: counts.ASSIGNED,
    'In Progress': counts.IN_PROGRESS,
    'Under Review': counts.UNDER_REVIEW,
    Reopened: counts.REOPENED,
    Urgent: counts.urgent,
  };
  return (
    <dl className="grid grid-cols-2 gap-y-4 py-4 sm:grid-cols-3 xl:grid-cols-6">
      {Object.entries(metrics).map(([label, value]) => (
        <div
          key={label}
          className="border-l border-slate-200 px-4 first:border-0"
        >
          <dt className="text-sm text-slate-700">{label}</dt>
          <dd className="mt-1 text-3xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
