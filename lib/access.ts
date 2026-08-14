import type { Role, Session } from "@/lib/types";

/**
 * Where each role lands after MFA, and where it gets sent when it opens a
 * route it is not allowed to see.
 */
export const ROLE_HOME: Record<Role, string> = {
  admin: "/lookup",
  passenger: "/bookings",
};

/**
 * One route's access rule, across both axes:
 *
 * - `roles` — what kind of user may open it.
 * - `requiresOwnership` — whether the booking behind `[code]` must belong to
 *   the viewer. Optional, so leaving it off means "no owner to check", which
 *   is the right default for routes that aren't about one booking.
 */
interface Rule {
  roles: Role[];
  requiresOwnership?: boolean;
}

/**
 * The single source of truth for who may open what. Keys are Next route
 * patterns (`[param]` matches one segment); every signed-in route must be
 * listed here or it is denied — see `ruleFor`.
 *
 * Read by `app/(app)/layout.tsx`, so pages never gate themselves.
 */
const ROUTE_RULES: Record<string, Rule> = {
  "/lookup": { roles: ["admin"] },
  "/bookings": { roles: ["passenger"] },
  "/bookings/[code]": { roles: ["admin", "passenger"], requiresOwnership: true },
  "/bookings/[code]/seats": { roles: ["admin", "passenger"], requiresOwnership: true },
  "/bookings/[code]/details": { roles: ["admin", "passenger"], requiresOwnership: true },
};

const segmentsOf = (path: string) => path.split("/").filter(Boolean);

function patternMatches(pattern: string, pathname: string) {
  const p = segmentsOf(pattern);
  const actual = segmentsOf(pathname);
  if (p.length !== actual.length) return false;
  return p.every((seg, i) => (seg.startsWith("[") && seg.endsWith("]") ? Boolean(actual[i]) : seg === actual[i]));
}

/** The rule for `pathname` and the pattern it matched, or `null` when unregistered. */
function ruleFor(pathname: string): { pattern: string; rule: Rule } | null {
  const pattern = Object.keys(ROUTE_RULES).find((key) => patternMatches(key, pathname));
  return pattern ? { pattern, rule: ROUTE_RULES[pattern] } : null;
}

/**
 * The confirmation code sitting in the `[code]` slot of `pathname`, upper-cased
 * to match how `lib/api.ts` keys the booking table — comparing the raw segment
 * would let `/bookings/r4j9pl` resolve a record the guard just rejected.
 */
function codeIn(pattern: string, pathname: string): string | null {
  const i = segmentsOf(pattern).indexOf("[code]");
  if (i === -1) return null;
  return segmentsOf(pathname)[i].toUpperCase();
}

/** Whether `viewer` may read the booking `code` — agents may read any. */
export function ownsBooking(viewer: Session | null, code: string): boolean {
  if (!viewer) return false;
  if (viewer.role === "admin") return true;
  const key = code.toUpperCase();
  return (viewer.codes ?? []).some((owned) => owned.toUpperCase() === key);
}

/**
 * Deny-by-default on both axes: an unregistered route is treated as off-limits
 * so a new page cannot ship without an explicit decision, and a route that
 * declares `requiresOwnership` is denied unless the code belongs to the viewer.
 *
 * Takes the whole session rather than the role because ownership is a question
 * about *which* user, not what kind — and keeping it in one function means a
 * caller cannot check the role axis while forgetting the other.
 *
 * The dev warning is there because a silent redirect is otherwise hard to
 * diagnose.
 */
export function canAccess(pathname: string, session: Session | null): boolean {
  if (!session) return false;

  const match = ruleFor(pathname);
  if (!match) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`[access] No rule for "${pathname}" — denying. Add it to ROUTE_RULES in lib/access.ts.`);
    }
    return false;
  }

  const { pattern, rule } = match;
  if (!rule.roles.includes(session.role)) return false;
  if (!rule.requiresOwnership) return true;

  const code = codeIn(pattern, pathname);
  return code !== null && ownsBooking(session, code);
}
