export type ReadableIdentifierKind = 'TASK' | 'REQ';

const READABLE_IDENTIFIER_REGEX = /^(TASK|REQ)-([0-9]{6,})$/;

/** Formats an already allocated sequence value; allocation and recovery remain database responsibilities. */
export function formatReadableIdentifier(
  kind: ReadableIdentifierKind,
  sequence: bigint,
): string {
  if (sequence < 1n) throw new RangeError('Sequence must be positive');
  return `${kind}-${sequence.toString().padStart(6, '0')}`;
}

/** Validates syntactic format of a readable identifier without confirming existence. */
export function isValidReadableIdentifier(
  value: string,
  expectedKind?: ReadableIdentifierKind,
): boolean {
  const match = READABLE_IDENTIFIER_REGEX.exec(value);
  if (!match) return false;
  if (expectedKind && match[1] !== expectedKind) return false;
  return BigInt(match[2]) >= 1n;
}
