import { vi } from "vitest";
import { ACCOUNTS } from "@/lib/data";
import type { Session } from "@/lib/types";

type Api = typeof import("@/lib/api");

export const OPS = "ops.kim@meridianair.com";
export const AMARA = "a.okonkwo@gmail.com";
export const DANIEL = "d.whitfield@northline.co";
export const PRIYA = "praghu@studioaxis.io";

/**
 * A session for one of the demo accounts, built from the real `ACCOUNTS`
 * fixture so a test cannot quietly describe a user the app does not have.
 * Verified and holding a passcode that never expires, since every caller here
 * is past the front door and testing what happens behind it.
 */
function sessionFor(email: string, overrides: Partial<Session>): Session {
  const account = ACCOUNTS[email];
  if (!account) throw new Error(`No fixture account for ${email}`);
  return {
    ...account,
    otp: "123456",
    otpExpiresAt: Number.MAX_SAFE_INTEGER,
    verified: true,
    ...overrides,
  };
}

export const adminSession = (overrides: Partial<Session> = {}) => sessionFor(OPS, overrides);

export const passengerSession = (email: string = AMARA, overrides: Partial<Session> = {}) =>
  sessionFor(email, overrides);

/**
 * A `lib/api.ts` with an empty database.
 *
 * That module does `const db = load()` at import, so the mock reservations
 * table is captured once per module instance and every mutation in a test
 * would otherwise leak into the next one. Resetting the module registry and
 * re-importing is what gives each test its own.
 *
 * `windowOpen` swaps in a `lib/config.ts` whose modification window is open —
 * `MODIFY_WINDOW_OPEN` is a `const`, so there is no other way to see what a
 * passenger may do while the airline is still taking self-service changes.
 */
export async function freshApi({ windowOpen = false } = {}): Promise<Api> {
  if (windowOpen) {
    vi.doMock("@/lib/config", () => ({
      MODIFY_WINDOW_OPEN: true,
      canEdit: () => true,
    }));
  } else {
    vi.doUnmock("@/lib/config");
  }
  vi.resetModules();
  window.sessionStorage.clear();
  return import("@/lib/api");
}
