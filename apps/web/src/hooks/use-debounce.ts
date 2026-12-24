'use client';

import { POLLING_INTERVALS_MS } from '@tasky/config';
import { useEffect, useState } from 'react';

export function useDebounce<T>(
  value: T,
  delayMs: number = POLLING_INTERVALS_MS.searchDebounce,
): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
