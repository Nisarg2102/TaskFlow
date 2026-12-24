import type { NextApiRequest, NextApiResponse } from 'next';
import { Agent as HttpAgent, request as httpRequest } from 'node:http';
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https';
import { pipeline } from 'node:stream/promises';

const options = { keepAlive: true, maxSockets: 100, maxFreeSockets: 12 };
const httpPool = new HttpAgent(options);
const httpsPool = new HttpsAgent(options);

const hopByHop = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

export function taskListProxy(path: '/api/v1/tasks' | '/api/v1/tasks/my') {
  return async function forward(req: NextApiRequest, res: NextApiResponse) {
    const origin = (
      process.env.APP_INTERNAL_API_ORIGIN ?? 'http://127.0.0.1:3001'
    ).replace(/\/+$/, '');
    const search = new URL(req.url ?? path, 'http://localhost').search;
    const url = new URL(origin + path + search);
    const headers = { ...req.headers };
    for (const name of [
      ...hopByHop,
      'host',
      'accept-encoding',
      'content-length',
      'expect',
    ])
      delete headers[name];
    const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
    // A streamed creation body cannot safely be replayed if an idle upstream
    // socket closes during a write. Reserve connection reuse for list reads.
    const readOnly = req.method === 'GET' || req.method === 'HEAD';
    try {
      await new Promise<void>((resolve, reject) => {
        const upstream = request(
          url,
          {
            method: req.method,
            headers,
            agent: readOnly
              ? url.protocol === 'https:'
                ? httpsPool
                : httpPool
              : false,
          },
          (response) => {
            res.statusCode = response.statusCode ?? 502;
            for (const [name, value] of Object.entries(response.headers)) {
              if (value !== undefined && !hopByHop.has(name))
                res.setHeader(name, value);
            }
            pipeline(response, res).then(resolve, reject);
          },
        );
        upstream.on('error', reject);
        upstream.setTimeout(90000, () =>
          upstream.destroy(new Error('API timeout')),
        );
        res.once('close', () => upstream.destroy());
        req.once('error', () => upstream.destroy());
        if (readOnly) upstream.end();
        else req.pipe(upstream);
      });
    } catch {
      if (res.headersSent || res.destroyed) {
        res.destroy();
        return;
      }
      res.status(502).json({
        success: false,
        error: {
          code: 'API_PROXY_UNAVAILABLE',
          message: 'Backend API service is currently unavailable.',
        },
        meta: { requestId: req.headers['x-request-id'] ?? 'proxy' },
      });
    }
  };
}
