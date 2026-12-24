import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';

function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, entryValue]) => [key, canonicalize(entryValue)]);
  return Object.fromEntries(entries);
}

/**
 * Generates deterministic SHA-256 request fingerprints from canonical validated payloads.
 */
@Injectable()
export class RequestFingerprintService {
  computeFingerprint(operation: string, canonicalPayload: unknown): string {
    const serialized = JSON.stringify({
      operation,
      payload: canonicalize(canonicalPayload),
    });
    return createHash('sha256').update(serialized, 'utf8').digest('hex');
  }
}
