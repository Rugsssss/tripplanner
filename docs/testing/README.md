# Testing

How TripPlanner is tested, from the bottom of the test pyramid to the top.

| Level | Tools | Where | How to run |
|---|---|---|---|
| Unit and service tests | JUnit 5, Mockito | `backend/src/test/java/.../service` | `cd backend && ./gradlew test` |
| Controller (API) tests | `@WebMvcTest`, MockMvc | `backend/src/test/java/.../controller` | `cd backend && ./gradlew test` |
| Repository tests | `@DataJpaTest`, H2 | `backend/src/test/java/.../repository` | `cd backend && ./gradlew test` |
| Integration tests | `@SpringBootTest`, MockMvc | `backend/src/test/java/.../integration` | `cd backend && ./gradlew test` |
| Frontend component tests | Vitest, Testing Library | `frontend/trip-planner-fe/src/**/*.test.tsx` | `cd frontend/trip-planner-fe && npm test` |
| [Contract tests](contract-testing.md) | Pact | `frontend/trip-planner-fe/src/api/*.pact.test.ts`, `backend/src/test/java/.../contract` | `npm run test:pact`, then `./gradlew test --tests "*TripPactProviderTest"` |
| [Security tests](security-testing.md) | Spring Security Test, MockMvc | `backend/src/test/java/.../security` | `cd backend && ./gradlew test --tests "*security*"` |
| [End-to-end tests](e2e-testing.md) | Selenium WebDriver | `frontend/trip-planner-fe/e2e` | `npm run test:e2e` (app must be running) |
| [Performance tests](performance-testing.md) | k6 | `perf/` | `k6 run perf/load.js` (app must be running) |
| [User acceptance tests](uat-test-cases.md) | Manual, product owner | `docs/testing/uat-test-cases.md` | Follow the cases and fill in the sign-off table |
