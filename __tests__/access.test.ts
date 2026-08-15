/**
 * The access model, stated as tests.
 *
 * `canAccess` answers two questions — what kind of user is this, and is this
 * booking theirs — and is deny-by-default on both. Everything below is that
 * sentence, spelled out.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { canAccess, ownsBooking, ROLE_HOME } from "@/lib/access";
import { ACCOUNTS } from "@/lib/data";
import type { Session } from "@/lib/types";
import { adminSession, AMARA, DANIEL, OPS, passengerSession, PRIYA } from "./helpers";

/** Amara owns KX7T2M and PW3D9K; Daniel owns R4J9PL. */
const OWNED = "KX7T2M";
const SOMEONE_ELSES = "R4J9PL";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("deny by default", () => {
  it("denies a route that is not in ROUTE_RULES", () => {
    for (const session of [adminSession(), passengerSession()]) {
      expect(canAccess("/admin", session)).toBe(false);
      expect(canAccess(`/bookings/${OWNED}/refunds`, session)).toBe(false);
    }
  });

  it("warns in development so the silent redirect is diagnosable", () => {
    vi.stubEnv("NODE_ENV", "development");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    canAccess("/admin", adminSession());

    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain("/admin");
    expect(warn.mock.calls[0][0]).toContain("ROUTE_RULES");
  });

  it("stays quiet outside development", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    canAccess("/admin", adminSession());

    expect(warn).not.toHaveBeenCalled();
  });

  it("denies every route without a session", () => {
    const routes = ["/lookup", "/bookings", `/bookings/${OWNED}`, `/bookings/${OWNED}/seats`];
    for (const route of routes) expect(canAccess(route, null)).toBe(false);
  });
});

describe("role axis", () => {
  it("keeps passengers out of the agent workspace", () => {
    expect(canAccess("/lookup", passengerSession())).toBe(false);
  });

  it("keeps agents out of the passenger trip list", () => {
    expect(canAccess("/bookings", adminSession())).toBe(false);
  });

  it("admits both roles to a booking they may see", () => {
    expect(canAccess(`/bookings/${OWNED}`, adminSession())).toBe(true);
    expect(canAccess(`/bookings/${OWNED}`, passengerSession())).toBe(true);
  });

  it("sends each role home to its own landing route", () => {
    expect(ROLE_HOME.admin).toBe("/lookup");
    expect(ROLE_HOME.passenger).toBe("/bookings");
  });
});

describe("ownership axis", () => {
  it("admits a passenger to their own booking and refuses another's", () => {
    const amara = passengerSession(AMARA);
    expect(canAccess(`/bookings/${OWNED}`, amara)).toBe(true);
    expect(canAccess(`/bookings/${OWNED}/seats`, amara)).toBe(true);
    expect(canAccess(`/bookings/${OWNED}/details`, amara)).toBe(true);
    expect(canAccess(`/bookings/${SOMEONE_ELSES}`, amara)).toBe(false);
    expect(canAccess(`/bookings/${SOMEONE_ELSES}/seats`, amara)).toBe(false);
  });

  it("exempts agents from ownership — opening any booking by code is the job", () => {
    const agent = adminSession();
    expect(agent.codes).toEqual([]);
    expect(canAccess(`/bookings/${SOMEONE_ELSES}`, agent)).toBe(true);
    // Including a code no booking exists under: whether the record is real is
    // the data layer's answer to give, not the route guard's.
    expect(canAccess("/bookings/ZZ9ZZ9", agent)).toBe(true);
  });

  it("compares codes upper-cased, so a lowercase URL cannot slip past", () => {
    const amara = passengerSession(AMARA);
    expect(canAccess(`/bookings/${OWNED.toLowerCase()}`, amara)).toBe(true);
    expect(canAccess(`/bookings/${SOMEONE_ELSES.toLowerCase()}`, amara)).toBe(false);
    expect(ownsBooking(amara, "kx7t2m")).toBe(true);
  });

  it("survives a session with no codes at all", () => {
    const malformed = { ...passengerSession(), codes: undefined } as unknown as Session;
    expect(() => canAccess(`/bookings/${OWNED}`, malformed)).not.toThrow();
    expect(canAccess(`/bookings/${OWNED}`, malformed)).toBe(false);
  });

  it("refuses ownership without a session", () => {
    expect(ownsBooking(null, OWNED)).toBe(false);
  });
});

describe("pattern matching", () => {
  it("requires the segment count to match exactly", () => {
    const agent = adminSession();
    expect(canAccess(`/bookings/${OWNED}/seats/extra`, agent)).toBe(false);
    expect(canAccess("/bookings/", agent)).toBe(false); // trailing slash still /bookings
    expect(canAccess("/lookup/", agent)).toBe(true);
  });

  it("collapses an empty segment rather than matching [code] against nothing", () => {
    // "/bookings//seats" reads as the two-segment "/bookings/[code]" carrying
    // the code "SEATS": denied for a passenger who owns no such booking, and —
    // like any code — opened for an agent, leaving the data layer to answer
    // that no such record exists.
    expect(canAccess("/bookings//seats", passengerSession())).toBe(false);
    expect(canAccess("/bookings//seats", adminSession())).toBe(true);
  });
});

/**
 * Every route against every demo account, in one place. A change to
 * `ROUTE_RULES` shows up here as a readable diff rather than as one assertion
 * flipping somewhere above.
 */
describe("policy matrix", () => {
  it("resolves the same way for every account on every route", () => {
    const routes = [
      "/lookup",
      "/bookings",
      `/bookings/${OWNED}`,
      `/bookings/${OWNED}/seats`,
      `/bookings/${OWNED}/details`,
      `/bookings/${SOMEONE_ELSES}`,
      `/bookings/${SOMEONE_ELSES}/details`,
      `/bookings/${OWNED}/refunds`,
    ];
    const emails = [OPS, AMARA, DANIEL, PRIYA];

    const matrix = routes.map((route) => {
      const row = emails.map((email) => {
        const session = { ...ACCOUNTS[email], otp: "", otpExpiresAt: 0, verified: true };
        return `${ACCOUNTS[email].role === "admin" ? "agent" : ACCOUNTS[email].name.split(" ")[0].toLowerCase()}=${
          canAccess(route, session) ? "allow" : "deny "
        }`;
      });
      return `${route.padEnd(28)} ${row.join("  ")}`;
    });

    expect(matrix).toMatchInlineSnapshot(`
      [
        "/lookup                      agent=allow  amara=deny   daniel=deny   priya=deny ",
        "/bookings                    agent=deny   amara=allow  daniel=allow  priya=allow",
        "/bookings/KX7T2M             agent=allow  amara=allow  daniel=deny   priya=deny ",
        "/bookings/KX7T2M/seats       agent=allow  amara=allow  daniel=deny   priya=deny ",
        "/bookings/KX7T2M/details     agent=allow  amara=allow  daniel=deny   priya=deny ",
        "/bookings/R4J9PL             agent=allow  amara=deny   daniel=allow  priya=deny ",
        "/bookings/R4J9PL/details     agent=allow  amara=deny   daniel=allow  priya=deny ",
        "/bookings/KX7T2M/refunds     agent=deny   amara=deny   daniel=deny   priya=deny ",
      ]
    `);
  });
});
