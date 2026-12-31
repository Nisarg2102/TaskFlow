// Only report readiness. Never forward caller headers, credentials or query parameters.
export async function GET() {
  const origin = process.env.TASKFLOW_WORKER_ORIGIN;
  if (!origin) return new Response(null, { status: 204 });
  let ready = false;
  try {
    const url = new URL('/health/ready', origin);
    if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1')
      throw Error();
    const response = await fetch(url, {
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    const data = response.ok && (await response.json());
    ready =
      data.service === 'worker' &&
      data.status === 'ok' &&
      data.checks?.processors === 'up' &&
      data.checks?.database === 'up';
  } catch {
    ready = false;
  }
  return Response.json(
    { ready },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } },
  );
}
