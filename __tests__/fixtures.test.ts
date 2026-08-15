/**
 * Invariants the fixture set has to keep.
 *
 * `lib/api.ts` and the auth screens join these tables by key and, in a couple
 * of places, without a fallback — a booking whose flight number has a typo, or
 * an account holding a code no booking exists under, would crash a screen
 * rather than degrade. Nothing here guards runtime behaviour; it guards the
 * next person who adds a booking.
 */
import { describe, expect, it } from "vitest";
import {
  ACCOUNTS,
  ADDONS_SEED,
  BOOKINGS,
  FLEET,
  FLIGHTS,
  LOG_SEED,
  MEAL_OPTIONS,
  PASSWORDS,
} from "@/lib/data";

const bookings = Object.entries(BOOKINGS);
const accounts = Object.entries(ACCOUNTS);

describe("booking joins", () => {
  it.each(bookings)("%s books a flight that exists", (_code, booking) => {
    expect(FLIGHTS[booking.flight]).toBeDefined();
  });

  it.each(Object.entries(FLIGHTS))("%s flies an aircraft the fleet knows", (_no, flight) => {
    expect(FLEET[flight.aircraft]).toBeDefined();
  });

  /**
   * `view()` in lib/api.ts reads `db.addons[code]` with no fallback, so a
   * booking with no seeded add-ons would hand `undefined` to the details panel.
   */
  it.each(bookings)("%s has seeded add-ons", (code) => {
    expect(ADDONS_SEED[code as keyof typeof ADDONS_SEED]).toBeDefined();
  });

  it.each(bookings)("%s has a seeded audit trail", (code) => {
    expect(LOG_SEED[code]).toBeDefined();
    expect(LOG_SEED[code].length).toBeGreaterThan(0);
  });

  /**
   * A booking's seat has to land in a row its aircraft actually has, or
   * `cabinOf` silently falls back to "Main Cabin" and a first-class passenger
   * reads as economy everywhere the cabin is shown.
   */
  it.each(bookings)("%s is seated in a row its aircraft has", (_code, booking) => {
    const row = parseInt(booking.seat, 10);
    const layout = FLEET[FLIGHTS[booking.flight].aircraft];
    expect(layout.some((section) => section.rows.includes(row))).toBe(true);
  });

  it.each(bookings)("%s preselects a meal that is on the menu", (code) => {
    expect(MEAL_OPTIONS).toContain(ADDONS_SEED[code as keyof typeof ADDONS_SEED].meal);
  });
});

describe("account joins", () => {
  /**
   * `maskedPhone` on /verify does `BOOKINGS[session.codes[0]].phone` with no
   * guard, so an account carrying a code that resolves to nothing would throw
   * on the verify screen — before the user has any way back.
   */
  it.each(accounts)("%s only holds codes that resolve to a booking", (_email, account) => {
    for (const code of account.codes) expect(BOOKINGS[code]).toBeDefined();
  });

  it.each(accounts)("%s has a password", (email) => {
    expect(PASSWORDS[email]).toBeDefined();
  });

  it("has no password without an account behind it", () => {
    for (const email of Object.keys(PASSWORDS)) expect(ACCOUNTS[email]).toBeDefined();
  });

  it("gives agents no bookings of their own", () => {
    for (const [, account] of accounts) {
      if (account.role === "admin") expect(account.codes).toEqual([]);
    }
  });

  it("reaches every booking from exactly one passenger account", () => {
    const owned = accounts.flatMap(([, account]) => account.codes);
    expect(new Set(owned).size).toBe(owned.length);
    expect([...owned].sort()).toEqual(Object.keys(BOOKINGS).sort());
  });

  it("keys every account by its own lower-cased email, the way authenticate() looks it up", () => {
    for (const [key, account] of accounts) {
      expect(key).toBe(key.toLowerCase());
      expect(account.email).toBe(key);
    }
  });
});

describe("confirmation codes", () => {
  it("are six upper-case alphanumerics, matching the lookup field", () => {
    for (const [code, booking] of bookings) {
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
      expect(booking.code).toBe(code);
    }
  });

  it("key every table the same way", () => {
    const codes = Object.keys(BOOKINGS).sort();
    expect(Object.keys(ADDONS_SEED).sort()).toEqual(codes);
    expect(Object.keys(LOG_SEED).sort()).toEqual(codes);
  });
});
