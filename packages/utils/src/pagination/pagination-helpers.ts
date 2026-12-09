export interface OffsetPaginationMeta {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
}

/** Computes consistent offset pagination metadata from already authorized totals. */
export function calculateOffsetPaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number,
): OffsetPaginationMeta {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError('Page must be an integer >= 1');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError('Page size must be an integer >= 1');
  }
  if (!Number.isInteger(totalItems) || totalItems < 0) {
    throw new RangeError('Total items must be an integer >= 0');
  }
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: totalPages > 0 && page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}
