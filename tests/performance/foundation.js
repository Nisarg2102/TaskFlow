import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 1, iterations: 1 };

export default function () {
  if (!__ENV.TASKY_BASE_URL) throw new Error('Set TASKY_BASE_URL to an authorized local test server');
  if (!/^https?:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?\/?$/.test(__ENV.TASKY_BASE_URL)) throw new Error('Only a local test server is supported');
  const response = http.get(__ENV.TASKY_BASE_URL);
  check(response, { 'foundation responds': (res) => res.status === 200 });
}
