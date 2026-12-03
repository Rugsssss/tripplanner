# Contract testing

Consumer-driven contract tests with [Pact](https://docs.pact.io/) check that the frontend and backend agree on API requests and responses. They catch the case where a backend change (a renamed field, a different status code) would break the frontend, even though both sides' own tests still pass.

## How it works

1. **Consumer (frontend).** `frontend/trip-planner-fe/src/api/trips.api.pact.test.ts` describes each request the app makes and the response it expects. The real `trips.api` functions call a Pact mock server, and the test writes the contract to `pacts/trip-planner-fe-trip-planner-backend.json`.
2. **Provider (backend).** `backend/src/test/java/.../contract/TripPactProviderTest.java` starts the Spring Boot app on a random port with an in-memory H2 database, then replays every interaction in the contract against it. Before each interaction it registers and logs in a fresh user and sets up the provider state (for example, creating the trip).

The contract file is committed. There is no Pact Broker.

## What is covered

| Interaction | Provider state | Expected response |
|---|---|---|
| `GET /api/trips/me` | a user with one trip | 200, list of trips |
| `GET /api/trips/{id}` | a user with one trip | 200, the trip (the id comes from the provider state) |
| `GET /api/trips/999999` | trip 999999 does not exist | 404, `{ "trip": "<message>" }` |

## Running

```bash
cd frontend/trip-planner-fe && npm run test:pact
```

```bash
cd backend && ./gradlew test --tests "*TripPactProviderTest"
```

Run the consumer tests first whenever you change them, and commit the updated file in `pacts/`. CI fails if the committed contract doesn't match what the consumer tests produce, and the backend build fails if the API no longer satisfies the contract.

## Adding an interaction

1. Add an `it(...)` block to the consumer test with `.given("<state>")`, the request and the expected response. Use matchers (`like`, `eachLike`, `regex`) so the contract checks types and formats rather than exact values.
2. Run `npm run test:pact` to update the contract.
3. If the state is new, add a matching `@State("<state>")` method to `TripPactProviderTest`.
4. Run the provider test.
