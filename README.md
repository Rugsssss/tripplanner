# TripPlanner

**Plan together. Explore more. Split fairly.**

TripPlanner is a full-stack web application for group travel planning. Users create a shared trip, invite friends, compare availability, build an itinerary and record expenses in one workspace. Google Gemini gives optional AI suggestions for trip details, activities and budgets.

> **Scope:** TripPlanner plans trips and links to external booking sites. It does **not** process payments and it does **not** make bookings.

## Contents

- [Technical highlights](#technical-highlights)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Get started with Docker](#get-started-with-docker)
- [Set up Gemini AI](#set-up-gemini-ai)
- [Set up for development](#set-up-for-development)
- [Use TripPlanner](#use-tripplanner)
- [Testing and quality assurance](#testing-and-quality-assurance)
- [Project structure](#project-structure)
- [Administration](#administration)
- [Known limitations](#known-limitations)

## Technical highlights

- **Layered Spring Boot API:** Controllers validate requests. Services apply domain rules. Spring Data JPA repositories persist data to PostgreSQL.
- **Access control:** `TripAccessService` applies view, member and owner rules to each trip. Spring Security supplies server-side sessions, BCrypt password hashes and CSRF protection.
- **Server-side AI integration:** The backend sends all Gemini requests. The browser never receives the API key. A per-user rate limiter allows 5 requests each minute and 50 requests each day. A fallback model is used when the primary model is not available.
- **Cent-accurate expense splits:** The backend converts each expense to AUD with the historical rate for its date. Then it divides the amount between the selected members with no rounding loss.
- **Contract-tested API:** Pact consumer tests in the frontend write the API contract. The backend verifies the same contract in CI.
- **Wide test coverage:** Unit, integration, security, contract, Selenium end-to-end, k6 load and user acceptance tests.
- **CI pipeline:** GitHub Actions runs lint, unit tests, contract checks and production builds for the frontend and the backend.

## Features

### Plan and collaborate

- **Trip creation:** A three-step wizard sets the destination, name, dates, invitations and privacy. Gemini can suggest trip details from a plain-language description.
- **Trip workspace:** One page shows the overview, itinerary, calendar, map, announcements, expenses and AI planner.
- **Activities and itinerary:** Add, edit and remove activities. Each activity has a location, time, category, notes, estimated cost and an optional booking link. The itinerary shows activities in day order.
- **Calendar and map:** Day, week and month calendar views. Leaflet and OpenStreetMap show the itinerary stops on a map.
- **Invitations and roles:** A trip owner invites registered users. Each invitee accepts or declines. The owner controls membership and trip settings.
- **Shared availability:** Members add free-time slots. The application shows the times when the slots of all members overlap.
- **Announcements:** Members post trip updates. Other members add comments.

### Manage costs

- **Multi-currency expenses:** Record expenses in supported foreign currencies. The Frankfurter API supplies historical exchange rates to AUD.
- **Automatic splits:** Divide each expense between selected members. Balances are accurate to the cent.
- **Trip budget:** Compare planned activity costs and recorded expenses with the total budget.

### Discover and share

- **Public and private trips:** Only members can open a private trip. Other users can preview and copy a public trip. A preview does not show private member data.
- **Reusable itineraries:** Copy a public trip into a new private trip. The activities move to the new travel dates.
- **Featured templates:** Administrators publish sample itineraries for all users.
- **Social discovery:** Search for users, follow them and see their public trips. Users get notifications for invitations and new followers.
- **Profiles:** Travel statistics, achievements and a public profile page. A "Travel Wrapped" summary is available as a download or an email.
- **Guided onboarding:** Walkthroughs help first-time users. Users can close or disable them.

### AI and travel assistance

- **Google Gemini:** Writes draft trip details, suggests day-by-day activities and places, and estimates budgets. The user reviews each suggestion before the application saves it.
- **Weather and packing:** Open-Meteo supplies destination forecasts. The application suggests items to pack from the forecast.
- **Travel links:** Links to search results on providers such as Klook and Booking.com.

## Technology stack

| Layer              | Technology                                                                   |
| ------------------ | ---------------------------------------------------------------------------- |
| Frontend           | React 19, TypeScript, Vite 8, React Router 7                                 |
| UI                 | Tailwind CSS 4, shadcn/Base UI, Geist font                                   |
| Maps               | Leaflet, React Leaflet, OpenStreetMap-based geocoding                        |
| Backend            | Java 21, Spring Boot 4.1, Spring Web MVC                                     |
| Security           | Spring Security, BCrypt, session authentication, CSRF protection             |
| Persistence        | Spring Data JPA, Hibernate, PostgreSQL 16                                    |
| AI                 | Google Gemini API                                                            |
| Other integrations | Frankfurter exchange rates, Open-Meteo, Gmail SMTP                           |
| Testing            | JUnit 5, Mockito, MockMvc, Vitest, React Testing Library, Pact, Selenium, k6 |
| Tooling            | Gradle wrapper, npm, Docker Compose, GitHub Actions                          |

## Architecture

```text
React + TypeScript SPA (:5173)
   | REST / JSON, session cookie, CSRF token
   v
Spring Boot API (:8080)
   | Controllers → Services → Spring Data JPA
   |       ├── Trip access rules and authorisation
   |       ├── Gemini / weather / exchange-rate integrations
   |       └── Email delivery
   v
PostgreSQL 16 (:5432)
```

All frontend API modules use one shared HTTP wrapper. The wrapper sends the session cookie and the CSRF token, and it handles errors in the same way for each request.

**Security:** Passwords are stored as BCrypt hashes. Sessions are stored on the server. Each request that changes data must have a valid CSRF token. Admin APIs need the `ADMIN` role. Do not disable CSRF to fix a failed request.

## Get started with Docker

Docker Compose starts the frontend, the backend and PostgreSQL together.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker Engine with Compose
- Git

### Procedure

1. Clone the repository:

   ```bash
   git clone https://github.com/Rugsssss/tripplanner.git
   cd tripplanner
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

   The Gemini key is optional. All other features operate without it. Do not commit `.env` or API keys.

3. Start the application:

   ```bash
   docker compose up --build -d
   ```

4. Open the services at these addresses:

   | Service        | Local address                                 |
   | -------------- | --------------------------------------------- |
   | Web app        | <http://localhost:5173>                       |
   | Backend API    | <http://localhost:8080>                       |
   | Swagger UI     | <http://localhost:8080/swagger-ui/index.html> |
   | Backend health | <http://localhost:8080/actuator/health>       |
   | PostgreSQL     | `localhost:5432`                              |

To see the logs or stop the stack:

```bash
docker compose logs -f backend
docker compose down
```

`docker compose down` keeps the PostgreSQL data volume.

> **Warning:** `docker compose down -v` deletes all local database data. Use it only when you want to remove that data.

## Set up Gemini AI

Gemini is optional. Without an API key, the AI features are not available. All other features operate normally.

1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).

2. Add the key to the root `.env` file:

   ```dotenv
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.5-flash
   GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
   ```

   These model names are the default values. If Google changes its models, change these values.

3. Restart the backend:

   ```bash
   docker compose up -d --build backend
   ```

4. Log in. Then open <http://localhost:8080/api/ai/status>. The response `enabled: true` shows that the backend has a key. It does not show that your quota or billing is approved.

Gemini can return quota, model-access or billing errors. Examine all AI prices, travel details and recommendations before you use them.

## Set up for development

Use this procedure for hot reload in React or for work on the Spring Boot API.

### Prerequisites

- Java **21**
- Node.js **22** and npm
- Docker, for PostgreSQL

### Procedure

1. Start the database. Use a terminal in the repository root:

   ```bash
   docker compose up -d db
   ```

2. Start the backend. Use a second terminal in the repository root:

   ```bash
   # Load the optional Gemini settings from .env into this shell.
   set -a
   source .env
   set +a

   cd backend
   ./gradlew bootRun
   ```

   `./gradlew bootRun` does not read `.env` automatically. The `source .env` commands are for Bash or Zsh. If you have no `.env` file, do not use these commands. The AI features are then disabled.

3. Start the frontend. Use a third terminal in the repository root:

   ```bash
   cd frontend/trip-planner-fe
   npm ci
   npm run dev
   ```

4. Open <http://localhost:5173> and create an account.

The frontend sends API calls to `http://localhost:8080`. To use a different address, set `VITE_API_URL`.

### Optional: Travel Wrapped email

To send Travel Wrapped emails, set `MAIL_USERNAME` and `MAIL_PASSWORD` in the backend environment. Use a **Gmail App Password**, not your usual Google password. The `docker-compose.yml` file does not send these variables to the backend container. To use email in Docker, add them to the backend service. All other profile features operate without email.

## Use TripPlanner

1. **Register or log in.** Then open **New Trip**.
2. **Create a trip.** Enter the details, or let Gemini suggest them. Select the dates, invitees and privacy.
3. **Invite collaborators.** Invitees accept in **Notifications** and join the trip workspace.
4. **Plan together.** Use the Itinerary, AI Planner, Calendar, Availability and Map views.
5. **Coordinate.** Post announcements and compare member availability.
6. **Record costs.** Add each expense in its original currency. Select the members who share it. Compare the balances with the trip budget.
7. **Share or reuse.** Make an itinerary public, or copy a featured template into a private trip.
8. **Look back.** See profile statistics, achievements and Travel Wrapped.

## Testing and quality assurance

**Backend.** Start the PostgreSQL container first. The integration tests need it.

```bash
docker compose up -d db
cd backend
./gradlew clean test
# Full Gradle build:
./gradlew clean build
```

**Frontend:**

```bash
cd frontend/trip-planner-fe
npm ci
npm run lint
npm test
npm run test:pact
npm run build
```

**Browser end-to-end tests.** The application and Chrome must be available:

```bash
cd frontend/trip-planner-fe
npm run test:e2e
```

The suite contains more than 330 backend tests and more than 100 frontend tests. Pact verifies the API contract between the frontend and the backend. k6 scripts in `perf/` do load tests.

The [testing documentation](docs/testing/README.md) has more data:

- [Security testing](docs/testing/security-testing.md)
- [Contract testing](docs/testing/contract-testing.md)
- [End-to-end testing](docs/testing/e2e-testing.md)
- [Performance testing](docs/testing/performance-testing.md)
- [User acceptance tests](docs/testing/uat-test-cases.md)

## Project structure

```text
tripplanner/
├── backend/                    # Spring Boot application, Gradle, Java tests
│   └── src/
├── frontend/
│   └── trip-planner-fe/        # React application, components, API hooks, tests
├── docs/
│   ├── design/                 # Colour palette and fonts
│   └── testing/                # Test plans and results
├── pacts/                      # API consumer/provider contract files
├── perf/                       # k6 load-test scripts
├── .github/workflows/ci.yml    # CI checks
├── docker-compose.yml          # Frontend, backend, PostgreSQL
├── .env.example                # Example settings for optional integrations
└── README.md
```

## Administration

A user with the application `ADMIN` role can create, edit, publish, feature and remove trip templates at `/admin`. This role is different from the **OWNER** role in a trip.

**For local development only**, you can give the `ADMIN` role to a registered user:

```bash
docker exec -it trip-planner-db psql -U tripplanner -d tripplanner \
  -c "UPDATE users SET role='ADMIN' WHERE email='user@example.com';"
```

Replace the example email with the email of the user. Then log out and log in again to refresh the session.

> **Warning:** Do not use the development database credentials or this manual procedure in production.

## Known limitations

TripPlanner is not a production booking service. These limitations apply:

- There is no payment processing, booking confirmation, native mobile app, offline mode or real-time chat.
- Public trip discovery has no pagination. The AI rate limiter keeps its data in memory.
- Hibernate `ddl-auto` controls schema changes. Versioned Flyway migrations are not used.
- The security configuration protects each route explicitly and has a permissive fallback. **Each new API must be reviewed and protected explicitly.**
- External providers can have rate limits, outages or usage limits. Gemini availability depends on the selected model and the quota of the key.
- Possible future work: cloud deployment, receipt scanning and export to external expense applications.
