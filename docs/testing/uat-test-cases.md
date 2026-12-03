# User Acceptance Testing (UAT)

UAT checks TripPlanner against what users need to do, using real scenarios
in a running copy of the app. It should be carried out by someone acting as
the product owner, not the developer of the feature.

**Environment:** frontend at `http://localhost:5173`, backend at
`http://localhost:8080`, started with `docker compose up` or the dev servers.

**Test accounts:** create them during the session. Cases that need two people
use **Traveller A** and **Traveller B**. UAT-16 needs an account with the
`ADMIN` role, set directly in the database.

> "Automated" points to an automated test that covers the same path, so the
> UAT case and the code-level test can be traced to each other (V-Model).

## Coverage

| ID | Scenario | Area | Automated |
|---|---|---|---|
| UAT-01 | Register a new account | Accounts | `e2e/auth.e2e.ts` |
| UAT-02 | Log in and log out | Accounts | `e2e/auth.e2e.ts` |
| UAT-03 | Wrong password is rejected | Accounts | `e2e/auth.e2e.ts`, `AuthenticationSecurityTest` |
| UAT-04 | Edit profile details | Accounts | |
| UAT-05 | Delete account (no UI yet, see case) | Accounts | |
| UAT-06 | Create a trip with the wizard | Trips | `e2e/trip-planning.e2e.ts` |
| UAT-07 | Add an activity to the itinerary | Itinerary | `e2e/trip-planning.e2e.ts` |
| UAT-08 | Edit and delete an activity | Itinerary | |
| UAT-09 | Share availability and see overlaps | Calendar | |
| UAT-10 | Log a shared expense and see balances | Expenses | |
| UAT-11 | Invite a traveller and accept the invitation | Members | |
| UAT-12 | Follow another traveller | Social | |
| UAT-13 | Publish a trip and copy someone else's public trip | Trips | |
| UAT-14 | Private trips stay private | Privacy | `AuthorizationSecurityTest` |
| UAT-15 | Activities appear as pins on the trip map | Map | |
| UAT-16 | Admin manages template trips | Admin | `AuthorizationSecurityTest` |

---

## Accounts

### UAT-01: Register a new account
- **Preconditions:** No account exists for the email being used.
- **Steps:**
  1. Open `/register`.
  2. Enter a name, a new email and a password of at least 8 characters.
  3. Select **Create account**.
- **Expected:** The user is signed in and taken to **My Trips**, which is empty.
- **Acceptance criteria:** A visitor can create an account with just a name, email and password, and starts signed in.
- **Also check:** A password under 8 characters, or an email that is already registered, shows a clear error and no account is created.

### UAT-02: Log in and log out
- **Preconditions:** Traveller A has an account and is signed out.
- **Steps:**
  1. Open `/login`, enter Traveller A's email and password, select **Log in**.
  2. Open **Profile** and select **Log out**.
- **Expected:** Step 1 lands on **Home** with a greeting that uses Traveller A's first name. Step 2 returns to the login page.
- **Acceptance criteria:** Registered users can sign in and out. After logging out, the browser no longer has access to the account.

### UAT-03: Wrong password is rejected
- **Preconditions:** Traveller A has an account.
- **Steps:** On `/login`, enter Traveller A's email with an incorrect password.
- **Expected:** An error explains that the email or password is wrong. The user stays on the login page.
- **Acceptance criteria:** Accounts can't be accessed without the correct password, and the error doesn't reveal whether the email is registered.

### UAT-04: Edit profile details
- **Preconditions:** Traveller A is signed in.
- **Steps:**
  1. Open **Profile**, then **Edit profile**.
  2. Change the name, select **Save changes**.
  3. Log out and log back in.
- **Expected:** The new name shows on the profile and in the Home greeting, and is still there after logging back in.
- **Acceptance criteria:** Users can keep their profile details up to date.
- **Also check:** Changing the email to one another user already has shows an error.

### UAT-05: Delete account
- **Preconditions:** A throwaway account is signed in.
- **Steps:**
  1. Open **Profile**, then **Account settings**.
  2. Choose to delete the account and confirm.
  3. Try to log in with the same email and password.
- **Expected:** The account is removed, the user is signed out, and logging in again fails.
- **Acceptance criteria:** Users can permanently remove their account.
- **Status (2026-10-18):** Expected to fail. The backend supports it (`DELETE /api/auth/me`, with automated tests), but **Account settings** has no delete control yet, so a user can't do this from the app.

## Trip planning

### UAT-06: Create a trip with the wizard
- **Preconditions:** Traveller A is signed in.
- **Steps:**
  1. Go to **My Trips** and start a new trip.
  2. **Basics:** destination "Tokyo", a trip name, start and end dates. Select **Continue**.
  3. **Invite:** select **Skip for now**.
  4. **Privacy:** leave **Private** selected and select **Create trip**.
- **Expected:** The trip page opens, showing the trip's name and destination. The trip appears on **My Trips**.
- **Acceptance criteria:** A user can set up a trip in a few guided steps and find it again later.
- **Also check:** An end date before the start date can't continue. A misspelt destination offers suggestions or a "keep anyway" option.

