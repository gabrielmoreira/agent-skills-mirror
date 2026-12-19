// k6 load smoke test (§13.11 gap-fill: load testing).
// Run: k6 run k6-smoke.js -e BASE_URL=http://localhost:8080 -e TOKEN=<jwt>
// Thresholds fail the run (non-zero exit) when SLOs breach — wire into CI nightly, not per-PR.
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 },   // ramp
    { duration: '1m', target: 50 },    // steady
    { duration: '30s', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // SLO: p95 < 500ms
    http_req_failed: ['rate<0.01'],    // SLO: error rate < 1%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const TOKEN = __ENV.TOKEN || '';

export default function () {
  const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
  // Health/readiness must stay green under load (§4.2, §13.2 probes).
  const hc = http.get(`${BASE_URL}/hc`, { headers });
  check(hc, { '/hc 200': (r) => r.status === 200 });
  const ready = http.get(`${BASE_URL}/readiness`, { headers });
  check(ready, { '/readiness 200': (r) => r.status === 200 });
  // Replace with a real read endpoint per service (e.g. public feed).
  const feed = http.get(`${BASE_URL}/api/v1/posts/feed`, { headers });
  check(feed, { 'feed 200': (r) => r.status === 200 });
  sleep(0.1);
}
