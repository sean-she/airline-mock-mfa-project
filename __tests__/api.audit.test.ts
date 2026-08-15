/**
 * The audit trail.
 *
 * `saveBookingDetails` writes the record and records what changed in one call,
 * because a change that reaches the booking without reaching the trail is
 * precisely the gap the details screen must not have. These tests run as an
 * agent, since with the modification window closed nobody else may write.
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { Addons } from "@/lib/types";
import { adminSession, AMARA, freshApi, passengerSession } from "./helpers";

type Api = Awaited<ReturnType<typeof freshApi>>;

const CODE = "KX7T2M";
const agent = adminSession();

let api: Api;
let base: Addons;
let seeded: number;

beforeEach(async () => {
  api = await freshApi();
  const booking = await api.getBooking(CODE, agent);
  base = { ...booking!.addons };
  seeded = (await api.getActivity(CODE, agent)).length;
});

describe("what gets recorded", () => {
  it("records a save that changed nothing rather than recording nothing", async () => {
    const result = await api.saveBookingDetails(CODE, base, { ...base }, agent);

    expect(result!.logs).toHaveLength(seeded + 1);
    expect(result!.logs[0]).toMatchObject({
      action: "reviewed the booking",
      detail: "Saved with no field changes",
      source: "Booking details",
    });
  });

  it("records one entry per changed field", async () => {
    const result = await api.saveBookingDetails(CODE, base, { ...base, bags: 2, priority: true }, agent);

    expect(result!.logs).toHaveLength(seeded + 2);
    expect(result!.logs.slice(0, 2).map((e) => e.action)).toEqual([
      "added priority boarding",
      "updated checked baggage",
    ]);
  });

  it("counts one bag in the singular and everything else in the plural", async () => {
    const emptied = await api.saveBookingDetails(CODE, base, { ...base, bags: 0 }, agent);
    expect(emptied!.logs[0].detail).toBe("1 → 0 checked bags");

    const refilled = await api.saveBookingDetails(CODE, { ...base, bags: 0 }, { ...base, bags: 1 }, agent);
    expect(refilled!.logs[0].detail).toBe("0 → 1 checked bag");
  });

  it("names the meal on both sides of the change", async () => {
    const result = await api.saveBookingDetails(CODE, base, { ...base, meal: "Kosher (KSML)" }, agent);

    expect(result!.logs[0]).toMatchObject({
      action: "updated meal preference",
      detail: "No meal preselected → Kosher (KSML)",
      source: "Booking details",
    });
  });

  it("says added or removed for an extra, on both the action and the detail", async () => {
    const added = await api.saveBookingDetails(CODE, base, { ...base, lounge: true }, agent);
    expect(added!.logs[0]).toMatchObject({
      action: "added lounge access",
      detail: "Extras · Lounge access enabled",
    });

    // Wi-Fi ships enabled on this booking, so turning it off is the removal.
    const removed = await api.saveBookingDetails(CODE, added!.addons, { ...added!.addons, wifi: false }, agent);
    expect(removed!.logs[0]).toMatchObject({
      action: "removed full-flight wi-fi",
      detail: "Extras · Full-flight Wi-Fi removed",
    });
  });

  it("logs a seat move with the cabin recomputed after the move", async () => {
    const result = await api.updateSeat(CODE, "2D", agent);

    expect(result!.cabin).toBe("Meridian First");
    const [entry] = await api.getActivity(CODE, agent);
    expect(entry).toMatchObject({
      action: "changed seat",
      // 14A is Main Cabin, 2D is not: the cabin named here is the new one.
      detail: "14A → 2D · Meridian First",
      source: "Seat map",
    });
  });
});

describe("ordering", () => {
  it("puts the newest entry first and leaves the seeded history below", async () => {
    const result = await api.saveBookingDetails(
      CODE,
      base,
      { ...base, bags: 2, meal: "Kosher (KSML)", lounge: true, wifi: false },
      agent
    );

    expect(result!.logs.slice(0, 4).map((e) => e.action)).toEqual([
      "removed full-flight wi-fi",
      "added lounge access",
      "updated meal preference",
      "updated checked baggage",
    ]);
    expect(result!.logs[4].action).toBe("completed check-in"); // top of the seeded trail
    expect(result!.logs).toHaveLength(seeded + 4);
  });

  it("stamps a batch in the order the changes were applied", async () => {
    const result = await api.saveBookingDetails(
      CODE,
      base,
      { ...base, bags: 2, meal: "Kosher (KSML)", lounge: true, wifi: false },
      agent
    );

    // The fake clock starts at 09:42 and advances three minutes per entry, so
    // the batch reads newest-first while the timestamps run backwards.
    expect(result!.logs.slice(0, 4).map((e) => e.t)).toEqual([
      "18 Aug · 09:54",
      "18 Aug · 09:51",
      "18 Aug · 09:48",
      "18 Aug · 09:45",
    ]);
    expect(result!.savedAt).toBe("18 Aug · 09:54");
  });

  it("keeps the clock on a 24-hour dial", async () => {
    // 286 entries at three minutes each carries 09:42 exactly to midnight.
    let last = "";
    for (let i = 0; i < 286; i++) {
      const result = await api.saveBookingDetails(CODE, base, { ...base }, agent);
      last = result!.savedAt;
      expect(last).not.toMatch(/ 2[4-9]:/);
    }
    expect(last).toBe("18 Aug · 00:00");
  });
});

describe("attribution", () => {
  /**
   * The actor is derived from the authenticated session, never passed in by
   * the caller: an audit entry has to be stamped by whoever verified the
   * identity, not by the party being recorded.
   */
  it("stamps an agent's change as staff", async () => {
    const result = await api.saveBookingDetails(CODE, base, { ...base, bags: 2 }, agent);

    expect(result!.logs[0]).toMatchObject({
      actor: "Kenji Mori",
      role: "Agent · SJC ticket counter",
    });
  });

  it("stamps a passenger's own change as self service", async () => {
    const open = await freshApi({ windowOpen: true });
    const amara = passengerSession(AMARA);

    const result = await open.saveBookingDetails(CODE, base, { ...base, bags: 2 }, amara);

    expect(result!.logs[0]).toMatchObject({
      actor: "Amara Okonkwo",
      role: "Passenger · self service",
    });
  });

  it("gives every appended entry the fields the activity log renders", async () => {
    const result = await api.saveBookingDetails(CODE, base, { ...base, bags: 2 }, agent);

    for (const key of ["t", "actor", "role", "action", "detail", "source"] as const) {
      expect(result!.logs[0][key]).toBeTruthy();
    }
  });
});
