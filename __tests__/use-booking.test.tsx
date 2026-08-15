/**
 * `useBooking` is the only thing that writes booking state, and the reason it
 * exists is the reconciliation every mutation shares: re-read the booking *and*
 * its audit trail. Two screens used to do that themselves and had drifted.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@/lib/types";
import { adminSession, AMARA, DANIEL, passengerSession } from "./helpers";

/** Read at render time, so a test can choose who is asking. */
const viewer: { current: Session | null } = { current: null };

vi.mock("@/components/session-provider", () => ({
  useSession: () => ({
    session: viewer.current,
    ready: true,
    beginMfa: vi.fn(),
    refreshOtp: vi.fn(),
    completeMfa: vi.fn(),
    signOut: vi.fn(),
  }),
}));

type Api = typeof import("@/lib/api");
type UseBooking = typeof import("@/hooks/use-booking").useBooking;

const AMARAS = "KX7T2M";
const DANIELS = "R4J9PL";

let useBooking: UseBooking;
let api: Api;

/**
 * The hook and the data layer have to come from the same module instance —
 * `lib/api.ts` captures its database at import, so a hook imported from one
 * registry would be reading a different table than the test.
 */
beforeEach(async () => {
  vi.resetModules();
  window.sessionStorage.clear();
  viewer.current = adminSession();
  ({ useBooking } = await import("@/hooks/use-booking"));
  api = await import("@/lib/api");
});

/** Mounts the hook and waits out the initial fetch. */
async function mount(code: string) {
  const view = renderHook(() => useBooking(code));
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view;
}

describe("loading", () => {
  it("starts loading and settles with the booking and its trail", async () => {
    const view = renderHook(() => useBooking(AMARAS));
    expect(view.result.current.loading).toBe(true);

    await waitFor(() => expect(view.result.current.loading).toBe(false));

    expect(view.result.current.booking?.code).toBe(AMARAS);
    expect(view.result.current.activity.length).toBeGreaterThan(0);
  });

  it("settles empty for a booking the viewer may not read", async () => {
    viewer.current = passengerSession(AMARA);

    const { result } = await mount(DANIELS);

    expect(result.current.booking).toBeNull();
    expect(result.current.activity).toEqual([]);
  });

  it("settles empty when nobody is signed in", async () => {
    viewer.current = null;

    const { result } = await mount(AMARAS);

    expect(result.current.booking).toBeNull();
  });
});

describe("after a mutation lands", () => {
  it("re-reads both the booking and the trail after a seat change", async () => {
    const { result } = await mount(AMARAS);
    const before = result.current.activity.length;

    await act(async () => {
      await result.current.changeSeat("16F");
    });

    expect(result.current.booking?.seat).toBe("16F");
    expect(result.current.booking?.cabin).toBe("Main Cabin");
    // The trail is the half a screen is most likely to forget to refetch.
    expect(result.current.activity).toHaveLength(before + 1);
    expect(result.current.activity[0].action).toBe("changed seat");
  });

  it("re-reads both after saving details", async () => {
    const { result } = await mount(AMARAS);
    const before = result.current.activity.length;
    const base = result.current.booking!.addons;

    await act(async () => {
      await result.current.saveDetails(base, { ...base, bags: 3 });
    });

    expect(result.current.booking?.addons.bags).toBe(3);
    expect(result.current.activity).toHaveLength(before + 1);
    expect(result.current.activity[0].action).toBe("updated checked baggage");
  });

  it("hands the caller the saved result", async () => {
    const { result } = await mount(AMARAS);
    const base = result.current.booking!.addons;

    let saved: Awaited<ReturnType<typeof result.current.saveDetails>> = null;
    await act(async () => {
      saved = await result.current.saveDetails(base, { ...base, bags: 3 });
    });

    expect(saved).not.toBeNull();
    expect(saved!.addons.bags).toBe(3);
    expect(saved!.savedAt).toMatch(/^18 Aug · \d{2}:\d{2}$/);
  });
});

describe("when the data layer refuses", () => {
  beforeEach(() => {
    // A passenger, with the modification window closed: every write is refused.
    viewer.current = passengerSession(AMARA);
  });

  it("returns null from changeSeat and changes nothing", async () => {
    const { result } = await mount(AMARAS);
    const before = { seat: result.current.booking?.seat, activity: result.current.activity };

    let outcome: unknown = "unset";
    await act(async () => {
      outcome = await result.current.changeSeat("16F");
    });

    expect(outcome).toBeNull();
    expect(result.current.booking?.seat).toBe(before.seat);
    expect(result.current.activity).toEqual(before.activity);
  });

  it("returns null from saveDetails and leaves the record alone", async () => {
    const { result } = await mount(AMARAS);
    const base = result.current.booking!.addons;

    let outcome: unknown = "unset";
    await act(async () => {
      outcome = await result.current.saveDetails(base, { ...base, bags: 3 });
    });

    expect(outcome).toBeNull();
    expect(result.current.booking?.addons.bags).toBe(base.bags);
  });

  it("does not refetch on a refusal", async () => {
    const getBooking = vi.spyOn(api, "getBooking");
    const { result } = await mount(AMARAS);

    // The mount's own read proves the spy sits on the call the hook makes —
    // without it, "never called" would pass for the wrong reason.
    const afterMount = getBooking.mock.calls.length;
    expect(afterMount).toBeGreaterThan(0);

    await act(async () => {
      await result.current.changeSeat("16F");
    });

    expect(getBooking).toHaveBeenCalledTimes(afterMount);
  });
});

describe("across viewers", () => {
  it("re-reads when the session changes", async () => {
    viewer.current = passengerSession(DANIEL);
    const view = renderHook(() => useBooking(DANIELS));
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    expect(view.result.current.booking?.code).toBe(DANIELS);

    viewer.current = passengerSession(AMARA);
    view.rerender();

    await waitFor(() => expect(view.result.current.booking).toBeNull());
  });
});