### UAT-07: Add an activity to the itinerary
- **Preconditions:** Traveller A owns a trip (UAT-06).
- **Steps:**
  1. Open the trip and select **Add activity**.
  2. Enter a title, choose a category, pick a date inside the trip, and optionally a time and cost.
  3. Select **Add activity**.
  4. Open the **Itinerary** tab.
- **Expected:** The activity appears under its day, in time order.
- **Acceptance criteria:** Members can build a day-by-day plan for the trip.
- **Also check:** Leaving the title, category or date empty shows errors and nothing is saved.

### UAT-08: Edit and delete an activity
- **Preconditions:** The trip has at least one activity (UAT-07).
- **Steps:**
  1. In **Itinerary**, edit the activity, change its title and save.
  2. Delete the activity and confirm.
- **Expected:** The new title shows straight away. After deleting, the activity is gone and stays gone after a page refresh.
- **Acceptance criteria:** Members can change the plan as it develops.

### UAT-09: Share availability and see overlaps
- **Preconditions:** Traveller A and Traveller B are both members of the same trip (UAT-11).
- **Steps:**
  1. As Traveller A, open the trip's **Calendar** tab and add a free time slot on a trip day.
  2. As Traveller B, add a slot on the same day that overlaps A's.
  3. As either traveller, view the calendar for that day.
- **Expected:** Both travellers' slots are shown, and the time when both are free is highlighted as an overlap.
- **Acceptance criteria:** A group can see when everyone is free without messaging back and forth.
- **Also check:** An end time before the start time is rejected. Traveller B can't edit or delete Traveller A's slot.

### UAT-10: Log a shared expense and see balances
- **Preconditions:** Traveller A and Traveller B are members of the same trip.
- **Steps:**
  1. As Traveller A, open **Expenses** and add an expense of $100, paid by A and split between A and B.
  2. View the balances.
- **Expected:** The expense is listed. Balances show that B owes A $50.
- **Acceptance criteria:** Travellers can track shared costs and see who owes whom.
- **Also check:** A $0 or negative amount is rejected. Traveller B can't delete an expense Traveller A created.

