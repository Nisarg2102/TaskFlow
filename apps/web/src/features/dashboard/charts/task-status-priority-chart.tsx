'use client';

import type {
  DashboardDistributions,
  DashboardStatusPriorityItem,
  TaskPriority,
} from '@tasky/contracts';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS } from './chart-theme';
import {
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';
import type { ActiveStatusKey } from './active-task-donut-chart';

const FALLBACK_STATUS_ROWS: ReadonlyArray<{
  readonly key: ActiveStatusKey;
  readonly label: string;
}> = [
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'REOPENED', label: 'Reopened' },
];

export function TaskStatusPriorityChart({
  data,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectStatusPriority,
}: {
  readonly data?: DashboardDistributions;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onSelectStatusPriority?: (
    status: ActiveStatusKey,
    priority: TaskPriority,
  ) => void;
}) {
  const { rows, totalActive } = useMemo(() => {
    const source: ReadonlyArray<DashboardStatusPriorityItem> =
      data?.statusPriorityDistribution ??
      FALLBACK_STATUS_ROWS.map((item) => ({
        key: item.key,
        label: item.label,
        normal: 0,
        urgent: 0,
      }));
    const total = source.reduce((sum, row) => sum + row.normal + row.urgent, 0);
    return { rows: [...source], totalActive: total };
  }, [data?.statusPriorityDistribution]);

  return (
    <DashboardChartCard
      title="Task Status vs Priority"
      subtitle="Active status × priority split"
      isRefreshing={isFetching && !isLoading}
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[180px] lg:h-[clamp(124px,16dvh,180px)]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load status vs priority breakdown"
          message={error.message}
          onRetry={onRetry}
        />
      ) : totalActive === 0 ? (
        <DashboardChartEmptyState
          title="No active status/priority data"
          description="Active tasks across statuses and priorities appear here."
          minHeightClass="min-h-[145px]"
        />
      ) : (
        <div className="h-[180px] w-full lg:h-[clamp(124px,16dvh,180px)]">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 420, height: 180 }}
          >
            <BarChart
              data={rows}
              margin={{ top: 14, right: 8, left: -16, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={CHART_COLORS.gridStroke}
              />
              <XAxis
                dataKey="label"
                interval={0}
                tick={{ fontSize: 10.5, fill: CHART_COLORS.axisText }}
                tickLine={false}
                axisLine={{ stroke: CHART_COLORS.gridStroke }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(241, 245, 249, 0.7)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]!
                    .payload as DashboardStatusPriorityItem;
                  return (
                    <DashboardChartTooltip
                      title={row.label}
                      rows={[
                        {
                          label: 'Normal',
                          value: row.normal,
                          swatchColor: CHART_COLORS.normalSlate,
                        },
                        {
                          label: 'Urgent',
                          value: row.urgent,
                          swatchColor: CHART_COLORS.primaryMaroon,
                        },
                        {
                          label: 'Status Total',
                          value: row.normal + row.urgent,
                        },
                      ]}
                    />
                  );
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 2 }}
                iconType="square"
              />
              <Bar
                dataKey="normal"
                name="Normal"
                fill={CHART_COLORS.normalSlate}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
                className={
                  onSelectStatusPriority ? 'cursor-pointer' : undefined
                }
                onClick={(entry) => {
                  const item = entry as unknown as DashboardStatusPriorityItem;
                  if (item?.key && item.normal > 0) {
                    onSelectStatusPriority?.(item.key, 'NORMAL');
                  }
                }}
              >
                <LabelList
                  dataKey="normal"
                  position="top"
                  formatter={(v) => (Number(v) > 0 ? String(v) : '')}
                  style={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                />
              </Bar>
              <Bar
                dataKey="urgent"
                name="Urgent"
                fill={CHART_COLORS.primaryMaroon}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
                className={
                  onSelectStatusPriority ? 'cursor-pointer' : undefined
                }
                onClick={(entry) => {
                  const item = entry as unknown as DashboardStatusPriorityItem;
                  if (item?.key && item.urgent > 0) {
                    onSelectStatusPriority?.(item.key, 'URGENT');
                  }
                }}
              >
                <LabelList
                  dataKey="urgent"
                  position="top"
                  formatter={(v) => (Number(v) > 0 ? String(v) : '')}
                  style={{
                    fontSize: 11,
                    fill: CHART_COLORS.primaryMaroon,
                    fontWeight: 600,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardChartCard>
  );
}
