import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import { StructuredLoggerService } from './logger.service';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  constructor(
    @Inject(StructuredLoggerService)
    private readonly logger: StructuredLoggerService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<
      IncomingMessage & AuthenticatedRequestContext
    >();
    const response = http.getResponse<ServerResponse>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.info('http.request.completed', {
            method: request.method,
            path: request.url?.split('?')[0],
            statusCode: response.statusCode,
            durationMs: Date.now() - startedAt,
            actorAccountId: request.url?.startsWith('/api/v1/chat/')
              ? undefined
              : request.actor?.accountId,
          });
        },
        error: () => {
          this.logger.warn('http.request.failed', {
            method: request.method,
            path: request.url?.split('?')[0],
            durationMs: Date.now() - startedAt,
            actorAccountId: request.url?.startsWith('/api/v1/chat/')
              ? undefined
              : request.actor?.accountId,
          });
        },
      }),
    );
  }
}
