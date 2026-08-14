/**
 * Mock data access layer.
 *
 * Everything here is async and returns plain serialisable objects, so each
 * function body can be replaced with a `fetch()` (or a server action / RSC
 * data fetch) without touching a single component.
 */
import { ownsBooking } from "./access";
import { canEdit } from "./config";
import { ACCOUNTS, ADDONS_SEED, BOOKINGS, FLEET, FLIGHTS, LOG_SEED, PASSWORDS } from "./data";
import { cabinOf } from "./seat-map";
import type { Account, Actor, Addons, BookingSummary, BookingView, LogEntry, Session, TripSummary } from "./types";

interface Db {
  seatOverrides: Record<string, string>;
  addons: Record<string, Addons>;
  logs: Record<string, LogEntry[]>;
  /** Fake wall clock, in minutes, so appended audit entries advance believably. */
  clock: number;
}

const STORAGE_KEY = "meridian.db";

function seed(): Db {
  return {
    seatOverrides: {},
    addons: JSON.parse(JSON.stringify(ADDONS_SEED)) as Record<string, Addons>,
    logs: JSON.parse(JSON.stringify(LOG_SEED)) as Record<string, LogEntry[]>,
    clock: 9 * 60 + 42,
  };
}

/**
 * Mutable state standing in for the reservations database, mirrored into
 * `sessionStorage` so a refresh doesn't silently discard the agent's edits.
 * The session in `components/session-provider.tsx` persists the same way, so
 * without this a reload keeps you signed in but reverts every change you made.
 *
 * Scoped to the tab and dropped when it closes, which is the right lifetime for
 * a demo. All of this goes away with the rest of the mock layer once a real
 * backend owns the state.
 */
function load(): Db {
  // No `window` during SSR. Every screen renders its loading state on the
  // server and only fetches after mount, so the client is free to start from
  // stored state without risking a hydration mismatch.
  if (typeof window === "undefined") return seed();
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Db) : seed();
  } catch {
    return seed();
  }
}

const db = load();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* quota or private mode — the demo still works, it just won't survive a reload */
  }
}

function stamp() {
  db.clock += 3;
  const h = Math.floor(db.clock / 60) % 24;
  const m = db.clock % 60;
  const p = (n: number) => (n < 10 ? "0" : "") + n;
  return `18 Aug · ${p(h)}:${p(m)}`;
}

const wait = <T,>(value: T) => Promise.resolve(value);

/**
 * Booking codes key every table in upper case, but they also arrive from a URL
 * segment a guest can type in any case. Every exported function that takes a
 * code normalises it here, on the way in, so a lower-cased code cannot read one
 * record and write another. Everything private below assumes its `code` has
 * already been through this.
 */
const bookingKey = (code: string) => code.toUpperCase();

/** Takes an already-normalised code — see `bookingKey`. */
function view(code: string): BookingView | null {
  const record = BOOKINGS[code];
  if (!record) return null;
  const flight = FLIGHTS[record.flight];
  const layout = FLEET[flight.aircraft];
  const seat = db.seatOverrides[code] ?? record.seat;
  return {
    ...record,
    seat,
    // Replaces the record's `flight` key (a flight number) with the joined Flight.
    flight,
    layout,
    cabin: cabinOf(seat, layout),
    checkedInLabel: record.checkedIn ? "Complete" : "Not checked in",
    addons: db.addons[code],
  };
}

export async function authenticate(email: string, password: string): Promise<Account | null> {
  const key = email.trim().toLowerCase();
  const account = ACCOUNTS[key];
  // One opaque failure for both halves, the way a real endpoint answers.
  if (!account || PASSWORDS[key] !== password) return wait(null);
  return wait(account);
}

/** How long an issued passcode stays valid. */
export const MFA_TTL_MS = 5 * 60 * 1000;

/**
 * Stands in for sending a one-time passcode over SMS/email. A real backend
 * would deliver the code out of band and never return it; the demo hands it
 * back so the verify screen can display it.
 */
export async function sendMfaCode(): Promise<{ otp: string; expiresAt: number }> {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  return wait({ otp, expiresAt: Date.now() + MFA_TTL_MS });
}

export async function listAccounts(): Promise<Account[]> {
  return wait(Object.values(ACCOUNTS));
}

/**
 * Reads one booking on behalf of `viewer`. A record the viewer does not own
 * reads as absent rather than forbidden, so the caller's existing not-found
 * branch covers it and the app never confirms which codes are real.
 *
 * The ownership check lives inside the function body — not at the call site —
 * because this body is what becomes a `fetch()` against a real endpoint, and a
 * server is the only place the check can actually be enforced. While `BOOKINGS`
 * ships in the client bundle this is policy, not a security boundary.
 */
export async function getBooking(code: string, viewer: Session | null): Promise<BookingView | null> {
  if (!ownsBooking(viewer, code)) return wait(null);
  return wait(view(bookingKey(code)));
}

export async function listBookings(): Promise<BookingSummary[]> {
  return wait(
    Object.keys(BOOKINGS).map((code) => {
      const b = view(code)!;
      return {
        code,
        name: b.name,
        route: `${b.flight.no} · ${b.flight.from} — ${b.flight.to} · ${b.flight.date}`,
        sub: `${b.cabin} · Seat ${b.seat} · ${b.checkedIn ? "Checked in" : "Awaiting check-in"}`,
        status: b.flight.status,
        delayed: /delay/i.test(b.flight.status),
      };
    })
  );
}

