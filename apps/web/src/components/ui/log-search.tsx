'use client';

import { type ReactNode, useId } from 'react';
import { Button } from './button';

export function LogSearch({
  filterLabel = 'Task Log filters',
  placeholder = 'Search ID, title, or entity…',
  label,
  value,
  onSearch,
  filtered,
  reset,
  children,
}: {
  filterLabel?: string;
  placeholder?: string;
  label: string;
  value: string;
  onSearch: (value: string) => void;
  filtered: boolean;
  reset: () => void;
  children: ReactNode;
}) {
  const filterId = useId();
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <input
          aria-label={label}
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onSearch(event.target.value)}
          className="min-w-0 w-full max-w-sm rounded-lg bg-slate-100 px-2 py-2 text-sm"
        />
        <button
          type="button"
          popoverTarget={filterId}
          className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold text-[#800020]"
        >
          Filters{filtered ? ' •' : ''}
        </button>
      </div>
      <section
        id={filterId}
        aria-label={filterLabel}
        popover="auto"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(94vw,780px)] overflow-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/15"
      >
        <h2 className="mb-4 text-lg font-semibold">Filters</h2>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>
        <div className="mt-5 flex justify-between border-t border-slate-200 pt-4">
          <Button type="button" variant="outline" onClick={reset}>
            Reset Filters
          </Button>
          <button
            type="button"
            popoverTarget={filterId}
            popoverTargetAction="hide"
            className="rounded-lg bg-[#800020] px-4 py-2 text-sm font-semibold text-white"
          >
            Done
          </button>
        </div>
      </section>
    </div>
  );
}
