import { describe, expect, it } from 'vitest';
import {
  approveRegistrationRequestSchema,
  changePasswordRequestSchema,
  googleRegistrationCompleteRequestSchema,
  initiateEmployeeEmailChangeRequestSchema,
  localRegistrationRequestSchema,
  loginRequestSchema,
  rejectRegistrationRequestSchema,
  updateEmployeeNameRequestSchema,
} from './index';

describe('BATCH-02 shared contracts', () => {
  it('enforces strict role and field allowlists on registration contracts', () => {
    expect(() =>
      localRegistrationRequestSchema.parse({
        fullName: 'Alice',
        email: 'Alice@Example.com',
        password: 'a-very-long-passphrase-123',
        requestedRole: 'ADMIN',
      }),
    ).toThrow();

    expect(() =>
      localRegistrationRequestSchema.parse({
        fullName: 'Alice',
        email: 'Alice@Example.com',
        password: 'a-very-long-passphrase-123',
        requestedRole: 'MEMBER',
        department: 'Finance',
      }),
    ).toThrow();

    const parsed = localRegistrationRequestSchema.parse({
      fullName: '  Alice   Sharma ',
      email: 'ALICE@Example.com ',
      password: 'a-very-long-passphrase-123',
      requestedRole: 'HOD',
    });
    expect(parsed.fullName).toBe('Alice   Sharma');
    expect(parsed.email).toBe('alice@example.com');
  });

  it('rejects unknown fields on google registration, login, and review contracts', () => {
    expect(() =>
      googleRegistrationCompleteRequestSchema.parse({
        fullName: 'Bob',
        requestedRole: 'HEAD',
      }),
    ).toThrow();

    expect(() =>
      loginRequestSchema.parse({
        email: 'bob@example.com',
        password: 'short-legacy-password',
      }),
    ).not.toThrow();

    expect(() =>
      approveRegistrationRequestSchema.parse({
        expectedVersion: '1',
        requestedRole: 'HOD',
      }),
    ).toThrow();

    const emptyRejection = rejectRegistrationRequestSchema.parse({
      expectedVersion: 2,
    });
    expect(emptyRejection.expectedVersion).toBe(2);
    expect(emptyRejection.reason).toBeUndefined();
  });

  it('validates password changes and employee management requests', () => {
    expect(() =>
      changePasswordRequestSchema.parse({
        challengeId: '0195f000-0000-7000-8000-000000000012',
        confirmNewPassword: 'short7!',
        newPassword: 'short7!',
      }),
    ).toThrow();

    const nameUpdate = updateEmployeeNameRequestSchema.parse({
      fullName: '  Priya Nair  ',
      expectedVersion: '4',
    });
    expect(nameUpdate).toEqual({ fullName: 'Priya Nair', expectedVersion: 4 });

    const emailChange = initiateEmployeeEmailChangeRequestSchema.parse({
      newEmail: 'NEW.USER@Company.IN',
      expectedVersion: '5',
    });
    expect(emailChange.newEmail).toBe('new.user@company.in');
  });
});
