import { describe, expect, it } from 'vitest';
import { transferableStatus, transferRoles } from './transfer-policy';

describe('CR-003 transfer authority', () => {
  it.each([
    ['ADMIN', []],
    ['HEAD', ['HOD', 'MEMBER']],
    ['HOD', ['HEAD', 'HOD', 'MEMBER']],
    ['MEMBER', ['MEMBER']],
    [null, []],
    [undefined, []],
  ] as const)('limits destinations for %s', (sender, allowed) => {
    expect(transferRoles(sender)).toEqual(allowed);
  });

  it.each([
    ['ASSIGNED', true],
    ['IN_PROGRESS', true],
    ['REOPENED', true],
    ['UNDER_REVIEW', false],
    ['COMPLETED', false],
    ['UNKNOWN', false],
  ] as const)('checks status %s', (status, allowed) => {
    expect(transferableStatus(status)).toBe(allowed);
  });
});
