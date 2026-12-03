// Smoke test: one user runs the journey a few times to confirm the scripts
// and the backend work before running the bigger load test.
//
//   k6 run perf/smoke.js
//   k6 run -e BASE_URL=http://localhost:8080 perf/smoke.js

import { sleep } from "k6";
import { browseTrips, setUpVirtualUser } from "./lib/journeys.js";

export const options = {
  vus: 1,
  iterations: 5,
  // Keep the session cookie between iterations, like a browser would.
  noCookiesReset: true,
  thresholds: {
    http_req_failed: ["rate==0"],
    checks: ["rate==1"],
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
