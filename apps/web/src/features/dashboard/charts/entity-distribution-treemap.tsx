'use client';

import type { DashboardEntities } from '@tasky/contracts';
import { useMemo, useState } from 'react';
import { ResponsiveContainer, Tooltip, Treemap } from 'recharts';
import { Button } from '../../../components/ui/button';
import { CHART_COLORS, formatPercent, getMaroonShade } from './chart-theme';
import {
  ChartMetricPill,
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

interface TreemapDatum {
  readonly [key: string]: string | number | boolean | undefined;
  readonly name: string;
  readonly entityName: string;
  readonly size: number;
  readonly unfinishedTasks: number;
  readonly normalCount: number;
  readonly urgentCount: number;
  readonly assignedCount: number;
  readonly inProgressCount: number;
  readonly underReviewCount: number;
  readonly reopenedCount: number;
  readonly isOthers: boolean;
  readonly shareLabel: string;
  readonly fill: string;
  readonly textColor: string;
}

const DEFAULT_MAX_TILES = 16;

function CustomTreemapNode(props: {
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly depth?: number;
  readonly name?: string;
  readonly unfinishedTasks?: number;
  readonly shareLabel?: string;
  readonly fill?: string;
  readonly textColor?: string;
  readonly isOthers?: boolean;
  readonly onSelectEntity?: (entityName: string) => void;
}) {
  const x = props.x ?? 0;
  const y = props.y ?? 0;
  const width = props.width ?? 0;
  const height = props.height ?? 0;
  const depth = props.depth ?? 0;

  if (depth !== 1 || width <= 4 || height <= 4) {
    return null;
  }

  const gap = 3;
  const rx = x + gap / 2;
  const ry = y + gap / 2;
  const rw = Math.max(0, width - gap);
  const rh = Math.max(0, height - gap);
  const clickable = Boolean(props.onSelectEntity && !props.isOthers);
  const showName = rw >= 56 && rh >= 32;
  const showCount = rw >= 36 && rh >= 22;
  const showPct = rw >= 84 && rh >= 52;
  const labelText = props.name ?? '';
  const maxChars = Math.max(4, Math.floor((rw - 12) / 7));
  const clippedName =
    labelText.length > maxChars
      ? `${labelText.slice(0, maxChars - 1)}…`
      : labelText;

  return (
    <g
      onClick={
        clickable && props.name
          ? () => props.onSelectEntity?.(props.name as string)
          : undefined
      }
      style={{ cursor: clickable ? 'pointer' : 'default' }}
    >
      <rect
        x={rx}
        y={ry}
        width={rw}
        height={rh}
        rx={4}
        ry={4}
        fill={props.fill ?? CHART_COLORS.primaryMaroon}
        stroke="#FFFFFF"
        strokeWidth={1.5}
      />
      {showName ? (
        <text
          x={rx + 8}
          y={ry + 18}
          fill={props.textColor ?? '#FFFFFF'}
          fontSize={11}
          fontWeight={600}
        >
          {clippedName}
        </text>
      ) : null}
      {showCount ? (
        <text
          x={rx + 8}
          y={showName ? ry + 34 : ry + rh / 2 + 4}
          fill={props.textColor ?? '#FFFFFF'}
          fontSize={12}
          fontWeight={700}
        >
          {props.unfinishedTasks ?? 0}
          {showPct && props.shareLabel ? ` (${props.shareLabel})` : ''}
        </text>
      ) : null}
    </g>
  );
}

export function EntityDistributionTreemap({
  data,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectEntity,
}: {
  readonly data?: DashboardEntities;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onSelectEntity?: (entityName: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);

  const { nodes, totalActiveTasks, entityCount, hasOverflow } = useMemo(() => {
    const activeEntities = (data?.items ?? [])
      .filter((item) => item.unfinishedTasks > 0)
      .slice()
      .sort((a, b) => {
        if (b.unfinishedTasks !== a.unfinishedTasks) {
          return b.unfinishedTasks - a.unfinishedTasks;
        }
        return a.entityName.localeCompare(b.entityName);
      });

    const total = activeEntities.reduce(
      (sum, item) => sum + item.unfinishedTasks,
      0,
    );
    const maxCount = activeEntities[0]?.unfinishedTasks ?? 1;

    const overflow = activeEntities.length > DEFAULT_MAX_TILES;
    const visibleSlice =
      showAll || !overflow
        ? activeEntities
        : activeEntities.slice(0, DEFAULT_MAX_TILES - 1);
    const hiddenSlice =
      showAll || !overflow ? [] : activeEntities.slice(DEFAULT_MAX_TILES - 1);

    const mapped: TreemapDatum[] = visibleSlice.map((item) => {
      const ratio = maxCount > 0 ? item.unfinishedTasks / maxCount : 0;
      const { fill, textColor } = getMaroonShade(ratio);
      const urgentCount = item.urgentCount;
      const normalCount =
        item.normalCount ?? Math.max(0, item.unfinishedTasks - urgentCount);
      return {
        name: item.entityName,
        entityName: item.entityName,
        size: item.unfinishedTasks,
        unfinishedTasks: item.unfinishedTasks,
        normalCount,
        urgentCount,
        assignedCount: item.assignedCount ?? 0,
        inProgressCount: item.inProgressCount ?? 0,
        underReviewCount: item.underReviewCount ?? 0,
        reopenedCount: item.reopenedCount ?? 0,
        isOthers: false,
        shareLabel: formatPercent(item.unfinishedTasks, total),
        fill,
        textColor,
      };
    });

    if (hiddenSlice.length > 0) {
      const othersAgg = hiddenSlice.reduce(
        (acc, item) => {
          const urgent = item.urgentCount;
          const normal =
            item.normalCount ?? Math.max(0, item.unfinishedTasks - urgent);
          return {
            unfinishedTasks: acc.unfinishedTasks + item.unfinishedTasks,
            normalCount: acc.normalCount + normal,
            urgentCount: acc.urgentCount + urgent,
            assignedCount: acc.assignedCount + (item.assignedCount ?? 0),
            inProgressCount: acc.inProgressCount + (item.inProgressCount ?? 0),
            underReviewCount:
              acc.underReviewCount + (item.underReviewCount ?? 0),
            reopenedCount: acc.reopenedCount + (item.reopenedCount ?? 0),
          };
        },
        {
          unfinishedTasks: 0,
          normalCount: 0,
          urgentCount: 0,
          assignedCount: 0,
          inProgressCount: 0,
          underReviewCount: 0,
          reopenedCount: 0,
        },
      );
      mapped.push({
        name: `Others (${hiddenSlice.length} entities)`,
        entityName: `Aggregated remainder (${hiddenSlice.length} entities)`,
        size: othersAgg.unfinishedTasks,
        unfinishedTasks: othersAgg.unfinishedTasks,
        normalCount: othersAgg.normalCount,
        urgentCount: othersAgg.urgentCount,
        assignedCount: othersAgg.assignedCount,
        inProgressCount: othersAgg.inProgressCount,
        underReviewCount: othersAgg.underReviewCount,
        reopenedCount: othersAgg.reopenedCount,
        isOthers: true,
        shareLabel: formatPercent(othersAgg.unfinishedTasks, total),
        fill: CHART_COLORS.paleMaroon,
        textColor: '#1A1C1E',
      });
    }

    return {
      nodes: mapped,
      totalActiveTasks: total,
      entityCount: activeEntities.length,
      hasOverflow: overflow,
    };
  }, [data?.items, showAll]);

  return (
    <DashboardChartCard
      title="Entity-wise Task Distribution"
      subtitle="Normalized Entity Name (active tasks)"
      isRefreshing={isFetching && !isLoading}
      headerActions={
        hasOverflow ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? `Top ${DEFAULT_MAX_TILES - 1}`
              : `Show All (${entityCount})`}
          </Button>
        ) : undefined
      }
      metrics={
        !isLoading && !error ? (
          <>
            <ChartMetricPill
              label="Active Tasks"
              value={totalActiveTasks}
              highlight
            />
            <ChartMetricPill label="Entities" value={entityCount} />
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[175px] lg:h-[clamp(124px,16dvh,180px)]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load entity distribution"
          message={error.message}
          onRetry={onRetry}
        />
      ) : nodes.length === 0 ? (
        <DashboardChartEmptyState
          title="No active entity records"
          description="Active tasks grouped by Entity Name will populate this treemap."
          minHeightClass="min-h-[145px]"
        />
      ) : (
        <div className="h-[175px] w-full lg:h-[clamp(124px,16dvh,180px)]">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 480, height: 280 }}
          >
            <Treemap
              data={nodes}
              dataKey="size"
              aspectRatio={4 / 3}
              isAnimationActive={false}
              content={<CustomTreemapNode onSelectEntity={onSelectEntity} />}
            >
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0]!.payload as TreemapDatum;
                  return (
                    <DashboardChartTooltip
                      title={item.entityName}
                      subtitle={
                        item.isOthers
                          ? 'Display grouping only — expand to inspect individual entities.'
                          : undefined
                      }
                      rows={[
                        {
                          label: 'Total Active Tasks',
                          value: `${item.unfinishedTasks} (${item.shareLabel})`,
                          swatchColor: item.fill,
                        },
                        {
                          label: 'Normal',
                          value: item.normalCount,
                          swatchColor: CHART_COLORS.normalSlate,
                        },
                        {
                          label: 'Urgent',
                          value: item.urgentCount,
                          swatchColor: CHART_COLORS.primaryMaroon,
                        },
                        {
                          label: 'Assigned',
                          value: item.assignedCount,
                          swatchColor: CHART_COLORS.status.ASSIGNED,
                        },
                        {
                          label: 'In Progress',
                          value: item.inProgressCount,
                          swatchColor: CHART_COLORS.status.IN_PROGRESS,
                        },
                        {
                          label: 'Under Review',
                          value: item.underReviewCount,
                          swatchColor: CHART_COLORS.status.UNDER_REVIEW,
                        },
                        {
                          label: 'Reopened',
                          value: item.reopenedCount,
                          swatchColor: CHART_COLORS.status.REOPENED,
                        },
                      ]}
                    />
                  );
                }}
              />
            </Treemap>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardChartCard>
  );
}
