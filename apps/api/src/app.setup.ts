import type { IncomingMessage, ServerResponse } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { API_PREFIX } from '@tasky/config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { requestIdMiddleware } from './infrastructure/http/request-id.middleware';
import { StructuredLoggerService } from './infrastructure/logging/logger.service';
import { RequestLoggingInterceptor } from './infrastructure/logging/request-logging.interceptor';

/**
 * Applies canonical CD-04 HTTP middleware, versioning, interceptors, and exception handling.
 */
export function configureApiApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX.replace(/^\//, ''));
  app.use(requestIdMiddleware);
  // Stage 16: keep direct and proxied traffic closed during operator setup.
  const hold = process.env.TASKFLOW_LAUNCH_HOLD;
  if (hold !== undefined && hold !== '0') {
    const probes = new Set([
      API_PREFIX + '/health/live',
      API_PREFIX + '/health/ready',
    ]);
    app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
      if (req.method === 'GET' && probes.has(req.url ?? '')) return next();
      if (
        hold === '1' &&
        process.env.TASKFLOW_INVITATIONS &&
        ((req.method === 'GET' && req.url === API_PREFIX + '/auth/csrf') ||
          (req.method === 'POST' &&
            req.url === API_PREFIX + '/auth/initial-access'))
      )
        return next();
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: 'TaskFlow is being set up. Please try again later.',
          },
          meta: { requestId: res.getHeader('X-Request-ID') },
        }),
      );
    });
  }
  app.useGlobalFilters(new GlobalExceptionFilter(app.get(HttpAdapterHost)));
  const logger = app.get(StructuredLoggerService);
  app.useGlobalInterceptors(
    new RequestLoggingInterceptor(logger),
    new ResponseInterceptor(),
  );
}
