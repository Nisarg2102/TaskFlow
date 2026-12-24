import 'reflect-metadata';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { Reflector } from '@nestjs/core';
import { CsrfGuard } from '../src/common/guards/csrf.guard';
import { CsrfValidationError } from '../src/common/errors';

describe('CSRF token comparisons', () => {
  const guard = new CsrfGuard(new Reflector());
  function validate(token: string) {
    return guard.canActivate(
      new ExecutionContextHost([
        {
          method: 'POST',
          actor: { csrfSecretToken: 'abcd' },
          headers: { 'x-csrf-token': token },
        },
      ]),
    );
  }

  it('accepts the exact token', () => {
    expect(validate('abcd')).toBe(true);
  });

  it.each(['', 'abc', 'abce', 'abcé'])(
    'rejects mismatches consistently, case %#',
    (token) => {
      expect(() => validate(token)).toThrow(CsrfValidationError);
    },
  );
});
