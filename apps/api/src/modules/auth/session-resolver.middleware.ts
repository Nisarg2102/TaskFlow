import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DomainError } from '../../common/errors';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import {
  extractClientIp,
  parseCookieHeader,
} from '../../infrastructure/security/cookies';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { SessionService } from './session.service';

const NON_ACTIVITY_EXTENDING_SUFFIXES = [
  '/synchronization',
  '/notifications/summary',
  '/notifications/recent',
];

@Injectable()
export class SessionResolverMiddleware implements NestMiddleware {
  constructor(
    @Inject(SessionService) private readonly sessionService: SessionService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async use(
    request: IncomingMessage & AuthenticatedRequestContext,
    _response: ServerResponse,
    next: () => void,
  ): Promise<void> {
    request.clientIp = extractClientIp(request);

    const cookies = parseCookieHeader(request.headers.cookie);
    const csrfNonce = cookies[this.security.csrfCookieName];
    if (csrfNonce) {
      request.preAuthCsrfNonce = csrfNonce;
      request.preAuthCsrfExpected =
        this.security.computePreAuthCsrfToken(csrfNonce);
    }

    const rawSessionToken = cookies[this.security.sessionCookieName];
    if (!rawSessionToken || !this.database.isConfigured()) {
      next();
      return;
    }

    const urlPath = (request.url ?? '').split('?')[0] ?? '';
    const isPollingRoute =
      (urlPath.startsWith('/api/v1/chat/') &&
        (request.method === 'GET' || urlPath.endsWith('/read'))) ||
      NON_ACTIVITY_EXTENDING_SUFFIXES.some((suffix) =>
        urlPath.endsWith(suffix),
      ) ||
      urlPath.startsWith('/api/v1/operations/');

    try {
      const resolved = await this.sessionService.resolveSessionFromRawToken(
        rawSessionToken,
        !isPollingRoute,
      );
      request.actor = resolved.actor;
      request.accountEmail = resolved.accountEmail;
      request.accountFullName = resolved.accountFullName;
      request.authenticationMethod = resolved.authenticationMethod;
      request.sessionExpiresAt = resolved.expiresAt;
    } catch (error) {
      if (error instanceof DomainError) {
        request.sessionAuthError = error;
      }
    }

    next();
  }
}
