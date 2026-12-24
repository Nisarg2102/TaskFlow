'use client';

import type { DashboardDistributions, EmployeeRole } from '@tasky/contracts';
import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CHART_COLORS, formatPercent } from './chart-theme';
import {
  ChartMetricPill,
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

export type ActiveStatusKey =
  'ASSIGNED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'REOPENED';

const STATUS_ORDER: ReadonlyArray<{
  readonly key: ActiveStatusKey;
  readonly label: string;
  readonly color: string;
}> = [
  { key: 'ASSIGNED', label: 'Assigned', color: CHART_COLORS.status.ASSIGNED },
  {
    key: 'IN_PROGRESS',
    label: 'In Progress',
    color: CHART_COLORS.status.IN_PROGRESS,
  },
  {
    key: 'UNDER_REVIEW',
    label: 'Under Review',
    color: CHART_COLORS.status.UNDER_REVIEW,
  },
  { key: 'REOPENED', label: 'Reopened', color: CHART_COLORS.status.REOPENED },
];

interface DonutSlice {
  readonly key: ActiveStatusKey;
  readonly label: string;
  readonly count: number;
  readonly color: string;
  readonly percentage: string;
}

export function ActiveTaskDonutChart({
  role,
  data,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectStatus,
}: {
  readonly role: EmployeeRole;
  readonly data?: Pick<DashboardDistributions, 'statusDistribution'>;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onSelectStatus?: (status: ActiveStatusKey) => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<ActiveStatusKey | null>(null);

  const { slices, nonZeroSlices, totalActive, completedForMember } =
    useMemo(() => {
      const rawMap = new Map<string, number>();
      for (const item of data?.statusDistribution ?? []) {
        rawMap.set(item.key, item.count);
      }

      const total = STATUS_ORDER.reduce(
        (sum, entry) => sum + (rawMap.get(entry.key) ?? 0),
        0,
      );

      const mapped: DonutSlice[] = STATUS_ORDER.map((entry) => {
        const count = rawMap.get(entry.key) ?? 0;
        return {
          key: entry.key,
          label: entry.label,
          count,
          color: entry.color,
          percentage: formatPercent(count, total),
        };
      });

      return {
        slices: mapped,
        nonZeroSlices: mapped.filter((s) => s.count > 0),
        totalActive: total,
        completedForMember:
          role === 'MEMBER' ? rawMap.get('COMPLETED') : undefined,
      };
    }, [data?.statusDistribution, role]);

  return (
    <DashboardChartCard
      title="Active Tasks"
      subtitle={
        role === 'MEMBER'
          ? 'Your active unfinished tasks'
          : 'Completed tasks excluded'
      }
      isRefreshing={isFetching && !isLoading}
      metrics={
        role === 'MEMBER' && completedForMember !== undefined ? (
          <ChartMetricPill
            label="Personal Completed"
            value={completedForMember}
          />
        ) : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[180px] lg:h-[clamp(124px,16dvh,180px)]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load active tasks"
          message={error.message}
          onRetry={onRetry}
        />
      ) : totalActive === 0 ? (
        <DashboardChartEmptyState
          title="No active tasks"
          description="There are zero active tasks in your current authorized filter scope."
          minHeightClass="min-h-[145px]"
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <div className="relative h-[116px] w-full lg:h-[clamp(90px,11dvh,126px)]">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 240, height: 116 }}
            >
              <PieChart>
                <Pie
                  data={nonZeroSlices}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="88%"
                  paddingAngle={nonZeroSlices.length > 1 ? 3 : 0}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  isAnimationActive={false}
                  onMouseEnter={(_, idx) => {
                    const target = nonZeroSlices[idx];
                    if (target) setHoveredKey(target.key);
                  }}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={(_, idx) => {
                    const target = nonZeroSlices[idx];
                    if (target) onSelectStatus?.(target.key);
                  }}
                  className={onSelectStatus ? 'cursor-pointer' : undefined}
                >
                  {nonZeroSlices.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      opacity={
                        hoveredKey && hoveredKey !== entry.key ? 0.55 : 1
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]!.payload as DonutSlice;
                    return (
                      <DashboardChartTooltip
                        title={item.label}
                        rows={[
                          {
                            label: 'Active Tasks',
                            value: item.count,
                            swatchColor: item.color,
                          },
                          { label: 'Share', value: item.percentage },
                        ]}
                      />
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold text-[#1a1c1e] tabular-nums">
                {totalActive}
              </span>
              <span className="text-[10px] font-medium text-[#64748b]">
                Active
              </span>
            </div>
          </div>

          <ul className="grid w-full grid-cols-2 gap-1.5 text-[11px]">
            {slices.map((s) => (
              <li key={s.key}>
                <button
                  type="button"
                  disabled={s.count === 0 || !onSelectStatus}
                  onMouseEnter={() => setHoveredKey(s.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => onSelectStatus?.(s.key)}
                  className={`flex w-full flex-col items-start gap-0.5 rounded-[4px] border px-2 py-1 text-left transition-colors ${
                    hoveredKey === s.key
                      ? 'border-[#800020] bg-red-50/40'
                      : 'border-[#e2e2e2] bg-[#f9f9f9]'
                  } ${
                    s.count > 0 && onSelectStatus
                      ? 'cursor-pointer hover:bg-slate-50'
                      : 'cursor-default opacity-80'
                  }`}
                >
                  <span className="flex w-full items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="font-medium text-[#1a1c1e]">
                      {s.label}
                    </span>
                  </span>
                  <span className="pl-4 font-semibold text-[#1a1c1e] tabular-nums">
                    {s.count}{' '}
                    <span className="font-normal text-[#64748b]">
                      ({s.percentage})
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardChartCard>
  );
}
