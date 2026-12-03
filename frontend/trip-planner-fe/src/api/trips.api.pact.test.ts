// Consumer-driven contract tests for the trips API.
//
// Each interaction says what this app sends and what it expects back. Pact
// serves those responses from a mock server while the real `trips.api`
// functions call it, then writes the contract to /pacts. The backend replays
// the same contract against the running API in TripPactProviderTest.
//
//   npm run test:pact
import path from "path";
import { MatchersV3, PactV4 } from "@pact-foundation/pact";
import { getTrip, getTrips } from "./trips.api";

const { eachLike, fromProviderState, like, regex } = MatchersV3;

const provider = new PactV4({
  consumer: "trip-planner-fe",
  provider: "trip-planner-backend",
  dir: path.resolve(import.meta.dirname, "../../../../pacts"),
  host: "127.0.0.1",
  // Must match VITE_API_URL in vitest.pact.config.ts.
  port: 8992,
  logLevel: "warn",
});

// Fields are matched by type, so the backend can return any trip with this shape.
const tripFields = {
  id: 1,
  name: "Japan 2026",
  destination: "Nagasaki, Japan",
  startDate: "2026-10-21",
  endDate: "2026-10-31",
  description: "Besties trip",
  coverImageUrl: "https://example.com/cover.jpg",
  createdAt: "2026-10-19T10:15:30",
  visibility: regex("PRIVATE|PUBLIC", "PRIVATE"),
  featured: false,
  copyCount: 0,
  viewerRole: regex("OWNER|MEMBER", "OWNER"),
  template: false,
  published: true,
};

describe("trips API contract", () => {
  it("lists the signed-in user's trips", async () => {
    await provider
      .addInteraction()
      .given("a user with one trip")
      .uponReceiving("a request for the signed-in user's trips")
      .withRequest("GET", "/api/trips/me")
      .willRespondWith(200, (builder) => {
        builder.jsonBody(eachLike(tripFields));
      })
      .executeTest(async () => {
        const trips = await getTrips();

        expect(trips).toHaveLength(1);
        expect(trips[0].name).toBe("Japan 2026");
      });
  });

  it("fetches a single trip by id", async () => {
    await provider
      .addInteraction()
      .given("a user with one trip")
      .uponReceiving("a request for one of the user's trips")
      // The backend creates the trip, so it supplies the real id at verification time.
      .withRequest("GET", fromProviderState("/api/trips/${tripId}", "/api/trips/1"))
      .willRespondWith(200, (builder) => {
        builder.jsonBody(like(tripFields));
      })
      .executeTest(async () => {
        const trip = await getTrip("1");

        expect(trip.id).toBe(1);
        expect(trip.viewerRole).toBe("OWNER");
      });
  });

  it("returns 404 for a trip that does not exist", async () => {
    await provider
      .addInteraction()
      .given("trip 999999 does not exist")
      .uponReceiving("a request for a trip that does not exist")
      .withRequest("GET", "/api/trips/999999")
      .willRespondWith(404, (builder) => {
        builder.jsonBody({ trip: like("Trip not found: 999999") });
      })
      .executeTest(async () => {
        await expect(getTrip("999999")).rejects.toMatchObject({
          status: 404,
          message: "Trip not found: 999999",
        });
      });
  });
});
