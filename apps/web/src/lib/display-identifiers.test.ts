import { describe, expect, it } from 'vitest';
import {
  displayIdentifier,
  displayIdentifiersInSummary,
  identifierSearch,
} from './display-identifiers';

describe('visible task and request numbers', () => {
  it('removes padding without rounding large numbers', () => {
    expect(displayIdentifier('TASK-000002')).toBe('#2');
    expect(displayIdentifier('REQ-000001')).toBe('#1');
    expect(displayIdentifier('TASK-9007199254740993')).toBe(
      '#9007199254740993',
    );
  });
  it('preserves both kinds in notification text', () => {
    expect(displayIdentifiersInSummary('REQ-000021 and TASK-000014')).toBe(
      'Request #21 and Task #14',
    );
  });
  it('accepts short numbers, canonical IDs and ordinary searches', () => {
    expect(identifierSearch('#2', 'TASK')).toBe('TASK-000002');
    expect(identifierSearch('#21', 'REQ')).toBe('REQ-000021');
    expect(identifierSearch('REQ-000021', 'REQ')).toBe('REQ-000021');
    expect(identifierSearch('Acme', 'TASK')).toBe('Acme');
  });
});
