import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { currentRequestId } from '../../infrastructure/http/request-context';

export interface WrappedSuccessPayload<T> {
  readonly data: T;
  readonly meta?: Record<string, unknown>;
}

/**
 * Wraps controller return values into the canonical API success envelope with requestId.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const response = context
      .switchToHttp()
      .getResponse<{ statusCode?: number }>();
    return next.handle().pipe(
      map((payload: unknown) => {
        if (response.statusCode === 204 || payload === undefined) {
          return undefined;
        }
        if (
          payload &&
          typeof payload === 'object' &&
          'success' in payload &&
          (payload as { success: unknown }).success === true &&
          'meta' in payload
        ) {
          return payload;
        }
        const requestId = currentRequestId() ?? 'unknown';
        if (
          payload &&
          typeof payload === 'object' &&
          'data' in payload &&
          'meta' in payload
        ) {
          const wrapped = payload as WrappedSuccessPayload<unknown>;
          return {
            success: true,
            data: wrapped.data,
            meta: { requestId, ...wrapped.meta },
          };
        }
        return {
          success: true,
          data: payload,
          meta: { requestId },
        };
      }),
    );
  }
}
