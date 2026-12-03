# Performance Testing (k6)

Smoke-level load tests that check the backend stays fast and error-free with
many people using it at once. The scripts are in `perf/`.

## How to run

Start the backend first (`docker compose up`, or `cd backend && ./gradlew bootRun`), then:

```bash
k6 run perf/smoke.js
```

```bash
k6 run perf/load.js
```

```bash
k6 run -e VUS=200 perf/load.js
```

| Variable | Default | Purpose |
|---|---|---|
| `BASE_URL` | `http://localhost:8080` | Where the backend is running |
| `VUS` | `50` | Peak number of virtual users in `load.js` |

Install k6 from https://grafana.com/docs/k6/latest/set-up/install-k6/ (for
example `winget install k6`), or download the zip from the GitHub releases page
and run `k6.exe` directly.

## What the scripts do

Each virtual user (VU) acts like one person:

1. **Sign up and set up** (once per VU): get a CSRF token, register, log in,
   create a public trip and add one activity.
2. **Browse** (repeated): load their profile, the public trips on Home, My
   Trips, their trip, and its itinerary. Then pause for 1 second.

| Script | Load | Pass criteria |
|---|---|---|
| `smoke.js` | 1 VU, 5 iterations | No failed requests, every check passes |
| `load.js` | Ramp to 50 VUs over 30 s, hold 1 min, ramp down over 15 s | Under 1% failed requests; 95th percentile (p95) under 500 ms overall and for each browse endpoint; p95 under 1 s for sign-up and login, which use BCrypt and are slower on purpose |

## Results (2026-10-18)

**Environment:** k6 v2.2.0 and the backend on the same laptop, backend
started with `bootTestRun` on the in-memory H2 `test` profile. See the
caveats below.

| Run | Requests | Failed | Throughput | p95 (all) | p95 slowest browse endpoint | p95 login / register | Data received |
|---|---|---|---|---|---|---|---|
| Smoke, 1 VU | 33 | 0% | 6 req/s | 35.7 ms | n/a | n/a | 15 kB |
| Load, 50 VUs | 20,800 | 0% | 197 req/s | 6.4 ms | 8.0 ms (`/api/auth/me`) | 72 ms / 74 ms | 77 MB |
| Load, 200 VUs | 83,135 | 0% | 787 req/s | 7.1 ms | 9.5 ms (`/api/trips/public`) | 77 ms / 79 ms | 1.3 GB |

**All thresholds passed in every run.** Response times barely changed going
from 50 to 200 users. Throughput grew in line with the number of users, which
shows the 1-second pause between journeys was the limit, not the server.

## Observations

| ID | Observation | Suggested action |
|---|---|---|
| P1 | `GET /api/trips/public` returns **every** public trip with no limit or pagination. Data received rose from 77 MB to 1.3 GB (17×) when users went up 4×, because each virtual user adds a public trip and the list was re-sent on every Home page load. At 200 users this endpoint became the slowest read. | Add pagination (`?page=&size=`, as Spring Data supports) or a limit. Home only shows six trips. |
| P2 | Sign-up and login take about 60 ms each, against about 2 ms for reads. This is BCrypt doing its job and is expected. | None. Keep the default BCrypt strength. |

## Caveats

- **The database was in-memory H2, not Postgres.** The local Postgres
  rejected the project's credentials, so the backend ran on the `test`
  profile. Real numbers will be higher. For production figures, run the tests again
  against `docker compose up`, which uses Postgres.
- k6 and the backend shared one laptop, so there was no network latency, and
  k6 itself used some of the CPU.
- The H2 database kept its data between runs, so the 200-user run started
  with about 50 public trips already in place. That makes P1 look slightly
  worse than a clean run would.