### UAT-11: Invite a traveller and accept the invitation
- **Preconditions:** Traveller A owns a trip. Traveller B has an account.
- **Steps:**
  1. As Traveller A, invite Traveller B to the trip (from the wizard's invite step or the trip page).
  2. As Traveller B, open **Notifications** and accept the invitation.
- **Expected:** The trip appears in Traveller B's **My Trips**, and Traveller B can view and add to its itinerary.
- **Acceptance criteria:** Trip owners can bring friends into a trip, and invitees choose whether to join.
- **Also check:** Declining removes the invitation and the trip doesn't appear for Traveller B.

## Social and sharing

### UAT-12: Follow another traveller
- **Preconditions:** Traveller A and Traveller B have accounts and don't follow each other.
- **Steps:**
  1. As Traveller A, open **Friends**, search for Traveller B and select **Follow**.
  2. As Traveller B, open **Friends**.
- **Expected:** Traveller B is in Traveller A's **Following** list, and Traveller A is in Traveller B's **Followers** list with a **Follow back** option.
- **Acceptance criteria:** Users can connect with friends to see what they are planning.

### UAT-13: Publish a trip and copy someone else's public trip
- **Preconditions:** Traveller A owns a trip with at least one activity.
- **Steps:**
  1. As Traveller A, make the trip **Public**, from **Profile → Privacy** or the create-trip privacy step.
  2. As Traveller B, find the trip on **Home**, open it and copy it with a new name and start date.
- **Expected:** Traveller B gets a new private trip with the same activities, shifted to the new start date. Traveller A's trip is unchanged.
- **Acceptance criteria:** Users can share good itineraries and reuse other people's plans as a starting point.

### UAT-14: Private trips stay private
- **Preconditions:** Traveller A owns a **private** trip. Traveller B isn't a member.
- **Steps:** As Traveller B, open the trip's URL (`/trip/<id>`) directly.
- **Expected:** Traveller B can't see the trip's details, itinerary, availability or expenses.
- **Acceptance criteria:** A private trip is only visible to its members.

### UAT-15: Activities appear as pins on the trip map
- **Preconditions:** A trip has activities with real locations (for example "Senso-ji, Asakusa").
- **Steps:** Open the trip's **Map** tab.
- **Expected:** Each activity with a location appears as a pin. Selecting a pin shows the activity's name.
- **Acceptance criteria:** Travellers can see where their plans are, relative to each other.

### UAT-16: Admin manages template trips
- **Preconditions:** One account has the `ADMIN` role. Traveller A is a normal user.
- **Steps:**
  1. As the admin, open `/admin`, create a template trip, mark it **Published** and **Featured**, and save.
  2. As Traveller A, open **Home**.
  3. As Traveller A, open `/admin`.
- **Expected:** Step 2 shows the featured template among the public trips. Step 3 shows "Admin access only" and no admin tools.
- **Acceptance criteria:** Admins can curate inspiration trips, and normal users can't reach admin tools.

---

## Dry run: 2026-10-19

A dry run of every case before the product-owner run.

- **Build:** `main` at `a435c4a` (run from `reed/feature/system-tests` at
  `ed65422`, which has no app-code changes on top of `main`).
- **Environment:** backend via `./gradlew bootTestRun` on an H2 file database,
  frontend on the Vite dev server with `/api` proxied to the backend.
- **Accounts:** `uat-a@example.test` (Traveller A), `uat-b@example.test`
  (Traveller B) and `uat-admin@example.test` (role set to `ADMIN` in the
  database), all local to the dry run.
- **Delete confirmations** use the browser's `window.confirm`, which the test
  browser dismisses on its own, so they were accepted from the console.
- Where a case says another user "can't" do something, the API was also
  called directly as that user to check it's refused (403), not only hidden.

**Result:** 15 pass, 1 fail (UAT-05).

### Results by case

| ID | Result | Notes |
|---|---|---|
| UAT-01 | Pass | Short password blocked by the form. Duplicate email: "Email already in use". |
| UAT-02 | Pass | Lands on Home with "Good morning, Ava". See issue 4. |
| UAT-03 | Pass | Wrong password and unknown email both show "Invalid email or password". |
| UAT-04 | Pass | New name kept after logging back in. Taking another user's email is refused. |
| UAT-05 | Fail | No delete control in the app. See issue 1. |
| UAT-06 | Pass | End before start blocked. "Tokioo" offers "Tokyo, Japan" and a keep option. |
| UAT-07 | Pass | Activities sorted by time. Empty title and date are rejected. See issues 2 and 9. |
| UAT-08 | Pass | Edit shows straight away. Delete asks first and stays gone after a refresh. |
| UAT-09 | Pass | Overlap "12:00 pm – 2:00 pm, 2/2 free". End before start rejected. B can't change A's slot (UI and API). |
| UAT-10 | Pass | B owes A $50. $0 and negative amounts blocked. B can't delete A's expense (UI and API). |
| UAT-11 | Pass | Invited from the trip page and from the wizard. Declining removes the invite. See issue 3. |
| UAT-12 | Pass | A appears in B's Followers with **Follow back**. See issue 6. |
| UAT-13 | Pass | Copy is private, and the activity moved from 6 Nov 2027 to 2 Mar 2028. Original unchanged. See issue 7. |
| UAT-14 | Pass | "Trip not found." in the app. API returns 403 for the trip, items, members, availability and expenses. See issue 5. |
| UAT-15 | Pass | Two pins. Each one opens the activity's name, date and place. |
| UAT-16 | Pass | Template shows first on Home as "TripPlanner pick". A sees "Admin access only", and the admin API returns 403. See issue 8. |

### Issues found

| # | Case | Issue | Severity |
|---|---|---|---|
| 1 | UAT-05 | No way to delete an account in the app. **Account settings** only has email, password and security cards. `DELETE /api/auth/me` works, but `deleteAccount()` in `auth.api.ts` isn't called anywhere. | High |
| 2 | UAT-07 | Itinerary day labels count days that have activities, not trip days. The trip starts 10 Apr, but 11 Apr is labelled "DAY 1". | Medium |
| 3 | UAT-11 | Inviting someone who already has a pending invite shows the raw backend message "Pending invitation already exists for user 2 and trip 1", with internal ids. The **Invite** button stays enabled after the invite is sent. | Low |
| 4 | UAT-02 | After logging out, opening a signed-in page such as `/my-trips` shows an empty page with "Failed to load trips." instead of going to the login page. No account data is shown. | Low |
| 5 | UAT-14 | The 403 for a non-member opening a trip's expenses says "You must be a member of trip 2 to manage availability". | Low |
| 6 | UAT-12 | **Friends** has no search box. Traveller B was picked from **Discover people**. Either add search or change the case's wording. | Low |
| 7 | UAT-13 | The public trip preview is headed "YOUR TRIP" for a trip the viewer doesn't own. | Low |
| 8 | UAT-16 | The admin **Published** and **Featured** toggles only show their state through colour (no `aria-pressed`), so screen readers can't tell if they're on. | Low |
| 9 | UAT-07 | Activity costs show as "10.00" with no currency symbol, while Expenses use "$". | Low |
| 10 | UAT-06 | **My Trips** shows "All 0" with no loading state for a moment before the trips load. | Low |

The wizard's invite step and **Discover people** list every registered user,
including people you don't follow. That may be intended, but this must be a
deliberate design decision.

---

## Sign-off

| ID | Result (Pass / Fail) | Notes | Tested by | Date |
|---|---|---|---|---|
| UAT-01 | | | |
| UAT-02 | | | |
| UAT-03 | | | |
| UAT-04 | | | |
| UAT-05 | | | |
| UAT-06 | | | |
| UAT-07 | | | |
| UAT-08 | | | |
| UAT-09 | | | |
| UAT-10 | | | |
| UAT-11 | | | |
| UAT-12 | | | |
| UAT-13 | | | |
| UAT-14 | | | |
| UAT-15 | | | |
| UAT-16 | | | |

**Product owner sign-off:** ____________________ **Date:** ____________
