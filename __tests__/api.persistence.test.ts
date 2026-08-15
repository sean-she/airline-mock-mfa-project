/**
 * The sessionStorage mirror standing in for the reservations database.
 *
 * `lib/api.ts` reads it once at import and writes it after every mutation, so a
 * reload keeps the agent's edits instead of quietly reverting them while the
 * session stays signed in. None of this survives a real backend; all of it
 * matters until then.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADDONS_SEED, LOG_SEED } from "@/lib/data";
import { adminSession, freshApi } from "./helpers";

type Api = Awaited<ReturnType<typeof freshApi>>;

const STORAGE_KEY = "meridian.db";
const CODE = "KX7T2M";
const agent = adminSession();

/** Re-imports the data layer *without* clearing storage — a page reload. */
async function reload(): Promise<Api> {
  vi.resetModules();
  return import("@/lib/api");
}

beforeEach(() => {
  window.sessionStorage.clear();
  vi.resetModules();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("across a reload", () => {
  it("keeps a seat change", async () => {
    const api = await freshApi();
    await api.updateSeat(CODE, "16F", agent);

    const reloaded = await reload();

    expect((await reloaded.getBooking(CODE, agent))?.seat).toBe("16F");
  });

  it("keeps the audit entry that went with it", async () => {
    const api = await freshApi();
    await api.updateSeat(CODE, "16F", agent);
    const before = await api.getActivity(CODE, agent);

    const reloaded = await reload();

    expect(await reloaded.getActivity(CODE, agent)).toEqual(before);
  });

  it("keeps edited add-ons", async () => {
    const api = await freshApi();
    const booking = await api.getBooking(CODE, agent);
    await api.saveBookingDetails(CODE, booking!.addons, { ...booking!.addons, bags: 3 }, agent);

    const reloaded = await reload();

    expect((await reloaded.getBooking(CODE, agent))?.addons.bags).toBe(3);
  });
});

describe("when storage misbehaves", () => {
  it("starts from the fixtures rather than throwing on unreadable state", async () => {
    window.sessionStorage.setItem(STORAGE_KEY, "{ not json");

    const api = await reload();

    expect((await api.getBooking(CODE, agent))?.seat).toBe("14A");
  });

  it("starts from the fixtures when reading storage is denied", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError: storage is disabled");
    });

    const api = await reload();

    expect((await api.getBooking(CODE, agent))?.seat).toBe("14A");
  });

  /** Private mode or a full quota: the change still lands, it just won't outlive the tab. */
  it("completes the write even when it cannot be persisted", async () => {
    const api = await freshApi();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    const result = await api.updateSeat(CODE, "16F", agent);

    expect(result?.seat).toBe("16F");
    expect((await api.getBooking(CODE, agent))?.seat).toBe("16F");
  });
});

describe("isolation from the fixtures", () => {
  it("does not let a run's edits reach the seed data", async () => {
    const api = await freshApi();
    const booking = await api.getBooking(CODE, agent);
    await api.saveBookingDetails(CODE, booking!.addons, { ...booking!.addons, bags: 3 }, agent);
    await api.updateSeat(CODE, "16F", agent);

    expect(ADDONS_SEED[CODE].bags).toBe(1);
    expect(LOG_SEED[CODE]).toHaveLength(4);
  });

  it("hands the next session a booking in its original state", async () => {
    const first = await freshApi();
    const booking = await first.getBooking(CODE, agent);
    await first.saveBookingDetails(CODE, booking!.addons, { ...booking!.addons, bags: 3 }, agent);
    await first.updateSeat(CODE, "16F", agent);

    const second = await freshApi();
    const fresh = await second.getBooking(CODE, agent);

    expect(fresh?.seat).toBe("14A");
    expect(fresh?.addons.bags).toBe(1);
    expect(await second.getActivity(CODE, agent)).toHaveLength(4);
  });
});
