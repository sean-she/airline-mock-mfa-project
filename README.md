# Meridian Airways — Passenger Services Portal

A front-end demo of an airline passenger-services portal: email/password sign-in
followed by a mocked multi-factor step, then seat selection, booking details and
add-ons for a small set of fixture bookings.

---

## Technologies used

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.3 (App Router, TypeScript) |
| UI runtime | React 19.2 |
| Styling | Tailwind CSS v4 |
| Components | shadcn-style primitives |
| OTP input | `input-otp` (the six-box passcode field) |
| Toasts | `sonner` |
| Tests | Vitest 4 + React Testing Library + `jsdom` |

No database, no auth provider, no HTTP server of its own — state lives in React
context plus `sessionStorage`.

---

## Setup / install

Requirements: **Node.js 20+** (developed on Node 22.18) and npm.

```bash
git clone https://github.com/sean-she/airline-mock-mfa-project.git
cd airline-mock-mfa-project
npm install
```

Nothing else to configure — there are no environment variables, API keys or
services to stand up.

---

## Running locally

```bash
npm run dev      # dev server at http://localhost:3000
npm run build    # production build
npm start        # serve the production build
npm run lint     # ESLint
npm test         # Vitest, single run
npm run test:watch
```

Open <http://localhost:3000>; unauthenticated visits land on `/login`.

---

## Mock users, credentials and roles

| Email | Password | Role | Second factor | Bookings owned |
| --- | --- | --- | --- | --- |
| `ops.kim@meridianair.com` | `kenji-ops-2026` | admin (agent) | authenticator app | — (may open any) |
| `a.okonkwo@gmail.com` | `amara-flies-2026` | passenger | text message | `KX7T2M`, `PW3D9K` |
| `d.whitfield@northline.co` | `daniel-flies-2026` | passenger | text message | `R4J9PL` |
| `praghu@studioaxis.io` | `priya-flies-2026` | passenger | email code | `TQ8M5V` |

Defined in `ACCOUNTS` / `PASSWORDS` in `lib/data.ts`. The login screen lists all
four under **Demo credentials** — clicking a row fills the form.

**What each role sees**

- **admin** — lands on `/lookup`, can look up *any* booking by confirmation code,
  can edit even after the self-service window closes, and sees the staff-only
  activity log.
- **passenger** — lands on `/bookings`, sees only the trips on their own account,
  and is read-only while the modification window is closed.

`/signup` exists and validates its fields but **does not create an account** —
`ACCOUNTS` is a fixed fixture set, so a valid submission flashes a notice and
returns to `/login`.

---

## Testing the login / MFA flow

There is no SMS, email or authenticator app behind the second factor, so the
passcode is generated in the browser and displayed to you.

**Happy path**

1. Go to <http://localhost:3000> → redirected to `/login`.
2. Pick a row under **Demo credentials** (or type an email/password from the
   table above) and submit.
3. You're sent to `/verify`. The screen shows the issued code in a
   **"Demo · your code"** panel, with the delivery channel matching the
   account's factor (app / text / email).
4. Type those six digits into the boxes. On success you land on the role's home:
   `/lookup` for the agent, `/bookings` for a passenger.

**Things to Try**

