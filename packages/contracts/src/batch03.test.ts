import { describe, expect, it } from 'vitest';
import {
  acceptCompletionRequestSchema,
  activeTaskListQuerySchema,
  createPrivateQueryRequestSchema,
  rejectCompletionRequestSchema,
  submitCompletionRequestSchema,
  updateTaskRequestSchema,
} from './index';

describe('BATCH-03 task, completion, and query contracts', () => {
  it('validates active task queries and normalizes entityName on task edits', () => {
    const query = activeTaskListQuerySchema.parse({
      status: 'IN_PROGRESS',
      ownership: 'MANAGED_BY_ME',
      entityName: '  acme   corp ',
    });
    expect(query.entityName).toBe('ACME CORP');
    expect(query.view).toBe('active');

    expect(() =>
      activeTaskListQuerySchema.parse({
        status: 'COMPLETED',
      }),
    ).toThrow();

    expect(() =>
      updateTaskRequestSchema.parse({
        expectedVersion: '1',
        companyName: 'Rejected legacy field',
      }),
    ).toThrow();

    const edit = updateTaskRequestSchema.parse({
      entityName: '  bharat  logistics ',
      expectedVersion: '2',
    });
    expect(edit.entityName).toBe('BHARAT LOGISTICS');
    expect(edit.expectedVersion).toBe(2);
  });

  it('validates completion submission, accept, reject, and private query payloads', () => {
    expect(() =>
      submitCompletionRequestSchema.parse({
        remarks: '   ',
        expectedVersion: 1,
      }),
    ).toThrow();

    const accept = acceptCompletionRequestSchema.parse({
      expectedTaskVersion: '3',
      expectedSubmissionVersion: '1',
    });
    expect(accept.expectedTaskVersion).toBe(3);

    expect(() =>
      rejectCompletionRequestSchema.parse({
        instructions: '',
        expectedTaskVersion: 3,
        expectedSubmissionVersion: 1,
      }),
    ).toThrow();

    const query = createPrivateQueryRequestSchema.parse({
      message: 'Please attach invoice date clarification.',
      expectedTaskVersion: '2',
    });
    expect(query.expectedTaskVersion).toBe(2);
  });
});
