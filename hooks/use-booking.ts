"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/session-provider";
import { getActivity, getBooking } from "@/lib/api";
import type { BookingView, LogEntry } from "@/lib/types";

/**
 * Per-route booking state. Swap the two calls inside `load` for real fetches
 * (or lift them into an RSC and pass the result down) when the API is ready.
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
    const [b, a] = await Promise.all([getBooking(code, session), getActivity(code, session)]);
    setBooking(b);
    setActivity(a);
    setLoading(false);
  }, [code, session]);

  // Fetching on mount: swap for a server component + `use()` once the mock API
  // in lib/api.ts is replaced by a real data source.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return { booking, activity, loading, refresh: load, setBooking, setActivity };
}
