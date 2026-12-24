'use client';

import type { TaskPriority } from '@tasky/contracts';
import { useState } from 'react';
import { CHART_COLORS, formatPercent, safePercent } from './chart-theme';
import {
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

export function TaskPriorityDistributionChart({
  normalCount,
  urgentCount,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectPriority,
}: {
  readonly normalCount: number;
  readonly urgentCount: number;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onSelectPriority?: (priority: TaskPriority) => void;
}) {
  const [hovered, setHovered] = useState<TaskPriority | null>(null);
  const total = normalCount + urgentCount;
  const normalPct = safePercent(normalCount, total);
  const urgentPct = safePercent(urgentCount, total);
  const normalPctLabel = formatPercent(normalCount, total);
  const urgentPctLabel = formatPercent(urgentCount, total);

  const segments: Array<{
    readonly priority: TaskPriority;
    readonly label: string;
    readonly count: number;
    readonly widthPct: number;
    readonly pctLabel: string;
    readonly color: string;
    readonly textColor: string;
    readonly badgeBg: string;
  }> = [
    {
      priority: 'NORMAL',
      label: 'Normal',
      count: normalCount,
      widthPct: normalPct,
      pctLabel: normalPctLabel,
      color: CHART_COLORS.normalSlate,
      textColor: '#0F172A',
      badgeBg: 'bg-slate-100 text-[#1a1c1e] border-slate-300',
    },
    {
      priority: 'URGENT',
      label: 'Urgent',
      count: urgentCount,
      widthPct: urgentPct,
      pctLabel: urgentPctLabel,
      color: CHART_COLORS.primaryMaroon,
      textColor: '#FFFFFF',
      badgeBg: 'bg-red-50 text-[#800020] border-red-200',
    },
  ];

  const hoveredItem = hovered
    ? segments.find((s) => s.priority === hovered)
    : undefined;

  return (
    <DashboardChartCard
      title="Task Priority Distribution"
      subtitle="Normal vs Urgent active split"
      isRefreshing={isFetching && !isLoading}
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[130px]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load priority distribution"
          message={error.message}
          onRetry={onRetry}
        />
      ) : total === 0 ? (
        <DashboardChartEmptyState
          title="No active priority data"
          description="No active tasks match your current filters."
          minHeightClass="min-h-[130px]"
        />
      ) : (
        <div className="relative flex flex-col gap-3 pt-0.5">
          <div className="grid grid-cols-2 gap-2.5">
            {segments.map((seg) => (
              <button
                key={seg.priority}
                type="button"
                disabled={seg.count === 0 || !onSelectPriority}
                onMouseEnter={() => setHovered(seg.priority)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectPriority?.(seg.priority)}
                className={`flex flex-col gap-0.5 rounded-[4px] border px-2.5 py-2 text-left transition-colors ${seg.badgeBg} ${
                  seg.count > 0 && onSelectPriority
                    ? 'cursor-pointer hover:opacity-90'
                    : 'cursor-default'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span>{seg.label}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold tabular-nums">
                    {seg.count}
                  </span>
                  <span className="text-xs font-semibold tabular-nums opacity-80">
                    {seg.pctLabel}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label={`Priority split: Normal ${normalCount} (${normalPctLabel}), Urgent ${urgentCount} (${urgentPctLabel})`}
            className="flex h-6 w-full overflow-hidden rounded-full bg-[#f1f5f9]"
          >
            {segments.map((seg) =>
              seg.count > 0 ? (
                <button
                  key={seg.priority}
                  type="button"
                  aria-label={`${seg.pctLabel} — ${seg.label} (${seg.count} active tasks)`}
                  onMouseEnter={() => setHovered(seg.priority)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(seg.priority)}
                  onBlur={() => setHovered(null)}
                  onClick={() => onSelectPriority?.(seg.priority)}
                  className={`flex h-full items-center justify-center text-[11px] font-semibold transition-all ${
                    onSelectPriority ? 'cursor-pointer' : 'cursor-default'
                  }`}
                  style={{
                    width: `${seg.widthPct}%`,
                    backgroundColor: seg.color,
                    color: seg.textColor,
                    opacity: hovered && hovered !== seg.priority ? 0.6 : 1,
                  }}
                >
                  {seg.widthPct >= 14 ? seg.pctLabel : null}
                </button>
              ) : null,
            )}
          </div>

          {hoveredItem ? (
            <div className="pointer-events-none absolute right-2 top-0 z-20">
              <DashboardChartTooltip
                title={`${hoveredItem.label} Priority`}
                rows={[
                  {
                    label: 'Active Tasks',
                    value: hoveredItem.count,
                    swatchColor: hoveredItem.color,
                  },
                  { label: 'Share of Active', value: hoveredItem.pctLabel },
                  { label: 'Total Active', value: total },
                ]}
              />
            </div>
          ) : null}
        </div>
      )}
    </DashboardChartCard>
  );
}
