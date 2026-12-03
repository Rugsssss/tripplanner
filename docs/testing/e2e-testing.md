# Frontend End-to-End Testing (Selenium)

These tests use Selenium WebDriver to drive a real Chrome browser through the
app, the same way a user would. They treat the system as a black box: the
frontend, backend and database all have to be running.

## How to run

1. Start the app, either with `docker compose up` or the two dev servers:

   ```bash
   cd backend && ./gradlew bootRun
   ```

   ```bash
   cd frontend/trip-planner-fe && npm run dev
   ```

2. Run the tests:

   ```bash
   cd frontend/trip-planner-fe
   npm run test:e2e
   ```

Chrome must be installed. Selenium downloads a matching chromedriver
automatically the first time.

| Variable | Default | Purpose |
|---|---|---|
| `E2E_BASE_URL` | `http://localhost:5173` | Where the frontend is running |
| `HEADED` | unset | Set to `1` to watch the browser instead of running headless |

`npm test` doesn't run these. The unit tests and the Selenium tests have
separate configs (`vite.config.ts` and `vitest.e2e.config.ts`), so unit tests
stay fast and never need the app running.

## Journeys covered

| File | Test | What it checks |
|---|---|---|
| `e2e/auth.e2e.ts` | Register | A new user signs up and lands on My Trips |
| | Log out | Logging out from Profile returns to the login page |
| | Log in | A returning user logs in and the Home page greets them by first name |
| | Wrong password | An error is shown and the user stays on the login page |
| `e2e/trip-planning.e2e.ts` | Create trip | The three-step wizard (basics, skip invites, private) creates a trip and opens its page |
| | Add activity | An activity added from the trip Overview appears in the Itinerary tab |
| | My Trips | The new trip is listed on My Trips |

Each run signs up new accounts with unique emails, so the tests can run
against a database that already has data in it.

## Notes

- The create-trip wizard checks the destination against an online map
  service. If that service can't confirm the place, the test selects "keep
  anyway" and carries on, so a slow or unavailable service doesn't fail the
  run.
- Date fields are set through JavaScript rather than typed, because Chrome
  date inputs read typed digits differently depending on the computer's
  locale.

## Results

Run on 2026-10-18 against the dev servers (backend on the in-memory H2
`test` profile), headless Chrome 155: **7 passed, 0 failed**, in about 12
seconds. Repeated twice with the same result.
