import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import type { ServerResponse } from 'node:http';
import { currentRequestId } from '../../infrastructure/http/request-context';
import { DomainError } from '../errors';

/**
 * Centralized exception filter enforcing canonical API error envelopes without exposing internals.
 */
@Catch()
export class GlobalExceptionFilter extends BaseExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {
    super(adapterHost.httpAdapter);
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<ServerResponse>();
    const requestId = currentRequestId() ?? 'unknown';

    if (exception instanceof DomainError) {
      if (exception.retryAfterSeconds !== undefined) {
        response.setHeader('Retry-After', String(exception.retryAfterSeconds));
      }
      this.adapterHost.httpAdapter.reply(
        response,
        {
          success: false,
          error: {
            code: exception.code,
            message: exception.message,
            ...(exception.details ? { details: exception.details } : {}),
          },
          meta: { requestId },
        },
        exception.httpStatus,
      );
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code = this.mapHttpStatusToCode(status);
      const safeMessage =
        status >= 500
          ? 'An unexpected error occurred.'
          : status === HttpStatus.NOT_FOUND
            ? 'Resource not found.'
            : 'Request could not be processed.';
      this.adapterHost.httpAdapter.reply(
        response,
        {
          success: false,
          error: { code, message: safeMessage },
          meta: { requestId },
        },
        status,
      );
      return;
    }

    this.adapterHost.httpAdapter.reply(
      response,
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred.',
        },
        meta: { requestId },
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private mapHttpStatusToCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'AUTHENTICATION_REQUIRED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.PAYLOAD_TOO_LARGE:
        return 'PAYLOAD_TOO_LARGE';
      case HttpStatus.UNSUPPORTED_MEDIA_TYPE:
        return 'UNSUPPORTED_MEDIA_TYPE';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT_EXCEEDED';
      default:
        return status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR';
    }
  }
}