| Try this | Expected |
| --- | --- |
| Wrong password on `/login` | Rejected at the password step; no code issued |
| Fewer than 6 digits | Treated as *incomplete* — no verdict yet |
| Wrong 6-digit code | Rejected as a mismatch, stays on `/verify` |
| Wait past 5 minutes, then submit any code | Rejected as **expired** — expiry is reported before equality, so a dead code always reads as dead |
| **Resend / Refresh code** | New random code, clock restarts, the previous code stops working |
| Refresh `/verify` mid-flow | Same code survives (it's on the session record in `sessionStorage`) |
| Visit `/bookings` or `/lookup` before verifying | Redirected back out — the gate requires `verified === true` |
| Passenger opens another passenger's code, e.g. `/bookings/R4J9PL` as Amara | Redirected exactly as if the booking did not exist |
| Agent opens the same code | Allowed — reading any booking is the job |
| Lowercase URL, e.g. `/bookings/r4j9pl` | Compared upper-cased, so it cannot slip past the guard |

Automated coverage for the same rules lives in `__tests__/` (`mfa.test.ts`,
`verify.test.tsx`, `access.test.ts`, `app-layout.test.tsx`); run `npm test`.

---

## Key design decisions and assumptions

**1. Mock API, real shape.** Every read and write goes through an `async`
function in `lib/api.ts`. Each body is meant to be swapped for a `fetch()`
without touching the callers.

**2. Auth is two steps against one session record.** `authenticate()` +
`beginMfa()` write `meridian.session` with `verified: false`; `completeMfa()`
flips it. Nothing behind the login renders until that flag is set.

**3. Two `sessionStorage` keys**, because they hold different data and have
different lifetimes:

| Key | Written by | Holds | Cleared when |
| --- | --- | --- | --- |
| `meridian.session` | `session-provider.tsx` | Who you are, the issued passcode, `verified` | Sign-out, or closing the tab |
| `meridian.db` | `lib/api.ts` | Seat/addon/audit mutations — the mutable half of the reservations database | Closing the tab (sign-out leaves it) |

`meridian.session` is per-user; `meridian.db` stands in for shared server state,
so signing out and back in as someone else still shows the first user's edits.
Both are tab-scoped and read after mount (SSR has no `window`).

**4. Passcode rules live in `lib/mfa.ts`.** `checkOtp` answers
*incomplete → expired → mismatch*, so an expired code is never reported as a
typo. Codes are 6 digits with a 5-minute TTL.

**5. Access is three independent checks** — role, ownership, edit window —
deny-by-default. An agent passes any ownership check but is refused `/bookings`;
a passenger is refused `/lookup`. Checks run at the route and again in
`lib/api.ts`. A booking that isn't yours redirects exactly like one that doesn't
exist. See [Appendix A](#appendix-a--who-can-see-and-change-what).

**6. The edit window is separate from role.** When `MODIFY_WINDOW_OPEN` is false,
passengers go read-only while agents can still change a booking.

**7. Writes are attributed.** One audit entry per changed field, newest first.

**Assumptions:** four accounts and four bookings; one session per tab; the demo
passcode is shown on screen; the modification window is a compile-time constant.

---

## Known limitations

- **Not a security boundary.** Passwords are plaintext in `lib/data.ts`,
  `BOOKINGS` ships inside the client bundle, every check runs in the browser, and
  there is no cookie, token or server-side guard. What the code buys is a policy
  written down in one legible place, in a shape that survives the move to a
  server.
- **The MFA code is displayed on screen** and generated client-side — there is no
  SMS, email or TOTP integration, and the per-account "factor" is only a label.
- **No persistence beyond the tab.** Edits are mirrored into `sessionStorage`;
  closing the tab discards them and resets to the fixtures. Nothing is shared
  between browsers or users.
- **No account creation.** `/signup` validates but does not add to `ACCOUNTS`;
  there is no password reset, email verification, rate limiting or lockout after
  repeated failures.
- **Fixed fixtures.** Four accounts, four bookings, a handful of flights and seat
  maps. No search beyond confirmation-code lookup, no payments, no real fare or
  availability logic.
- **`MODIFY_WINDOW_OPEN` is a `const`**, so the open-window behaviour can't be
  toggled at runtime — tests reach it via `freshApi({ windowOpen: true })` in
  `__tests__/helpers.ts`.
- **Client-only route gating** means a protected screen can flash its redirect
  rather than being blocked before render; real enforcement belongs in
  `proxy.ts` with a cookie session.

**To make it real:** replace `authenticate` / `sendMfaCode` in `lib/api.ts` with
server endpoints, move the route guard to `proxy.ts` backed by a cookie session,
and re-apply the same ownership and edit-window checks server-side.

---

## Project layout

```
app/            routes (App Router)
components/     UI — screens' building blocks, plus the session/toast providers
hooks/          per-route state (booking data, role flags)
lib/            the non-visual half: data, mock API, and the policy modules
__tests__/      Vitest + React Testing Library suite
public/         static SVGs (stock Next.js assets)
```

### `app/` — routes

Two route groups, split by whether you're signed in. The group in parentheses
doesn't appear in the URL; it exists so each half can own a layout.

| Path | Route | What's there |
| --- | --- | --- |
| `app/layout.tsx` | — | Root layout: fonts, `globals.css`, and the `SessionProvider` / `ToastProvider` wrappers |
| `app/page.tsx` | `/` | Redirects to `/login` |
| `app/globals.css` | — | Tailwind v4 theme: color tokens, font stacks, custom utilities |
| `app/(auth)/login/page.tsx` | `/login` | Email + password, with the demo-credential list |
| `app/(auth)/signup/page.tsx` | `/signup` | Validating form that intentionally creates nothing |
| `app/(auth)/verify/page.tsx` | `/verify` | Six-box passcode entry, demo code panel, countdown, resend |
| `app/(app)/layout.tsx` | — | **The gate.** Requires `verified === true`, then `canAccess()`; renders nothing while redirecting |
| `app/(app)/lookup/page.tsx` | `/lookup` | Agent home — find any booking by confirmation code |
| `app/(app)/bookings/page.tsx` | `/bookings` | Passenger home — trips on your own account |
| `app/(app)/bookings/[code]/page.tsx` | `/bookings/:code` | Booking overview |
| `app/(app)/bookings/[code]/seats/page.tsx` | `/bookings/:code/seats` | Seat map and seat change |
| `app/(app)/bookings/[code]/details/page.tsx` | `/bookings/:code/details` | Passenger details, preferences, add-ons |

### `lib/` — data, mock API, policy

| File | What's there |
| --- | --- |
| `data.ts` | Fixtures: `ACCOUNTS`, `PASSWORDS` (kept off `Account` so a password can't ride into the session), `BOOKINGS`, flights, seat maps, baggage allowances |
| `api.ts` | The async mock data layer — `authenticate`, `sendMfaCode`, `getBooking`, `listBookings`, `listTrips`, `updateSeat`, `saveBookingDetails`, `getActivity`. Each body is a `fetch()` waiting to happen; each read/write re-checks the viewer. Owns the `meridian.db` mirror |
| `access.ts` | `ROLE_HOME`, `ROUTE_RULES`, `canAccess()`, `ownsBooking()` — route patterns matched a segment at a time, deny-by-default |
| `mfa.ts` | `OTP_LENGTH`, `checkOtp()` (incomplete → expired → mismatch), `countdown()` for the mm:ss display |
| `config.ts` | `MODIFY_WINDOW_OPEN` and `canEdit(role)` |
| `types.ts` | `Role`, `MfaMethod`, `Tier`, `SeatStatus`, `Account`, `Session`, booking/log shapes |
| `seat-map.ts` | Per-tier seat geometry (`dims`), status palette, and the inline styles a rendered seat is built from |
| `utils.ts` | `cn()` class merging, `shortName()`, `initialsOf()` |

### `hooks/`

| File | What's there |
| --- | --- |
| `use-booking.ts` | Per-route booking state and **the only thing that writes it** — every mutation is followed by the same reconciliation (re-read the booking *and* its audit trail), which the two screens previously did differently |
| `use-role.ts` | `role`, `isAdmin`, `isPassenger`, `canEdit` for UI branching — presentation only; access is enforced in the route gate |

### `components/`

Providers and app chrome:

| File | What's there |
| --- | --- |
| `session-provider.tsx` | Session context, `meridian.session` in `sessionStorage`, `beginMfa` / `completeMfa` / sign-out |
| `toast.tsx` | Toast context over `sonner` |
| `app-header.tsx` | Signed-in header, role-dependent nav (agent links vs. passenger links; some are labelled stubs) |
| `wordmark.tsx`, `eyebrow.tsx`, `panel.tsx`, `gold-cta.tsx`, `warn-banner.tsx` | Small design primitives, local rather than shadcn where the shadcn component's structure fights the design |
| `booking-row.tsx` | One trip in a list |

Feature folders:

| Folder | What's there |
| --- | --- |
| `components/auth/` | `brand-panel.tsx` (split-screen left half), `demo-credentials.tsx` (click-to-fill list), `otp-input.tsx` (the six boxes) |
| `components/booking/` | `booking-page-shell.tsx` (shared chrome + loading frame), `itinerary-rail.tsx`, `passenger-panel.tsx`, `preferences-panel.tsx`, `baggage-panel.tsx`, `booking-actions.tsx`, `activity-log.tsx` (agent-only) |
| `components/seat-map/` | `seat-map.tsx`, `seat-legend.tsx`, `seat-change-dialog.tsx` |
| `components/ui/` | shadcn-style primitives on `@base-ui/react`: `button`, `dialog`, `field`, `input`, `input-otp`, `label`, `select`, `separator`, `sonner` |

### `__tests__/`

The suite is written to be read as much as run — the access model, the write
rules and the MFA lifecycle are all policy, and this is where that policy is
stated in full.

| File | What it pins |
| --- | --- |
| `access.test.ts` | Deny-by-default, role and ownership, and a matrix of every route against every demo account |
| `api.write.test.ts` | Who may write, with the window closed and open, and that a refusal leaves no trace |
| `api.read.test.ts` | A booking that isn't yours reads exactly like one that doesn't exist |
| `api.audit.test.ts` | One entry per changed field, newest first, attributed from the session |
| `api.persistence.test.ts` | The `sessionStorage` mirror, and that a run's edits never reach the fixtures |
| `mfa.test.ts` | Six digits, a five-minute life, and an expired code that reads as expired |
| `fixtures.test.ts` | The joins `lib/data.ts` has to keep — two screens index into it without a fallback |
| `seat-map.test.ts` | Per-tier seat geometry and the labels derived from a seat |
| `use-booking.test.tsx` | Every landed mutation re-reads the booking *and* its audit trail |
| `app-layout.test.tsx` | The gate redirects, and renders nothing at all while it does |
| `signup.test.tsx`, `lookup.test.tsx`, `verify.test.tsx` | The three screens with logic of their own |
| `helpers.ts` | `freshApi()` — `lib/api.ts` captures its database at import, so tests re-import it here rather than importing it plainly; `freshApi({ windowOpen: true })` is the only way to see passenger edits allowed |

`vitest.setup.ts` stubs `ResizeObserver` and `document.elementFromPoint`, which
jsdom lacks and `input-otp` needs.

### Config files

`next.config.ts`, `tsconfig.json` (path alias `@/*` → repo root),
`eslint.config.mjs`, `postcss.config.mjs` (Tailwind v4),
`vitest.config.mts` + `vitest.setup.ts`, `components.json` (shadcn CLI).

---

## Appendix A — who can see and change what

After MFA, a signed-in user still cannot open every page or edit every booking.
The app runs three separate checks, in this order:

1. **Role** — is this kind of user allowed on this screen?
2. **Ownership** — if the URL has a confirmation code, is that booking theirs?
3. **Edit window** — if they are trying to change something, is self-service
   still open? (Agents can always edit; that is what the airport desk is for.)

Role and ownership decide whether you **see** a page. The edit window decides
whether you can **change** a booking you can already see. They are separate so
a passenger hitting `/lookup` is not treated the same as a passenger hitting
someone else's booking, and neither is treated the same as a closed
modification window.

Rules live in `lib/access.ts` (role + ownership) and `lib/config.ts` (edit
window). `__tests__/access.test.ts` is the matrix of every route against every
demo account.

### What each role is allowed

| Check | admin (agent) | passenger |
| --- | --- | --- |
| **Role** | `/lookup` only — **not** `/bookings` (they own no trips to list) | `/bookings` only — **not** `/lookup` (no searching the whole table) |
| **Ownership** | Any confirmation code | Only codes on their own account |
| **Edit window** | Always | Only while `MODIFY_WINDOW_OPEN` is `true` (currently read-only) |

Both roles may open `/bookings/[code]` and its `seats` / `details` pages. Role
allows both; ownership is what separates Amara's booking from Daniel's.

### When the user isn't allowed

The first table is who may do what. This one is what the app does instead,
depending on *why* they aren't allowed:

| Why | What the app does | Example |
| --- | --- | --- |
| Wrong kind of user | Redirect to that role's home | A passenger who opens `/lookup` lands on `/bookings` |
| Not their booking | Redirect as if the booking does not exist | Amara opening `/bookings/R4J9PL` (Daniel's trip) |
| Self-service closed | Stay on the page, read-only; a write is refused | A passenger trying to change a seat while the window is closed |
