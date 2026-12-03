// Load test: ramps up to 50 concurrent users (override with -e VUS=100),
// holds for a minute, then ramps down. Each user signs up, creates a trip,
// then keeps browsing with a one-second pause between journeys.
//
//   k6 run perf/load.js
//   k6 run -e VUS=100 -e BASE_URL=http://localhost:8080 perf/load.js

import { sleep } from "k6";
import { browseTrips, setUpVirtualUser } from "./lib/journeys.js";

const TARGET_VUS = Number(__ENV.VUS || 50);

export const options = {
  stages: [
    { duration: "30s", target: TARGET_VUS },
    { duration: "1m", target: TARGET_VUS },
    { duration: "15s", target: 0 },
  ],
  // Keep the session cookie between iterations, like a browser would.
  noCookiesReset: true,
  thresholds: {
    // Fewer than 1% of requests fail and 95% finish within half a second.
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
    checks: ["rate>0.99"],
    // Per-endpoint targets, so the summary shows each one separately.
    "http_req_duration{name:GET /api/auth/me}": ["p(95)<500"],
    "http_req_duration{name:GET /api/trips/public}": ["p(95)<500"],
    "http_req_duration{name:GET /api/trips}": ["p(95)<500"],
    "http_req_duration{name:GET /api/trips/{id}}": ["p(95)<500"],
    "http_req_duration{name:GET /api/trips/{id}/items}": ["p(95)<500"],
    // BCrypt hashing makes sign-up and login deliberately slower.
    "http_req_duration{name:POST /api/auth/register}": ["p(95)<1000"],
    "http_req_duration{name:POST /api/auth/login}": ["p(95)<1000"],
  },
};

let tripId;

export default function () {
  if (!tripId) {
    tripId = setUpVirtualUser();
  }

  browseTrips(tripId);
  sleep(1);
}
