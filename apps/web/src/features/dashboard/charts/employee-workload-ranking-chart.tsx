'use client';

import type { WorkloadItem } from '@tasky/contracts';
import { useMemo, useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { CHART_COLORS } from './chart-theme';
import {
  DashboardChartCard,
  DashboardChartEmptyState,
  DashboardChartErrorState,
  DashboardChartSkeleton,
  DashboardChartTooltip,
} from './dashboard-chart-chrome';

const DEFAULT_VISIBLE_ROWS = 10;

export function EmployeeWorkloadRankingChart({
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
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sortedAndFiltered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = term
      ? items.filter(
          (i) =>
            i.fullName.toLowerCase().includes(term) ||
            i.role.toLowerCase().includes(term),
        )
      : items;

    return filtered.slice().sort((a, b) => {
      if (a.unfinishedTasks !== b.unfinishedTasks) {
        return sortOrder === 'DESC'
          ? b.unfinishedTasks - a.unfinishedTasks
          : a.unfinishedTasks - b.unfinishedTasks;
      }
      return a.fullName.localeCompare(b.fullName);
    });
  }, [items, search, sortOrder]);

  const visibleRows =
    showAll || sortedAndFiltered.length <= DEFAULT_VISIBLE_ROWS
      ? sortedAndFiltered
      : sortedAndFiltered.slice(0, DEFAULT_VISIBLE_ROWS);

  const maxCount = Math.max(1, ...items.map((i) => i.unfinishedTasks));
  const ticks = useMemo(() => {
    const step = Math.max(1, Math.ceil(maxCount / 4));
    const vals: number[] = [0];
    for (let v = step; v < maxCount; v += step) {
      vals.push(v);
    }
    if (vals[vals.length - 1] !== maxCount) {
      vals.push(maxCount);
    }
    return vals;
  }, [maxCount]);

  const hoveredItem = hoveredId
    ? visibleRows.find((r) => r.employeeId === hoveredId)
    : undefined;

  return (
    <DashboardChartCard
      title="Employee Workload Ranking"
      subtitle="Authorized active assignment ranking (zero-workload employees included)."
      isRefreshing={isFetching && !isLoading}
      headerActions={
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setSortOrder((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))
            }
          >
            {sortOrder === 'DESC' ? 'Highest First' : 'Lowest First'}
          </Button>
          {sortedAndFiltered.length > DEFAULT_VISIBLE_ROWS ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll
                ? `Top ${DEFAULT_VISIBLE_ROWS}`
                : `Show All (${sortedAndFiltered.length})`}
            </Button>
          ) : null}
        </div>
      }
      footer={
        items.length > 0
          ? 'Click any row to open the employee active task list.'
          : undefined
      }
    >
      {isLoading ? (
        <DashboardChartSkeleton heightClass="h-[310px]" />
      ) : error ? (
        <DashboardChartErrorState
          title="Could not load workload ranking"
          message={error.message}
          onRetry={onRetry}
        />
      ) : items.length === 0 ? (
        <DashboardChartEmptyState
          title="No employee workload data"
          description="Authorized employees appear in this ranking."
          minHeightClass="min-h-[280px]"
        />
      ) : (
        <div className="relative flex flex-col gap-3">
          {items.length > 8 ? (
            <Input
              label="Search workload ranking"
              hideLabel
              type="search"
              placeholder="Search employee name or role…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          ) : null}

          {visibleRows.length === 0 ? (
            <DashboardChartEmptyState
              title="No matching employees"
              description="Clear the employee search filter to view all authorized records."
              minHeightClass="min-h-[180px]"
            />
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3 text-[11px] text-[#64748b]">
                <div className="w-32 shrink-0 sm:w-40">Employee</div>
                <div className="relative flex flex-1 justify-between">
                  {ticks.map((t) => (
                    <span key={t} className="tabular-nums">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="w-10 shrink-0 text-right">Tasks</div>
                <div className="w-16 shrink-0 text-right">Action</div>
              </div>

              <ul
                style={{ scrollbarGutter: 'stable' }}
                className="flex flex-col gap-1 overflow-y-auto overscroll-contain pr-1 lg:max-h-[clamp(210px,39dvh,360px)]"
              >
                {visibleRows.map((emp) => {
                  const pct =
                    maxCount > 0 ? (emp.unfinishedTasks / maxCount) * 100 : 0;
                  const isHovered = hoveredId === emp.employeeId;
                  return (
                    <li
                      key={emp.employeeId}
                      className={`flex items-center gap-2 rounded-[4px] px-1.5 py-1 transition-colors ${
                        isHovered ? 'bg-red-50/50' : 'hover:bg-[#f9f9f9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onInspectEmployee(emp.employeeId)}
                        onMouseEnter={() => setHoveredId(emp.employeeId)}
                        onMouseLeave={() => setHoveredId(null)}
                        onFocus={() => setHoveredId(emp.employeeId)}
                        onBlur={() => setHoveredId(null)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-0.5 text-left"
                      >
                        <div className="flex w-32 shrink-0 items-center gap-1.5 sm:w-40">
                          <span className="truncate text-xs font-medium text-[#1a1c1e]">
                            {emp.fullName}
                          </span>
                        </div>

                        <div className="relative flex h-5 flex-1 items-center">
                          <div
                            aria-hidden="true"
                            className="h-[2px] w-full bg-[#e2e8f0]"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute left-0 h-[3px] rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: CHART_COLORS.mediumMaroon,
                            }}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white shadow-xs transition-all"
                            style={{
                              left: `${Math.max(2, Math.min(98, pct))}%`,
                              backgroundColor:
                                emp.unfinishedTasks > 0
                                  ? CHART_COLORS.primaryMaroon
                                  : CHART_COLORS.normalSlate,
                            }}
                          />
                        </div>

                        <div className="w-10 shrink-0 text-right text-xs font-bold text-[#1a1c1e] tabular-nums">
                          {emp.unfinishedTasks}
                        </div>
                      </button>

                      <Button
                        variant="outline"
                        size="sm"
                        title={`Inspect ${emp.fullName}`}
                        onClick={() => onInspectEmployee(emp.employeeId)}
                      >
                        Inspect
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {hoveredItem ? (
            <div className="pointer-events-none absolute right-2 top-10 z-20">
              <DashboardChartTooltip
                title={hoveredItem.fullName}
                subtitle={`Role: ${hoveredItem.role}`}
                rows={[
                  {
                    label: 'Active Assignments',
                    value: hoveredItem.unfinishedTasks,
                    swatchColor: CHART_COLORS.primaryMaroon,
                  },
                  { label: 'Assigned', value: hoveredItem.assigned },
                  { label: 'In Progress', value: hoveredItem.inProgress },
                  { label: 'Under Review', value: hoveredItem.underReview },
                  { label: 'Reopened', value: hoveredItem.reopened },
                  {
                    label: 'Normal',
                    value: Math.max(
                      0,
                      hoveredItem.unfinishedTasks -
                        hoveredItem.urgentUnfinished,
                    ),
                  },
                  { label: 'Urgent', value: hoveredItem.urgentUnfinished },
                ]}
              />
            </div>
          ) : null}
        </div>
      )}
    </DashboardChartCard>
  );
}
