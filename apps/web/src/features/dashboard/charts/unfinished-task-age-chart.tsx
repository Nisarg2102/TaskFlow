'use client';

import type { DashboardTaskAge, TaskAgeBucketKey } from '@tasky/contracts';
import { useMemo, useState } from 'react';
import { CHART_COLORS, formatPercent, safePercent } from './chart-theme';
import {
  ChartMetricPill,
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

const AGE_META: Record<
  TaskAgeBucketKey,
  {
    readonly shortLabel: string;
    readonly color: string;
    readonly textColor: string;
  }
> = {
  '0-2': {
    shortLabel: '0–2 days',
    color: CHART_COLORS.age['0-2'],
    textColor: '#1A1C1E',
  },
  '3-7': {
    shortLabel: '3–7 days',
    color: CHART_COLORS.age['3-7'],
    textColor: '#1A1C1E',
  },
  '8-15': {
    shortLabel: '8–15 days',
    color: CHART_COLORS.age['8-15'],
    textColor: '#1A1C1E',
  },
  '16-30': {
    shortLabel: '16–30 days',
    color: CHART_COLORS.age['16-30'],
    textColor: '#FFFFFF',
  },
  '30+': {
    shortLabel: '> 30 days',
    color: CHART_COLORS.age['30+'],
    textColor: '#FFFFFF',
  },
};

export function UnfinishedTaskAgeChart({
  data,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectAgeBucket,
}: {
  readonly data?: DashboardTaskAge;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onSelectAgeBucket?: (bucket: TaskAgeBucketKey) => void;
}) {
  const [hovered, setHovered] = useState<TaskAgeBucketKey | null>(null);

  const { buckets, totalUnfinished, olderThan15Days } = useMemo(() => {
    const raw = data?.buckets ?? [];
    const total = data?.totalUnfinished ?? 0;
    let over15 = 0;
    const mapped = raw.map((b) => {
      if (b.bucket === '16-30' || b.bucket === '30+') {
        over15 += b.count;
      }
      const meta = AGE_META[b.bucket];
      return {
        bucket: b.bucket,
        label: b.label,
        shortLabel: meta.shortLabel,
        count: b.count,
        widthPct: safePercent(b.count, total),
        pctLabel: formatPercent(b.count, total),
        color: meta.color,
        textColor: meta.textColor,
      };
    });
    return {
      buckets: mapped,
      totalUnfinished: total,
      olderThan15Days: over15,
    };
  }, [data]);

  const hoveredItem = hovered
    ? buckets.find((b) => b.bucket === hovered)
    : undefined;

  return (
    <DashboardChartCard
      title="Unfinished Task Age"
      subtitle={data?.note ?? 'Age from generation date (not overdue)'}
      isRefreshing={isFetching && !isLoading}
      metrics={
        !isLoading && !error ? (
          <>
            <ChartMetricPill label="Total" value={totalUnfinished} />
            <ChartMetricPill
              label="> 15 days"
              value={olderThan15Days}
              highlight={olderThan15Days > 0}
            />
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[130px]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load task age distribution"
          message={error.message}
          onRetry={onRetry}
        />
      ) : totalUnfinished === 0 ? (
        <DashboardChartEmptyState
          title="No unfinished tasks"
          description="Completed tasks are excluded; active unfinished task age distribution appears here."
          minHeightClass="min-h-[130px]"
        />
      ) : (
        <div className="relative flex flex-col gap-2 pt-0.5">
          <div
            role="group"
            aria-label={`Unfinished task age breakdown across ${totalUnfinished} active tasks`}
            className="flex h-7 w-full overflow-hidden rounded-[6px] border border-[#e2e2e2] bg-[#f1f5f9]"
          >
            {buckets.map((seg) =>
              seg.count > 0 ? (
                <button
                  key={seg.bucket}
                  type="button"
                  aria-label={`${seg.pctLabel} — ${seg.label} (${seg.count} tasks)`}
                  onMouseEnter={() => setHovered(seg.bucket)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(seg.bucket)}
                  onBlur={() => setHovered(null)}
                  onClick={() => onSelectAgeBucket?.(seg.bucket)}
                  className={`flex h-full items-center justify-center px-1 text-[11px] font-semibold transition-opacity ${
                    onSelectAgeBucket ? 'cursor-pointer' : 'cursor-default'
                  }`}
                  style={{
                    width: `${seg.widthPct}%`,
                    backgroundColor: seg.color,
                    color: seg.textColor,
                    opacity: hovered && hovered !== seg.bucket ? 0.65 : 1,
                  }}
                >
                  {seg.widthPct >= 10 ? seg.pctLabel : null}
                </button>
              ) : null,
            )}
          </div>

          <ul className="grid grid-cols-2 gap-1 text-[11px] sm:grid-cols-3 lg:grid-cols-3">
            {buckets.map((b) => (
              <li key={b.bucket}>
                <button
                  type="button"
                  disabled={b.count === 0 || !onSelectAgeBucket}
                  onMouseEnter={() => setHovered(b.bucket)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelectAgeBucket?.(b.bucket)}
                  className={`flex w-full flex-col items-start gap-0.5 rounded-[4px] border px-2 py-1 text-left transition-colors ${
                    hovered === b.bucket
                      ? 'border-[#800020] bg-red-50/40'
                      : 'border-[#e2e2e2] bg-[#f9f9f9]'
                  } ${
                    b.count > 0 && onSelectAgeBucket
                      ? 'cursor-pointer hover:bg-slate-50'
                      : 'cursor-default opacity-80'
                  }`}
                >
                  <span className="flex w-full items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-black/10"
                      style={{ backgroundColor: b.color }}
                    />
                    <span className="font-medium text-[#1a1c1e]">
                      {b.shortLabel}
                    </span>
                  </span>
                  <span className="pl-4 font-semibold text-[#1a1c1e] tabular-nums">
                    {b.count}{' '}
                    <span className="font-normal text-[#64748b]">
                      ({b.pctLabel})
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {hoveredItem ? (
            <div className="pointer-events-none absolute right-2 top-11 z-20">
              <DashboardChartTooltip
                title={hoveredItem.label}
                rows={[
                  {
                    label: 'Unfinished Tasks',
                    value: hoveredItem.count,
                    swatchColor: hoveredItem.color,
                  },
                  { label: 'Share of Unfinished', value: hoveredItem.pctLabel },
                ]}
              />
            </div>
          ) : null}
        </div>
      )}
    </DashboardChartCard>
  );
}