/** The bookings on one passenger account, in the order the account lists them. */
export async function listTrips(codes: string[]): Promise<TripSummary[]> {
  return wait(
    codes
      .map((code) => view(bookingKey(code)))
      .filter((b): b is BookingView => Boolean(b))
      .map((b) => ({
        code: b.code,
        route: `${b.flight.no} · ${b.flight.fromCity} (${b.flight.from}) → ${b.flight.toCity} (${b.flight.to})`,
        when: `Departs ${b.flight.dep} · ${b.flight.date}`,
        sub: `${b.cabin} · Seat ${b.seat} · ${b.checkedIn ? "Checked in" : "Awaiting check-in"}`,
        status: b.flight.status,
        delayed: /delay/i.test(b.flight.status),
      }))
  );
}

/**
 * Whether `viewer` may change booking `code` — both axes, in order: the record
 * has to be theirs, and the modification window has to still admit them.
 * Mutations return `null` when this fails, standing in for the 403 a real
 * endpoint would answer with.
 *
 * Typed as a predicate so a passing check also proves there is a session to
 * attribute the change to — a write cannot reach the audit log unauthenticated.
 */
function mayWrite(viewer: Session | null, code: string): viewer is Session {
  return viewer !== null && ownsBooking(viewer, code) && canEdit(viewer.role);
}

/** The audit trail for one booking, gated the same way as the booking itself. */
export async function getActivity(code: string, viewer: Session | null): Promise<LogEntry[]> {
  if (!ownsBooking(viewer, code)) return wait([]);
  return wait(db.logs[bookingKey(code)] ?? []);
}

/**
 * How a viewer is named in the audit trail. Derived from the authenticated
 * session rather than passed in by the caller: an audit entry has to be stamped
 * by whoever verified the identity, never by the party being recorded. A real
 * endpoint builds this from the session it just authenticated.
 */
function actorFor(viewer: Session): Actor {
  return viewer.role === "admin"
    ? { name: viewer.name, role: "Agent · SJC ticket counter" }
    : { name: viewer.name, role: "Passenger · self service" };
}

/** Takes an already-normalised code — see `bookingKey`. */
async function appendLog(
  code: string,
  actor: Actor,
  entries: Array<Pick<LogEntry, "action" | "detail" | "source">>
) {
  const made = entries.map((e) => ({ t: stamp(), actor: actor.name, role: actor.role, ...e }));
  db.logs[code] = made.slice().reverse().concat(db.logs[code] ?? []);
  persist();
  return db.logs[code];
}

export async function updateSeat(code: string, seat: string, viewer: Session | null) {
  if (!mayWrite(viewer, code)) return null;
  const id = bookingKey(code);
  const before = view(id)!;
  db.seatOverrides[id] = seat;
  persist();
  const after = view(id)!;
  await appendLog(id, actorFor(viewer), [
    { action: "changed seat", detail: `${before.seat} → ${seat} · ${after.cabin}`, source: "Seat map" },
  ]);
  return after;
}

const EXTRA_LABELS: Record<string, string> = {
  lounge: "Lounge access",
  wifi: "Full-flight Wi-Fi",
  priority: "Priority boarding",
};

/**
 * Commits the edited add-ons and records what changed, in one call.
 *
 * `base` is the snapshot the details page took when it opened; `next` is what
 * the guest has edited since. The difference between them becomes the audit
 * entries. Writing and logging are deliberately a single operation — a change
 * that reaches the record without reaching the audit trail is precisely the
 * gap this screen must not have.
 */
export async function saveBookingDetails(
  code: string,
  base: Addons,
  next: Addons,
  viewer: Session | null
) {
  if (!mayWrite(viewer, code)) return null;
  const id = bookingKey(code);
  db.addons[id] = { ...next };
  persist();

  const changes: Array<Pick<LogEntry, "action" | "detail" | "source">> = [];

  if (next.bags !== base.bags) {
    changes.push({
      action: "updated checked baggage",
      detail: `${base.bags} → ${next.bags} checked bag${next.bags === 1 ? "" : "s"}`,
      source: "Booking details",
    });
  }
  if (next.meal !== base.meal) {
    changes.push({
      action: "updated meal preference",
      detail: `${base.meal} → ${next.meal}`,
      source: "Booking details",
    });
  }
  (Object.keys(EXTRA_LABELS) as Array<keyof Addons>).forEach((k) => {
    if (next[k] !== base[k]) {
      const on = Boolean(next[k]);
      changes.push({
        action: `${on ? "added " : "removed "}${EXTRA_LABELS[k as string].toLowerCase()}`,
        detail: `Extras · ${EXTRA_LABELS[k as string]}${on ? " enabled" : " removed"}`,
        source: "Booking details",
      });
    }
  });
  if (!changes.length) {
    changes.push({ action: "reviewed the booking", detail: "Saved with no field changes", source: "Booking details" });
  }

  const logs = await appendLog(id, actorFor(viewer), changes);
  return { savedAt: logs[0].t, addons: db.addons[id], logs };
}
