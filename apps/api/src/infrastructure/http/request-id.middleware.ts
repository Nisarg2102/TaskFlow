import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { runWithRequestId } from './request-context';

// API-DES-001 v1.1 §§11–12: accept a validated correlation ID or issue one.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requestIdMiddleware(
  request: IncomingMessage,
  response: ServerResponse,
  next: () => void,
): void {
  const supplied = request.headers['x-request-id'];
  const requestId =
    typeof supplied === 'string' && UUID.test(supplied)
      ? supplied
      : randomUUID();
  response.setHeader('X-Request-ID', requestId);
  // Applying these headers to all current API responses is safe for public and protected routes.
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'no-referrer');
  runWithRequestId(requestId, next);
}
