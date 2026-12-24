import { timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { IncomingMessage } from 'node:http';
import { REQUIRE_PRE_AUTH_CSRF_KEY } from '../decorators/pre-auth-csrf.decorator';
import { CsrfValidationError } from '../errors';
import type { AuthenticatedRequestContext } from '../policies/authorization-context';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function constantTimeEquals(expected: string, supplied: string): boolean {
  if (expected.length === 0 || expected.length !== supplied.length) {
    return false;
  }
  const left = Buffer.from(expected, 'utf8');
  const right = Buffer.from(supplied, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<IncomingMessage & AuthenticatedRequestContext>();
    const method = (request.method ?? 'GET').toUpperCase();
    if (SAFE_METHODS.has(method)) {
      return true;
    }

    const supplied = request.headers['x-csrf-token'];
    const suppliedToken = typeof supplied === 'string' ? supplied : '';

    if (request.actor) {
      const expected = request.actor.csrfSecretToken ?? '';
      if (!constantTimeEquals(expected, suppliedToken)) {
        throw new CsrfValidationError();
      }
      return true;
    }

    const requirePreAuthCsrf = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_PRE_AUTH_CSRF_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requirePreAuthCsrf) {
      return true;
    }

    const expectedPreAuth = request.preAuthCsrfExpected ?? '';
    if (!constantTimeEquals(expectedPreAuth, suppliedToken)) {
      throw new CsrfValidationError();
    }
    return true;
  }
}
