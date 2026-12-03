# Security Testing

Smoke-level security checks for the TripPlanner backend, written with Spring
Security's test support (`spring-security-test`) and MockMvc. These are not a
full penetration test. They are guardrails that check access control and
common misconfigurations, and they run with the normal test suite.

## How to run

```bash
cd backend
./gradlew test --tests "com.example.tripplanner.security.*"
```

The tests use the `test` profile (`src/test/resources/application-test.properties`),
which points at an in-memory H2 database. No Postgres or Docker is needed, and
each test rolls back its data.

## What is covered

| Area | Test class | Checks |
|---|---|---|
| Authentication | `AuthenticationSecurityTest` | Every protected route group returns 401 when not logged in; public routes stay reachable; login creates a working session and issues a new session ID; wrong password and unknown email give identical 401 responses (no account enumeration); logout invalidates the session; passwords are stored as BCrypt hashes and never returned; short passwords are rejected; registering with `"role": "ADMIN"` still creates a normal user |
| Authorization | `AuthorizationSecurityTest` | Admin routes: 401 anonymous, 403 for users, 200 for admins. Private trips are hidden from non-members and can't be copied. Only the owner can delete a trip, change its visibility or remove members. Only owners can invite. Non-members can't see or add activities, expenses or availability. An activity from another trip can't be edited through your own trip's URL. Members can't delete expenses or availability that belong to someone else |
| Request protection | `RequestProtectionSecurityTest` | Login, account deletion, follow and trip creation requests without a CSRF token get 403; CORS allows only `http://localhost:5173`; responses carry `X-Content-Type-Options`, `X-Frame-Options` and `Cache-Control: no-store`; SQL injection text in user search is treated as plain text; user endpoints never expose password hashes |

Result on 2026-10-18: **49 passed, 0 skipped, 0 failed.**

## Findings

S1 and S2 were found by tests that expected the secure behaviour and were
marked `@Disabled` until the gap was fixed. Both are now fixed and their tests
run with the rest of the suite.

| ID | Finding | Severity | Status | Fix |
|---|---|---|---|---|
| S1 | CSRF protection was switched off for everything under `/api/trips/**` (trips, activities, members, copy, delete, visibility). A request with a valid session but no CSRF token created a trip (201). | Medium | Fixed | Removed `.ignoringRequestMatchers("/api/trips/**")` from `SecurityConfig`, so CSRF is checked on every route. The frontend (`src/api/http.ts`) already sends the token on every POST, PUT, PATCH and DELETE. Test: `RequestProtectionSecurityTest.createTrip_withoutCsrfToken_returns403` |
| S2 | Session fixation: login kept the same session ID the browser had before logging in. The frontend fetches `/api/auth/csrf` first, which creates that session, so the ID was known before login. | Medium | Fixed | `AuthController.login` now calls `httpRequest.changeSessionId()` when a session already exists, before saving the security context. Test: `AuthenticationSecurityTest.login_issuesNewSessionId` |
| S3 | `SecurityConfig` ends with `anyRequest().permitAll()`, so any new endpoint that isn't added to the protected list is public by default. Every current `/api` route is covered. | Low | Open | Change it to `anyRequest().authenticated()` and list the public routes explicitly (they already are). |
| S4 | Swagger UI (`/swagger-ui/**`) and the API docs (`/v3/api-docs/**`) are public. | Info | Open | Fine for development. Disable them or require a login in production. |
| S5 | User search (`GET /api/users?q=`) returns the email address of every matching user to any logged-in user. | Info | Open | Consider returning only name and handle to people who aren't friends. |
| S6 | When a trip member who isn't the owner sends an invitation, the API returns 400 instead of 403. | Info | Open | Throw an access-denied exception so the status matches the other owner-only actions. |
