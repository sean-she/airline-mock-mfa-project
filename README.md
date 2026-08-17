# Meridian Airways — Passenger Services Portal

A front-end demo of an airline passenger-services portal: email/password sign-in
followed by a mocked multi-factor step, then seat selection, booking details and
add-ons for a small set of fixture bookings. There is no backend — every "API"
call is an async function in `lib/api.ts` reading from `lib/data.ts`, with
mutations mirrored into `sessionStorage`.

---

## Technologies used

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.3 (App Router, TypeScript) |
| UI runtime | React 19.2 |
| Styling | Tailwind CSS v4 (via `@tailwindcss/postcss`) |
| Components | shadcn-style primitives built on `@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge` |
| Icons | `lucide-react` |
| OTP input | `input-otp` (the six-box passcode field) |
| Toasts | `sonner` |
| Tests | Vitest 4 + React Testing Library + `jsdom` |
| Lint | ESLint 9 with `eslint-config-next` |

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

**Cases worth exercising**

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

**1. The mock data layer is shaped like a real one.** Every read and write goes
through an `async` function in `lib/api.ts` that returns a promise after a small
delay. Each body is meant to be swapped for a `fetch()` without touching the
callers.

**2. Auth is two steps against one session record.** `meridian.session` in
`sessionStorage`, managed by `components/session-provider.tsx`:
`authenticate()` checks the password pair and `beginMfa()` writes the session
with `verified: false`; `completeMfa()` flips it to `true`. Nothing behind the
login renders until that flag is set.

**3. Two `sessionStorage` keys, because two different things persist.** They are
written by different modules, hold different data and have different lifetimes,
so collapsing them into one record would tie the two together for no reason.

| Key | Written by | Holds | Cleared when |
| --- | --- | --- | --- |
| `meridian.session` | `components/session-provider.tsx` | Who you are: email, name, role, owned codes, the issued passcode + its expiry, and `verified` | Sign-out (`persist(null)` removes it), or closing the tab |
| `meridian.db` | `lib/api.ts` | What you changed: `seatOverrides`, `addons`, audit `logs`, and the demo clock — the mutable half of the reservations database | Closing the tab (sign-out leaves it alone) |

The split maps to the two things a real deployment would separate anyway: one is
a session cookie, the other is a database. `meridian.session` is per-user and
disappears with them; `meridian.db` stands in for shared server state, so signing
out and back in as someone else correctly still shows the edits the first user
made. Keeping the passcode on the session record (rather than in module state) is
also what lets a refresh of `/verify` keep showing the same code instead of
stranding you.

Both exist for the same underlying reason — a reload would otherwise silently
discard work — and both are read lazily after mount, since `window` doesn't exist
during SSR and the hydrating render has to match the server's empty one. Both are
tab-scoped on purpose: that's the right lifetime for a demo, and it means one
browser can hold several independent sessions in separate tabs for testing roles
side by side.

**4. Passcode rules live apart from the screen that renders them.** `checkOtp` in
`lib/mfa.ts` answers *incomplete → expired → mismatch*, in that order, so an
expired code is never reported as a typo. Codes are 6 digits with a 5-minute TTL
(`OTP_LENGTH`, `MFA_TTL_MS`), and `checkOtp` takes `now` as an argument so the
boundary is testable.

**5. Access is three independent questions**, because they fail for different
reasons and a reviewer should see which one denied a request:

| Axis | Question | Lives in |
| --- | --- | --- |
| Role | What kind of user is this? | `ROUTE_RULES[route].roles` |
| Ownership | Is this booking theirs? | `ROUTE_RULES[route].requiresOwnership` + `ownsBooking()` |
| Edit window | May a change still be made? | `canEdit()` in `lib/config.ts` |

`canAccess()` in `lib/access.ts` is **deny-by-default on both** of the first two:
a route missing from `ROUTE_RULES` is denied, and a route declaring
`requiresOwnership` is denied unless the `[code]` segment is in `session.codes`.

