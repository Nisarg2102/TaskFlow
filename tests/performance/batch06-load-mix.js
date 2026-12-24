import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const dashboardTrend = new Trend('dashboard_req_duration');

export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Normal operational target (NFR §4.2)
    { duration: '2m', target: 100 },  // Peak operational target (NFR §4.2)
    { duration: '1m', target: 200 },  // Stress overload resilience probe (NFR §4.3)
    { duration: '30s', target: 0 },   // Cool down / recovery check
  ],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate<0.001'],
    http_req_duration: ['p(95)<500'],
    dashboard_req_duration: ['p(95)<1000'],
  },
};

export default function () {
  const baseUrl = __ENV.TASKY_BASE_URL;
  if (!baseUrl) {
    throw new Error('Set TASKY_BASE_URL to an authorized local or staging test server');
  }
  if (!/^https?:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?\/?$/.test(baseUrl)) {
    throw new Error('Only explicit local/staging targets are allowed without production approval');
  }

  const normalized = baseUrl.replace(/\/+$/, '');
  const cookieHeader = __ENV.TASKY_TEST_SESSION_COOKIE ?? '';
  const params = cookieHeader ? { headers: { Cookie: cookieHeader } } : {};

  const liveRes = http.get(`${normalized}/api/v1/health/ready`);
  check(liveRes, { 'health ready is 200': (r) => r.status === 200 });

  if (cookieHeader) {
    const tasksRes = http.get(`${normalized}/api/v1/tasks?view=active&page=1&pageSize=20`, params);
    check(tasksRes, { 'active tasks 200': (r) => r.status === 200 });

    const dashRes = http.get(`${normalized}/api/v1/dashboard/overview`, params);
    dashboardTrend.add(dashRes.timings.duration);
    check(dashRes, { 'dashboard overview 200': (r) => r.status === 200 });

    const syncRes = http.get(`${normalized}/api/v1/synchronization`, params);
    check(syncRes, { 'synchronization 200': (r) => r.status === 200 });
  }

  sleep(0.5);
}
