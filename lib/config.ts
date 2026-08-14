import type { Role } from "@/lib/types";

/** Whether the airline still takes self-service changes to a booking. */
export const MODIFY_WINDOW_OPEN = false;

/**
 * Two guards, in order. Passengers may edit while the modification window is
 * open; once it closes an agent can still make the change, which is what the
 * airport desk is for. Presentation only — see `lib/access.ts` for route access.
 */
export const canEdit = (role: Role) => MODIFY_WINDOW_OPEN || role === "admin";
