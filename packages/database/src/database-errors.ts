export type DatabaseErrorCategory =
  | 'UNIQUE_VIOLATION'
  | 'FOREIGN_KEY_VIOLATION'
  | 'CHECK_VIOLATION'
  | 'NOT_NULL_VIOLATION'
  | 'SERIALIZATION_FAILURE'
  | 'DEADLOCK_DETECTED'
  | 'LOCK_UNAVAILABLE'
  | 'QUERY_TIMEOUT'
  | 'RECORD_NOT_FOUND'
  | 'INSUFFICIENT_PRIVILEGE'
  | 'UNKNOWN_DATABASE_ERROR';

export interface ClassifiedDatabaseError {
  readonly category: DatabaseErrorCategory;
  readonly retryable: boolean;
  readonly sqlState?: string;
  readonly constraintName?: string;
}

const SQLSTATE_MAP: Record<
  string,
  { category: DatabaseErrorCategory; retryable: boolean }
> = {
  '23505': { category: 'UNIQUE_VIOLATION', retryable: false },
  '23503': { category: 'FOREIGN_KEY_VIOLATION', retryable: false },
  '23514': { category: 'CHECK_VIOLATION', retryable: false },
  '23502': { category: 'NOT_NULL_VIOLATION', retryable: false },
  '40001': { category: 'SERIALIZATION_FAILURE', retryable: true },
  '40P01': { category: 'DEADLOCK_DETECTED', retryable: true },
  '55P03': { category: 'LOCK_UNAVAILABLE', retryable: true },
  '57014': { category: 'QUERY_TIMEOUT', retryable: false },
  '42501': { category: 'INSUFFICIENT_PRIVILEGE', retryable: false },
};

const PRISMA_CODE_MAP: Record<
  string,
  { category: DatabaseErrorCategory; retryable: boolean }
> = {
  P2002: { category: 'UNIQUE_VIOLATION', retryable: false },
  P2003: { category: 'FOREIGN_KEY_VIOLATION', retryable: false },
  P2025: { category: 'RECORD_NOT_FOUND', retryable: false },
  P2034: { category: 'SERIALIZATION_FAILURE', retryable: true },
};

function extractDriverFields(error: unknown): {
  code?: string;
  sqlState?: string;
  constraint?: string;
} {
  if (!error || typeof error !== 'object') return {};
  const record = error as Record<string, unknown>;
  const code = typeof record.code === 'string' ? record.code : undefined;
  const meta =
    record.meta && typeof record.meta === 'object'
      ? (record.meta as Record<string, unknown>)
      : undefined;
  const driverError =
    meta?.driverAdapterError && typeof meta.driverAdapterError === 'object'
      ? (meta.driverAdapterError as Record<string, unknown>)
      : undefined;
  const cause =
    driverError?.cause && typeof driverError.cause === 'object'
      ? (driverError.cause as Record<string, unknown>)
      : record.cause && typeof record.cause === 'object'
        ? (record.cause as Record<string, unknown>)
        : undefined;

  // Prisma raw-query errors may wrap the PostgreSQL SQLSTATE under
  // meta.code or the adapter's originalCode instead of the top-level P-code.
  const sqlState = [
    record.sqlState,
    cause?.originalCode,
    cause?.code,
    meta?.code,
    code,
  ].find(
    (value): value is string =>
      typeof value === 'string' &&
      /^[0-9A-Z]{5}$/.test(value) &&
      !/^P[0-9]{4}$/.test(value),
  );
  const constraint =
    typeof record.constraint === 'string'
      ? record.constraint
      : typeof cause?.constraint === 'string'
        ? cause.constraint
        : undefined;

  return { code, sqlState, constraint };
}

/**
 * Classifies PostgreSQL and Prisma errors without leaking raw SQL, table names, or parameters.
 */
export function classifyDatabaseError(error: unknown): ClassifiedDatabaseError {
  const { code, sqlState, constraint } = extractDriverFields(error);
  if (sqlState && SQLSTATE_MAP[sqlState]) {
    const mapped = SQLSTATE_MAP[sqlState];
    return {
      category: mapped.category,
      retryable: mapped.retryable,
      sqlState,
      constraintName: constraint,
    };
  }
  if (code && PRISMA_CODE_MAP[code]) {
    const mapped = PRISMA_CODE_MAP[code];
    return {
      category: mapped.category,
      retryable: mapped.retryable,
      sqlState,
      constraintName: constraint,
    };
  }
  return {
    category: 'UNKNOWN_DATABASE_ERROR',
    retryable: false,
    sqlState,
    constraintName: constraint,
  };
}

export function isTransientDatabaseError(error: unknown): boolean {
  return classifyDatabaseError(error).retryable;
}
