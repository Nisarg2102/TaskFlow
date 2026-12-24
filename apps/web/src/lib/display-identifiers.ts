// Format only business identifiers. Routes and API payloads use their original IDs.
export function displayIdentifier(value: string): string {
  return value.replace(/^(?:TASK|REQ)-0*(\d+)$/, '#$1');
}

export function displayIdentifiersInSummary(summary: string): string {
  return summary.replace(
    /\b(TASK|REQ)-0*(\d+)\b/g,
    (_, kind, sequence) =>
      (kind === 'TASK' ? 'Task #' : 'Request #') + sequence,
  );
}

export function identifierSearch(value: string, kind: 'TASK' | 'REQ'): string {
  const match = /^#(\d+)$/.exec(value.trim());
  return match ? kind + '-' + match[1].padStart(6, '0') : value;
}
