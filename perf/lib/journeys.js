// Shared user journeys for the k6 scripts.
//
// Each virtual user (VU) has its own cookie jar in k6, so the session cookie
// from login is kept automatically between requests made by the same VU.

import http from "k6/http";
import { check } from "k6";

export const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";

const PASSWORD = "Password123!";

// Fetches a CSRF token and returns headers ready for a JSON POST/PUT/DELETE.
function jsonHeadersWithCsrf() {
  const res = http.get(`${BASE_URL}/api/auth/csrf`, {
    tags: { name: "GET /api/auth/csrf" },
  });
  check(res, { "csrf token issued": (r) => r.status === 200 });

  const { headerName, token } = res.json();
  return { "Content-Type": "application/json", [headerName]: token };
}

function postJson(path, body, name) {
  return http.post(`${BASE_URL}${path}`, JSON.stringify(body), {
    headers: jsonHeadersWithCsrf(),
    tags: { name },
  });
}

// Signs up a fresh user, logs in, and creates one public trip with an
// activity. Returns the trip ID for the VU to browse afterwards.
export function setUpVirtualUser() {
  const email = `k6-vu${__VU}-${Date.now()}@example.com`;

  const register = postJson(
    "/api/auth/register",
    { name: `k6 user ${__VU}`, email, password: PASSWORD },
    "POST /api/auth/register",
  );
  check(register, { "registered (201)": (r) => r.status === 201 });

  const login = postJson(
    "/api/auth/login",
    { email, password: PASSWORD },
    "POST /api/auth/login",
  );
  check(login, { "logged in (200)": (r) => r.status === 200 });

  const trip = postJson(
    "/api/trips",
    {
      name: `Load test trip ${__VU}`,
      destination: "Tokyo",
      startDate: "2026-12-01",
      endDate: "2026-12-07",
      description: "Created by the k6 performance test",
      visibility: "PUBLIC",
    },
    "POST /api/trips",
  );
  check(trip, { "trip created (201)": (r) => r.status === 201 });
  const tripId = trip.json("id");

  const item = postJson(
    `/api/trips/${tripId}/items`,
    {
      title: "Visit Senso-ji",
      itemType: "ACTIVITY",
      location: "Asakusa",
      itemDate: "2026-12-02",
      itemTime: "10:00:00",
      durationMinutes: 90,
    },
    "POST /api/trips/{id}/items",
  );
  check(item, { "activity created (201)": (r) => r.status === 201 });

  return tripId;
}

// The read-heavy journey a logged-in user makes when opening the app:
// profile, home page trips, my trips, then one trip and its itinerary.
export function browseTrips(tripId) {
  const requests = [
    ["GET /api/auth/me", "/api/auth/me"],
    ["GET /api/trips/public", "/api/trips/public"],
    ["GET /api/trips", "/api/trips"],
    ["GET /api/trips/{id}", `/api/trips/${tripId}`],
    ["GET /api/trips/{id}/items", `/api/trips/${tripId}/items`],
  ];

  for (const [name, path] of requests) {
    const res = http.get(`${BASE_URL}${path}`, { tags: { name } });
    check(res, { [`${name} is 200`]: (r) => r.status === 200 });
  }
}
