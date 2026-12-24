'use client';

import {
  flexRender,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table';
import { useId } from 'react';
import { EmptyState } from '../feedback/empty-state';
import { LoadingState } from '../feedback/loading-state';
import { Button } from '../ui/button';

export const baseTableFeatures = tableFeatures({});
export type AppTableFeatures = typeof baseTableFeatures;
export type AppColumnDef<TData extends RowData> = ColumnDef<
  AppTableFeatures,
  TData
>;

export interface DataTablePaginationProps {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number | undefined;
  readonly onPageChange: (nextPage: number) => void;
}

export interface DataTableProps<TData extends RowData> {
  readonly caption: string;
  readonly data: TData[];
  readonly columns: AppColumnDef<TData>[];
  readonly loading?: boolean;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  readonly pagination?: DataTablePaginationProps;
}

export function DataTable<TData extends RowData>({
  caption,
  data,
  columns,
  loading = false,
  emptyTitle = 'No matching records',
  emptyDescription = 'Adjust your filters or check back when new entries arrive.',
  pagination,
}: DataTableProps<TData>) {
  const captionId = useId();
  const table = useTable<AppTableFeatures, TData>({
    features: baseTableFeatures,
    data,
    columns,
  });

  if (loading) {
    return <LoadingState label={`Loading ${caption.toLowerCase()}…`} />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="w-full overflow-x-auto rounded-[4px] border border-[#e2e2e2] bg-white"
      >
        <table className="w-full border-collapse text-left text-sm">
          <caption id={captionId} className="visually-hidden">
            {caption}
          </caption>
          <thead className="border-b border-[#e2e2e2] bg-[#f9f9f9] text-xs font-semibold uppercase tracking-wide text-[#64748b]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-4 py-3 whitespace-nowrap"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#e2e2e2] text-[#1a1c1e]">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/80">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-top">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#e2e2e2] bg-white px-4 py-2.5 text-sm">
          <span className="text-[#64748b]">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            {pagination.totalCount !== undefined &&
              ` (${pagination.totalCount} total)`}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
