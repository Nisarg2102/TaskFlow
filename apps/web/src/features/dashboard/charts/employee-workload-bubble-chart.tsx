'use client';

import type { WorkloadItem } from '@tasky/contracts';
import { useMemo, useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { packWorkloadBubbles, type PackedBubbleNode } from './chart-theme';
import {
  ChartMetricPill,
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

const DEFAULT_BUBBLE_LIMIT = 25;

export function EmployeeWorkloadBubbleChart({
  items,
  isLoading,
  isFetching,
  error,
  onRetry,
  onInspectEmployee,
}: {
  readonly items: readonly WorkloadItem[];
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly error: Error | null;
  readonly onRetry: () => void;
  readonly onInspectEmployee: (employeeId: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const base = items.slice().sort((a, b) => {
      if (b.unfinishedTasks !== a.unfinishedTasks) {
        return b.unfinishedTasks - a.unfinishedTasks;
      }
      return a.fullName.localeCompare(b.fullName);
    });
    if (!term) return base;
    return base.filter(
      (i) =>
        i.fullName.toLowerCase().includes(term) ||
        i.role.toLowerCase().includes(term),
    );
  }, [items, search]);

  const activeItems = useMemo(
    () => filtered.filter((i) => i.unfinishedTasks > 0),
    [filtered],
  );
  const zeroItems = useMemo(
    () => filtered.filter((i) => i.unfinishedTasks === 0),
    [filtered],
  );

  const visibleActive =
    showAll || activeItems.length <= DEFAULT_BUBBLE_LIMIT
      ? activeItems
      : activeItems.slice(0, DEFAULT_BUBBLE_LIMIT);

  const bubbles: PackedBubbleNode[] = useMemo(
    () => packWorkloadBubbles(visibleActive, 520, 260),
    [visibleActive],
  );

  const totalEmployees = items.length;
  const totalAssignments = items.reduce((s, i) => s + i.unfinishedTasks, 0);
  const averageWorkload =
    totalEmployees > 0 ? (totalAssignments / totalEmployees).toFixed(1) : '0';

  const hoveredNode = hoveredId
    ? bubbles.find((b) => b.item.employeeId === hoveredId)
    : undefined;

  return (
    <DashboardChartCard
      title="Employee Workload"
      subtitle="Assigned active tasks per authorized employee (unfiltered; excludes unassigned tasks)."
      isRefreshing={isFetching && !isLoading}
      headerActions={
        activeItems.length > DEFAULT_BUBBLE_LIMIT ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? `Top ${DEFAULT_BUBBLE_LIMIT}`
              : `Show All (${activeItems.length})`}
          </Button>
        ) : undefined
      }
      metrics={
        !isLoading && !error ? (
          <>
            <ChartMetricPill label="Employees" value={totalEmployees} />
            <ChartMetricPill
              label="Active Assignments"
              value={totalAssignments}
              highlight
            />
            <ChartMetricPill label="Avg Workload" value={averageWorkload} />
          </>
        ) : undefined
      }
      footer={
        totalEmployees > 0
          ? 'Click any employee bubble or zero-workload badge to inspect assigned active tasks.'
          : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[310px]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load employee workload"
          message={error.message}
          onRetry={onRetry}
        />
      ) : items.length === 0 ? (
        <DashboardChartEmptyState
          title="No authorized employees"
          description="Employees within your workload visibility scope appear here."
          minHeightClass="min-h-[280px]"
        />
      ) : (
        <div className="flex flex-col gap-3">
          {items.length > 10 ? (
            <Input
              label="Search workload employees"
              hideLabel
              type="search"
              placeholder="Filter employees…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          ) : null}

          {bubbles.length === 0 ? (
            <DashboardChartEmptyState
              title="No active assignments"
              description={
                zeroItems.length > 0
                  ? `${zeroItems.length} authorized employee(s) currently have 0 active tasks.`
                  : 'No employees match the current filter.'
              }
              minHeightClass="min-h-[200px]"
            />
          ) : (
            <div className="relative w-full overflow-hidden rounded-[4px] border border-[#f1f5f9] bg-[#f9f9f9]">
              <svg
                viewBox="0 0 520 260"
                role="group"
                aria-label="Employee workload packed bubble visualization"
                className="block h-auto w-full max-h-[clamp(200px,36dvh,300px)]"
              >
                {bubbles.map((node) => {
                  const isHovered = hoveredId === node.item.employeeId;
                  const showName = node.r >= 26;
                  const showCount = node.r >= 15;
                  const firstName =
                    node.item.fullName.split(' ')[0] ?? node.item.fullName;
                  const maxChars = Math.max(
                    4,
                    Math.floor((node.r * 1.45) / 6.5),
                  );
                  const label =
                    firstName.length > maxChars
                      ? `${firstName.slice(0, maxChars - 1)}…`
                      : firstName;

                  return (
                    <g
                      key={node.item.employeeId}
                      onMouseEnter={() => setHoveredId(node.item.employeeId)}
                      onMouseLeave={() => setHoveredId(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.r}
                        fill={node.fill}
                        stroke={isHovered ? '#1a1c1e' : '#FFFFFF'}
                        strokeWidth={isHovered ? 2.5 : 1.5}
                        opacity={hoveredId && !isHovered ? 0.65 : 1}
                        tabIndex={0}
                        role="button"
                        aria-label={`${node.item.fullName} (${node.item.role}): ${node.item.unfinishedTasks} active tasks`}
                        onClick={() => onInspectEmployee(node.item.employeeId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onInspectEmployee(node.item.employeeId);
                          }
                        }}
                        onFocus={() => setHoveredId(node.item.employeeId)}
                        onBlur={() => setHoveredId(null)}
                      />
                      {showName ? (
                        <text
                          pointerEvents="none"
                          x={node.x}
                          y={node.y - 3}
                          textAnchor="middle"
                          fill={node.textColor}
                          fontSize={10.5}
                          fontWeight={600}
                        >
                          {label}
                        </text>
                      ) : null}
                      {showCount ? (
                        <text
                          pointerEvents="none"
                          x={node.x}
                          y={showName ? node.y + 12 : node.y + 4}
                          textAnchor="middle"
                          fill={node.textColor}
                          fontSize={showName ? 12 : 10.5}
                          fontWeight={700}
                        >
                          {node.item.unfinishedTasks}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>

              {hoveredNode ? (
                <div className="pointer-events-none absolute right-2 top-2 z-20">
                  <DashboardChartTooltip
                    title={hoveredNode.item.fullName}
                    subtitle={`Role: ${hoveredNode.item.role}`}
                    rows={[
                      {
                        label: 'Active Assignments',
                        value: hoveredNode.item.unfinishedTasks,
                        swatchColor: hoveredNode.fill,
                      },
                      { label: 'Assigned', value: hoveredNode.item.assigned },
                      {
                        label: 'In Progress',
                        value: hoveredNode.item.inProgress,
                      },
                      {
                        label: 'Under Review',
                        value: hoveredNode.item.underReview,
                      },
                      { label: 'Reopened', value: hoveredNode.item.reopened },
                      {
                        label: 'Normal',
                        value: Math.max(
                          0,
                          hoveredNode.item.unfinishedTasks -
                            hoveredNode.item.urgentUnfinished,
                        ),
                      },
                      {
                        label: 'Urgent',
                        value: hoveredNode.item.urgentUnfinished,
                      },
                    ]}
                  />
                </div>
              ) : null}
            </div>
          )}

          {zeroItems.length > 0 ? (
            <div className="max-h-[68px] overflow-y-auto overscroll-contain rounded-[4px] border border-[#e2e2e2] bg-white p-2">
              <div className="mb-1 text-[11px] font-medium text-[#64748b]">
                Zero Active Assignments ({zeroItems.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {zeroItems.slice(0, 12).map((emp) => (
                  <button
                    key={emp.employeeId}
                    type="button"
                    onClick={() => onInspectEmployee(emp.employeeId)}
                    className="cursor-pointer rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] px-2 py-0.5 text-[11px] font-medium text-[#1a1c1e] hover:border-[#800020]"
                  >
                    {emp.fullName} (0)
                  </button>
                ))}
                {zeroItems.length > 12 ? (
                  <span className="px-1.5 py-0.5 text-[11px] text-[#64748b]">
                    +{zeroItems.length - 12} more in ranking
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </DashboardChartCard>
  );
}
