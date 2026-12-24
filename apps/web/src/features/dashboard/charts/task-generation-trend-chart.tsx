'use client';

import type { DashboardTrends, EmployeeRole } from '@tasky/contracts';
import { useId, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CHART_COLORS,
  normalizeTrendSeries,
  type NormalizedTrendPoint,
} from './chart-theme';
import {
  ChartMetricPill,
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

function TrendTooltip({
  active,
  payload,
  includeCompleted,
}: {
  readonly active?: boolean;
  readonly payload?: ReadonlyArray<{ payload: NormalizedTrendPoint }>;
  readonly includeCompleted: boolean;
}) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]!.payload;
  const rows: Array<{
    label: string;
    value: number;
    swatchColor?: string;
  }> = [
    {
      label: 'Tasks Generated',
      value: pt.generatedCount,
      swatchColor: CHART_COLORS.primaryMaroon,
    },
  ];
  if (includeCompleted && pt.completedCount !== undefined) {
    rows.push({
      label: 'Personal Completed',
      value: pt.completedCount,
      swatchColor: '#15803d',
    });
  }
  return <DashboardChartTooltip title={`Period: ${pt.bucket}`} rows={rows} />;
}

export function TaskGenerationTrendChart({
  role,
  granularity,
  onGranularityChange,
  data,
  isLoading,
  isFetching,
  error,
  onRetry,
}: {
  readonly role: EmployeeRole;
  readonly granularity: 'DAY' | 'WEEK' | 'MONTH';
  readonly onGranularityChange: (next: 'DAY' | 'WEEK' | 'MONTH') => void;
  readonly data?: DashboardTrends;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
}) {
  const gradientId = useId();
  const isMember = role === 'MEMBER';

  const { series, totalGenerated, peakGenerated } = useMemo(
    () => normalizeTrendSeries(data?.points ?? [], granularity, isMember),
    [data?.points, granularity, isMember],
  );

  return (
    <DashboardChartCard
      title={isMember ? 'Personal Activity Trends' : 'Task Generation Trends'}
      subtitle="Creation timestamp (Asia/Kolkata)"
      isRefreshing={isFetching && !isLoading}
      headerActions={
        <div
          className="inline-flex rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-0.5"
          role="group"
          aria-label="Trend granularity"
        >
          {(['DAY', 'WEEK', 'MONTH'] as const).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={granularity === g}
              onClick={() => onGranularityChange(g)}
              className={`min-h-[28px] cursor-pointer rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors ${
                granularity === g
                  ? 'bg-[#800020] text-white'
                  : 'text-[#1a1c1e] hover:bg-white'
              }`}
            >
              {g === 'DAY' ? 'Day' : g === 'WEEK' ? 'Week' : 'Month'}
            </button>
          ))}
        </div>
      }
      metrics={
        !isLoading && !error ? (
          <>
            <ChartMetricPill
              label="Total Generated"
              value={totalGenerated}
              highlight
            />
            <ChartMetricPill label="Peak Period" value={peakGenerated} />
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[180px] lg:h-[clamp(124px,16dvh,180px)]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load generation trends"
          message={error.message}
          onRetry={onRetry}
        />
      ) : series.length === 0 ? (
        <DashboardChartEmptyState
          title="No trend points in selected range"
          description="Adjust dashboard date or Entity Name filters, or generate tasks to view period activity."
          minHeightClass="min-h-[145px]"
        />
      ) : (
        <div className="h-[180px] w-full lg:h-[clamp(124px,16dvh,180px)]">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 520, height: 180 }}
          >
            <AreaChart
              data={series}
              margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={CHART_COLORS.primaryMaroon}
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor={CHART_COLORS.primaryMaroon}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={CHART_COLORS.gridStroke}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
                tickLine={false}
                axisLine={{ stroke: CHART_COLORS.gridStroke }}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<TrendTooltip includeCompleted={isMember} />}
                cursor={{ stroke: CHART_COLORS.softMaroon, strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="generatedCount"
                name="Tasks Generated"
                stroke={CHART_COLORS.primaryMaroon}
                strokeWidth={2.5}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                dot={{ r: 3, fill: CHART_COLORS.primaryMaroon, strokeWidth: 0 }}
                activeDot={{
                  r: 5,
                  fill: CHART_COLORS.darkMaroon,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
              {isMember ? (
                <Area
                  type="monotone"
                  dataKey="completedCount"
                  name="Personal Completed"
                  stroke="#15803d"
                  strokeWidth={2}
                  fillOpacity={0.06}
                  fill="#15803d"
                  dot={{ r: 2.5, fill: '#15803d', strokeWidth: 0 }}
                  activeDot={{ r: 4, fill: '#15803d' }}
                  isAnimationActive={false}
                />
              ) : null}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardChartCard>
  );
}
