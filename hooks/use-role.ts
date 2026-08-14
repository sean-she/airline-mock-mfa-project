"use client";

import { useSession } from "@/components/session-provider";
import { ROLE_HOME } from "@/lib/access";
import { canEdit } from "@/lib/config";
import type { Role } from "@/lib/types";

/**
 * Role-derived flags for UI branching, so screens stop re-deriving
 * `session?.role === "admin"` (and casting the resulting `boolean | undefined`).
 *
 * This is presentation only — route access is enforced centrally in
 * `app/(app)/layout.tsx` via `canAccess`.
 */
export function useRole() {
  const { session } = useSession();
  const role: Role | null = session?.role ?? null;

  return {
    role,
    isAdmin: role === "admin",
    isPassenger: role === "passenger",
    /**
     * May change this booking. Distinct from `isAdmin`, which means "is staff"
     * and still gates agent-only surfaces like the activity log.
     */
    canEdit: role ? canEdit(role) : false,
    /** Landing route for this role; `/login` when signed out. */
    home: role ? ROLE_HOME[role] : "/login",
  };
}
