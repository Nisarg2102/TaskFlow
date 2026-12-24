/** Normalize the task entity name per CR-001 and the historical task contract. */
export function normalizeEntityName(value: string): string {
  return value.trim().replace(/\s+/gu, ' ').toUpperCase();
}
