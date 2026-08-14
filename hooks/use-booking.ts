"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/session-provider";
import { getActivity, getBooking, saveBookingDetails, updateSeat } from "@/lib/api";
import type { Addons, BookingView, LogEntry } from "@/lib/types";

/**
 * Per-route booking state, and the only thing that writes it.
 *
 * Reads and mutations live together because every mutation has to be followed
 * by the same reconciliation — re-read the booking *and* its audit trail. The
 * two screens used to do that themselves and had drifted apart: the seat map
 * trusted the mutation's return value and refetched the log separately, while
 * the details screen refetched the booking and left the log stale. Neither was
 * wrong on its own; there was just no answer to which one a third screen should
 * copy.
 *
 * Swap the calls in `load` and the two mutations for real fetches (or lift the
 * read into an RSC and pass the result down) when the API is ready.
 *
 * The session goes to the data layer, which returns nothing for a booking the
 * viewer does not own — a second line of defence behind the route guard in
 * `app/(app)/layout.tsx`, and the one that survives the move to a server.
 */
export function useBooking(code: string) {
  const { session } = useSession();
  const [booking, setBooking] = useState<BookingView | null>(null);
  const [activity, setActivity] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [nextBooking, nextActivity] = await Promise.all([
      getBooking(code, session),
      getActivity(code, session),
    ]);
    setBooking(nextBooking);
    setActivity(nextActivity);
    setLoading(false);
  }, [code, session]);

  // Fetching on mount: swap for a server component + `use()` once the mock API
  // in lib/api.ts is replaced by a real data source.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  /*
   * Both mutations take the `code` route param as-is; `lib/api.ts` normalises
   * codes on the way in, and refuses any write the viewer is not entitled to.
   */

  /** Reassigns the seat. `null` means the data layer refused the write. */
  const changeSeat = useCallback(
    async (seat: string) => {
      const next = await updateSeat(code, seat, session);
      if (!next) return null;
      await load();
      return next;
    },
    [code, session, load]
  );

  /**
   * Commits the staged add-on edits and records the diff against `base`.
   * `null` means the data layer refused the write.
   */
  const saveDetails = useCallback(
    async (base: Addons, next: Addons) => {
      const result = await saveBookingDetails(code, base, next, session);
      if (!result) return null;
      await load();
      return result;
    },
    [code, session, load]
  );

  return { booking, activity, loading, changeSeat, saveDetails };
}
