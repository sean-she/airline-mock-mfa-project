/**
 * Who may change a booking, and what a refusal leaves behind.
 *
 * Two axes, in order: the record has to be the viewer's, and the modification
 * window has to still admit them. `MODIFY_WINDOW_OPEN` is `false` as the demo
 * ships, so the live case is the interesting one — a passenger cannot change
 * their own booking, and an agent still can. That is what the airport desk is.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { canEdit, MODIFY_WINDOW_OPEN } from "@/lib/config";
import type { Addons } from "@/lib/types";
import { adminSession, AMARA, DANIEL, freshApi, passengerSession } from "./helpers";

type Api = Awaited<ReturnType<typeof freshApi>>;

const AMARAS = "KX7T2M";
const DANIELS = "R4J9PL";

/** Booking, seat and audit trail as they stand right now. */
async function snapshot(api: Api, code: string) {
  const [booking, activity] = await Promise.all([
    api.getBooking(code, adminSession()),
    api.getActivity(code, adminSession()),
  ]);
  return { seat: booking!.seat, addons: { ...booking!.addons }, activity };
}

const withBags = (addons: Addons, bags: number): Addons => ({ ...addons, bags });

let api: Api;

describe("with the modification window closed", () => {
  beforeEach(async () => {
    api = await freshApi();
  });

  it("is the state the demo ships in", () => {
    expect(MODIFY_WINDOW_OPEN).toBe(false);
    expect(canEdit("admin")).toBe(true);
    expect(canEdit("passenger")).toBe(false);
  });

  it("refuses a passenger changing their own seat", async () => {
    const before = await snapshot(api, AMARAS);

    const result = await api.updateSeat(AMARAS, "16F", passengerSession(AMARA));

    expect(result).toBeNull();
    expect(await snapshot(api, AMARAS)).toEqual(before);
  });

  it("refuses a passenger saving their own add-ons", async () => {
    const before = await snapshot(api, AMARAS);

    const result = await api.saveBookingDetails(
      AMARAS,
      before.addons,
      withBags(before.addons, 3),
      passengerSession(AMARA)
    );

    expect(result).toBeNull();
    expect(await snapshot(api, AMARAS)).toEqual(before);
  });

  /**
   * The failure worth guarding: a write that gets refused but still reaches the
   * audit trail. Nothing above may have appended an entry.
   */
  it("leaves the audit trail untouched when it refuses", async () => {
    const before = await snapshot(api, AMARAS);

    await api.updateSeat(AMARAS, "16F", passengerSession(AMARA));
    await api.saveBookingDetails(AMARAS, before.addons, withBags(before.addons, 3), passengerSession(AMARA));

    const after = await snapshot(api, AMARAS);
    expect(after.activity).toEqual(before.activity);
    expect(after.activity.length).toBe(before.activity.length);
  });

  it("refuses a passenger reaching for someone else's booking", async () => {
    const before = await snapshot(api, DANIELS);

    expect(await api.updateSeat(DANIELS, "3A", passengerSession(AMARA))).toBeNull();
    expect(
      await api.saveBookingDetails(DANIELS, before.addons, withBags(before.addons, 0), passengerSession(AMARA))
    ).toBeNull();
    expect(await snapshot(api, DANIELS)).toEqual(before);
  });

  it("refuses an unauthenticated write outright", async () => {
    const before = await snapshot(api, AMARAS);

    expect(await api.updateSeat(AMARAS, "16F", null)).toBeNull();
    expect(await api.saveBookingDetails(AMARAS, before.addons, withBags(before.addons, 3), null)).toBeNull();
    expect(await snapshot(api, AMARAS)).toEqual(before);
  });

  it("still lets an agent make the change", async () => {
    const result = await api.updateSeat(AMARAS, "16F", adminSession());

    expect(result?.seat).toBe("16F");
    expect((await api.getBooking(AMARAS, adminSession()))?.seat).toBe("16F");
  });

  it("lets an agent save add-ons on any booking", async () => {
    const before = await snapshot(api, DANIELS);

    const result = await api.saveBookingDetails(DANIELS, before.addons, withBags(before.addons, 3), adminSession());

    expect(result?.addons.bags).toBe(3);
    expect((await api.getBooking(DANIELS, adminSession()))?.addons.bags).toBe(3);
  });
});

describe("with the modification window open", () => {
  beforeEach(async () => {
    api = await freshApi({ windowOpen: true });
  });

  it("lets a passenger change their own seat", async () => {
    const result = await api.updateSeat(AMARAS, "16F", passengerSession(AMARA));

    expect(result?.seat).toBe("16F");
    expect((await api.getBooking(AMARAS, passengerSession(AMARA)))?.seat).toBe("16F");
  });

  it("lets a passenger save their own add-ons", async () => {
    const before = await snapshot(api, AMARAS);

    const result = await api.saveBookingDetails(
      AMARAS,
      before.addons,
      withBags(before.addons, 2),
      passengerSession(AMARA)
    );

    expect(result?.addons.bags).toBe(2);
  });

  /** The window is a separate axis: opening it grants nobody someone else's booking. */
  it("still refuses a passenger reaching for someone else's booking", async () => {
    const before = await snapshot(api, DANIELS);

    expect(await api.updateSeat(DANIELS, "3A", passengerSession(AMARA))).toBeNull();
    expect(await snapshot(api, DANIELS)).toEqual(before);
  });

  it("still refuses an unauthenticated write", async () => {
    expect(await api.updateSeat(AMARAS, "16F", null)).toBeNull();
  });

  it("lets each passenger write only their own", async () => {
    expect(await api.updateSeat(DANIELS, "3A", passengerSession(DANIEL))).not.toBeNull();
    expect(await api.updateSeat(AMARAS, "16F", passengerSession(DANIEL))).toBeNull();
  });
});
