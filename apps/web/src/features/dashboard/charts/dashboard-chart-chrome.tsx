'use client';

import type { ReactNode } from 'react';
import { ErrorState } from '../../../components/feedback/error-state';
import { Button } from '../../../components/ui/button';

export function ChartMetricPill({
  label,
  value,
  highlight = false,
}: {
  readonly label: string;
  readonly value: string | number;
  readonly highlight?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] px-2 py-0.5 text-[11px]">
      <span className="text-[#64748b]">{label}:</span>
      <span
        className={`font-semibold tabular-nums ${
          highlight ? 'text-[#800020]' : 'text-[#1a1c1e]'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function DashboardChartSkeleton({
  heightClass = 'h-[240px]',
}: {
  readonly heightClass?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Loading chart"
      className={`flex ${heightClass} w-full flex-col justify-between rounded-[4px] border border-[#f1f5f9] bg-[#f9f9f9] p-4`}
    >
      <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
      <div className="my-auto flex items-end gap-2 px-2">
        <div className="h-14 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-16 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-28 w-full animate-pulse rounded bg-slate-200" />
      </div>
      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
    </div>
  );
}

export function DashboardChartEmptyState({
  title,
  description,
  minHeightClass = 'min-h-[200px]',
}: {
  readonly title: string;
  readonly description: string;
  readonly minHeightClass?: string;
}) {
  return (
    <div
      className={`flex ${minHeightClass} w-full flex-col items-center justify-center rounded-[4px] border border-dashed border-[#cbd5e1] bg-[#f9f9f9] px-4 py-6 text-center`}
    >
      <p className="text-sm font-semibold text-[#1a1c1e]">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-[#64748b]">{description}</p>
    </div>
  );
}

export function DashboardChartErrorState({
  title = 'Unable to load chart',
  message,
  onRetry,
}: {
  readonly title?: string;
  readonly message: string;
  readonly onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 py-2">
      <ErrorState title={title} message={message} />
      {onRetry ? (
        <div>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry chart
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardChartTooltip({
  title,
  subtitle,
  rows,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly rows: ReadonlyArray<{
    readonly label: string;
    readonly value: string | number;
    readonly swatchColor?: string;
  }>;
}) {
  return (
    <div className="min-w-[180px] rounded-[4px] border border-[#e2e2e2] bg-white p-3 text-xs shadow-md">
      <div className="font-semibold text-[#1a1c1e]">{title}</div>
      {subtitle ? (
        <div className="mt-0.5 text-[11px] text-[#64748b]">{subtitle}</div>
      ) : null}
      <dl className="mt-2 flex flex-col gap-1 border-t border-[#f1f5f9] pt-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4"
          >
            <dt className="flex items-center gap-1.5 text-[#64748b]">
              {row.swatchColor ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: row.swatchColor }}
                />
              ) : null}
              <span>{row.label}</span>
            </dt>
            <dd className="font-semibold text-[#1a1c1e] tabular-nums">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DashboardChartCard({
  title,
  subtitle,
  headerActions,
  metrics,
  footer,
  isRefreshing = false,
  children,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly headerActions?: ReactNode;
  readonly metrics?: ReactNode;
  readonly footer?: ReactNode;
  readonly isRefreshing?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex h-full min-w-0 flex-col justify-between gap-1.5 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(26,28,30,0.04)]"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-[140px] flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#1a1c1e]">{title}</h2>
              {isRefreshing ? (
                <span className="text-[11px] font-medium text-[#64748b]">
                  Syncing…
                </span>
              ) : null}
            </div>
            {subtitle ? (
              <p className="mt-0.5 text-[11px] leading-snug text-[#64748b]">
                {subtitle}
              </p>
            ) : null}
          </div>
          {headerActions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {headerActions}
            </div>
          ) : null}
        </div>
        {metrics ? (
          <div className="flex flex-wrap items-center gap-1.5">{metrics}</div>
        ) : null}
      </div>

      <figure className="min-w-0 flex-1">{children}</figure>

      {footer ? (
        <div className="border-t border-[#f1f5f9] pt-1.5 text-[11px] text-[#64748b]">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
