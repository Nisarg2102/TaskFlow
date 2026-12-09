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
  app.useGlobalFilters(new GlobalExceptionFilter(app.get(HttpAdapterHost)));
  const logger = app.get(StructuredLoggerService);
  app.useGlobalInterceptors(
    new RequestLoggingInterceptor(logger),
    new ResponseInterceptor(),
  );
}