The two roles are **not** one scale of "more" and "less" privileged — each is
denied something the other gets. An agent passes any ownership check but is
refused `/bookings`; a passenger owns codes but is refused `/lookup`. Ownership
is also the only axis that asks *which* user rather than *what kind*, so two
passengers on the identical URL get opposite answers. See
[Appendix A](#appendix-a--the-three-access-axes-in-detail).

**6. The edit window is deliberately separate from role.** `MODIFY_WINDOW_OPEN`
(currently `false`) is the airline's self-service cutoff; when it closes,
passengers drop to read-only while agents can still make the change — that is
what the airport desk is for. So edit affordances gate on `canEdit`, and
`isAdmin` is reserved for staff-only surfaces such as the activity log.

**7. Checks are enforced twice** — once at the route in `app/(app)/layout.tsx`, and
again inside the `lib/api.ts` functions that read or mutate a booking. The second
pass is the one that survives the move to a server.

**8. Denial is indistinguishable from absence.** A booking that isn't yours
redirects exactly like one that doesn't exist, and `getBooking` returns `null`
rather than an error, so the app never confirms which confirmation codes are
real.

**9. Writes are attributed.** A mutation requires a session to attribute the change
to, and the audit trail records one entry per changed field, newest first.

**Assumptions made for the demo:** a fixed set of four accounts and four
bookings; one session per browser tab (`sessionStorage`, so closing the tab signs
you out); the demo passcode is intentionally shown on screen because no delivery
channel exists; and the modification window is a compile-time constant rather
than a per-booking timestamp.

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
| `access.test.ts` | Deny-by-default, both axes, and a matrix of every route against every demo account |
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

## Appendix A — the three access axes in detail

Expands on design decision **5. Access is three independent questions** above. The rules themselves
are `lib/access.ts` and `lib/config.ts`; the matrix of every route against every
demo account is `__tests__/access.test.ts`.

### How each role clears each axis

| Axis | admin (agent) | passenger |
| --- | --- | --- |
| **Role** | Passes `/lookup`; **denied `/bookings`** — the personal trip list isn't theirs to have | Passes `/bookings`; **denied `/lookup`** — no searching the whole reservation table |
| **Ownership** | Exempt — `ownsBooking()` returns `true` for any code before it ever consults `session.codes` | Passes only for codes in their own `session.codes`; any other code is denied |
| **Edit window** | Passes regardless — `canEdit()` short-circuits on `role === "admin"` | Passes only while `MODIFY_WINDOW_OPEN` is `true`; currently read-only |

Both roles share `/bookings/[code]` and its `seats` / `details` sub-routes: the
role axis admits both, and ownership is what separates them there.

### Why the exemptions are shaped this way

- **Agents own no bookings.** `ACCOUNTS["ops.kim@meridianair.com"].codes` is `[]`,
  so an agent's access to a record comes entirely from the `role === "admin"`
  branch in `ownsBooking()`, never from a list. That is why the agent's home is a
  lookup screen rather than a trip list — there is nothing to list.
- **Agents are exempt from ownership, not from the role axis.** Being staff does
  not make `/bookings` reachable. A superset-of-passenger model would have handed
  the agent a personal trip list they have no business having.
- **The edit-window exemption is about the desk, not seniority.** Once
  self-service closes a passenger drops to read-only, while an agent can still
  make the change on their behalf.

### One user versus another

Ownership is the only axis that asks *which* user rather than *what kind*, which
is why `canAccess()` takes the whole `Session` rather than a `Role` — a caller
cannot check the role axis and forget the other. So two passengers hitting the
identical URL get opposite answers: `/bookings/R4J9PL` resolves for Daniel and is
denied for Amara, though both are passengers and both cleared MFA. Codes are
compared upper-cased on both sides, so `/bookings/r4j9pl` cannot slip past a
check the canonical form just failed.

The same asymmetry reaches the audit trail: `actorFor()` stamps an agent's change
as *"Agent · SJC ticket counter"* and a passenger's as *"Passenger · self
service"*, derived from the verified session rather than passed in by the caller
— so the record shows which kind of actor made each change, and the party being
recorded never names itself.

### What denial looks like, per axis

| Axis | On failure |
| --- | --- |
| Role | Redirect to that role's `ROLE_HOME` |
| Ownership | Redirect exactly as for a booking that does not exist |
| Edit window | No redirect — the screen renders read-only with a notice, and `mayWrite()` in `lib/api.ts` returns `null` (standing in for a 403) if a write is attempted anyway |
