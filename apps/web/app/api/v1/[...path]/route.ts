import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'accept-encoding',
]);

const STRIPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'set-cookie',
  'transfer-encoding',
]);

async function proxyApiRequest(request: NextRequest): Promise<Response> {
  const internalOrigin = (
    process.env.APP_INTERNAL_API_ORIGIN ?? 'http://127.0.0.1:3001'
  ).replace(/\/+$/, '');
  const targetUrl = `${internalOrigin}${request.nextUrl.pathname}${request.nextUrl.search}`;

  const googleNavigation =
    request.method === 'GET' &&
    /^\/api\/v1\/auth\/google(?:\/|$)/.test(request.nextUrl.pathname) &&
    request.headers.get('sec-fetch-mode') === 'navigate';
  function googleFailure() {
    // Never retry an OAuth callback or reflect a code/state in the destination.
    const registration =
      request.nextUrl.searchParams.get('intent') === 'REGISTRATION';
    return new Response(null, {
      status: 303,
      headers: {
        Location: registration
          ? '/register?error=oauth_failed'
          : '/login?error=oauth_failed',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const bodyBuffer = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      redirect: 'manual',
      ...(googleNavigation ? { signal: AbortSignal.timeout(15000) } : {}),
    });

    if (googleNavigation && upstream.status >= 500) {
      // Next can tee the response stream. Cancellation must not block navigation.
      void upstream.body?.cancel().catch(() => undefined);
      return googleFailure();
    }
    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.append(key, value);
      }
    });

    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append('set-cookie', cookie);
    }

    if (upstream.status === 204 || upstream.status === 304) {
      return new Response(null, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    if (googleNavigation) return googleFailure();
    return Response.json(
      {
        success: false,
        error: {
          code: 'API_PROXY_UNAVAILABLE',
          message: 'Backend API service is currently unavailable.',
        },
        meta: { requestId: request.headers.get('x-request-id') ?? 'proxy' },
      },
      { status: 502 },
    );
  }
}

export const GET = proxyApiRequest;
export const POST = proxyApiRequest;
export const PATCH = proxyApiRequest;
export const PUT = proxyApiRequest;
export const DELETE = proxyApiRequest;
export const OPTIONS = proxyApiRequest;
export const HEAD = proxyApiRequest;
