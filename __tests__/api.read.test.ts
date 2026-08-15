/**
 * Reading through the data layer. The rule under test throughout: a record the
 * viewer may not see reads exactly like one that does not exist, so nothing the
 * app returns confirms which confirmation codes are real.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { ACCOUNTS } from "@/lib/data";
import { adminSession, AMARA, DANIEL, freshApi, passengerSession } from "./helpers";

type Api = Awaited<ReturnType<typeof freshApi>>;

const OWNED = "KX7T2M";
const DANIELS = "R4J9PL";
const NO_SUCH_CODE = "ZZ9ZZ9";

let api: Api;

beforeEach(async () => {
  api = await freshApi();
});

describe("getBooking", () => {
  it("returns the booking to its owner", async () => {
    const booking = await api.getBooking(OWNED, passengerSession(AMARA));
    expect(booking?.code).toBe(OWNED);
    expect(booking?.name).toBe("Amara Okonkwo");
  });

  it("returns any booking to an agent", async () => {
    const booking = await api.getBooking(DANIELS, adminSession());
    expect(booking?.name).toBe("Daniel Whitfield");
  });

  /** The whole point: refused and absent are the same answer. */
  it("answers a booking that is not yours exactly like one that does not exist", async () => {
    const amara = passengerSession(AMARA);
    const refused = await api.getBooking(DANIELS, amara);
    const missing = await api.getBooking(NO_SUCH_CODE, adminSession());

    expect(refused).toBeNull();
    expect(missing).toBeNull();
    expect(refused).toEqual(missing);
  });

  it("returns null rather than throwing, for every way it can fail", async () => {
    await expect(api.getBooking(DANIELS, passengerSession(AMARA))).resolves.toBeNull();
    await expect(api.getBooking(NO_SUCH_CODE, adminSession())).resolves.toBeNull();
    await expect(api.getBooking(OWNED, null)).resolves.toBeNull();
  });

  it("normalises the code, so a lower-cased URL reads the same record", async () => {
    const amara = passengerSession(AMARA);
    const lower = await api.getBooking(OWNED.toLowerCase(), amara);
    const upper = await api.getBooking(OWNED, amara);
    expect(lower).toEqual(upper);
    expect(lower?.code).toBe(OWNED);
  });

  it("joins the flight, layout and cabin onto the record", async () => {
    const booking = await api.getBooking(DANIELS, adminSession());
    expect(booking?.flight.no).toBe("ME 1187");
    expect(booking?.flight.aircraft).toBe("Boeing 737 MAX 8");
    expect(booking?.layout.length).toBeGreaterThan(0);
    // Seat 2D on a 737 is in rows 1-3 — Meridian First, not the fare class.
    expect(booking?.cabin).toBe("Meridian First");
    expect(booking?.checkedInLabel).toBe("Complete");
  });

  it("labels a booking that has not checked in", async () => {
    const booking = await api.getBooking("PW3D9K", passengerSession(AMARA));
    expect(booking?.checkedIn).toBe(false);
    expect(booking?.checkedInLabel).toBe("Not checked in");
  });
});

describe("getActivity", () => {
  it("returns the trail to someone who may read the booking", async () => {
    const log = await api.getActivity(OWNED, passengerSession(AMARA));
    expect(log.length).toBeGreaterThan(0);
    expect(log[0]).toHaveProperty("actor");
  });

  it("returns an empty trail rather than an error to everyone else", async () => {
    await expect(api.getActivity(DANIELS, passengerSession(AMARA))).resolves.toEqual([]);
    await expect(api.getActivity(OWNED, null)).resolves.toEqual([]);
    await expect(api.getActivity(NO_SUCH_CODE, adminSession())).resolves.toEqual([]);
  });
});

describe("listTrips", () => {
  it("keeps the order the account lists its bookings in", async () => {
    const codes = ACCOUNTS[AMARA].codes;
    expect(codes).toEqual(["KX7T2M", "PW3D9K"]);
    const trips = await api.listTrips(codes);
    expect(trips.map((t) => t.code)).toEqual(codes);
  });

  it("drops a code with no booking behind it instead of failing the list", async () => {
    const trips = await api.listTrips([NO_SUCH_CODE, OWNED]);
    expect(trips.map((t) => t.code)).toEqual([OWNED]);
  });

  it("returns nothing for an account with no bookings", async () => {
    await expect(api.listTrips([])).resolves.toEqual([]);
  });

  it("summarises the trip the way the card reads it", async () => {
    const [trip] = await api.listTrips([DANIELS]);
    expect(trip.route).toBe("ME 1187 · San José (SJC) → Chicago (ORD)");
    expect(trip.when).toBe("Departs 06:20 · Wed 19 Aug 2026");
    expect(trip.sub).toBe("Meridian First · Seat 2D · Checked in");
    expect(trip.delayed).toBe(false);
  });
});

describe("listBookings", () => {
  it("lists every booking for the agent workspace", async () => {
    const rows = await api.listBookings();
    expect(rows.map((r) => r.code).sort()).toEqual(["KX7T2M", "PW3D9K", "R4J9PL", "TQ8M5V"]);
  });

  it("flags exactly the delayed flights", async () => {
    const rows = await api.listBookings();
    const delayed = rows.filter((r) => r.delayed).map((r) => r.code);
    // ME 419 (PW3D9K) and ME 706 (TQ8M5V) are the two "Delayed …" flights.
    expect(delayed.sort()).toEqual(["PW3D9K", "TQ8M5V"]);
    for (const row of rows) expect(row.delayed).toBe(/delay/i.test(row.status));
  });
});

describe("authenticate", () => {
  it("returns the account for a correct pair", async () => {
    const account = await api.authenticate(AMARA, "amara-flies-2026");
    expect(account?.name).toBe("Amara Okonkwo");
    expect(account?.role).toBe("passenger");
  });

  it("fails the same way for a bad password and an unknown email", async () => {
    const wrongPassword = await api.authenticate(AMARA, "not-the-password");
    const noSuchAccount = await api.authenticate("nobody@example.com", "amara-flies-2026");
    expect(wrongPassword).toBeNull();
    expect(noSuchAccount).toBeNull();
    expect(wrongPassword).toEqual(noSuchAccount);
  });

  it("is forgiving about the email and strict about the password", async () => {
    await expect(api.authenticate("  A.Okonkwo@Gmail.com  ", "amara-flies-2026")).resolves.not.toBeNull();
    await expect(api.authenticate(AMARA, "Amara-Flies-2026")).resolves.toBeNull();
  });

  it("never hands a password back with the account", async () => {
    const account = await api.authenticate(DANIEL, "daniel-flies-2026");
    expect(account).not.toBeNull();
    expect(Object.keys(account!)).not.toContain("password");
    expect(JSON.stringify(account)).not.toContain("daniel-flies-2026");
  });

  it("keeps passwords out of the account directory too", async () => {
    const accounts = await api.listAccounts();
    expect(accounts).toHaveLength(4);
    expect(JSON.stringify(accounts)).not.toContain("-2026");
  });
});
