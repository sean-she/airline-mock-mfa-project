"use client";

import { use, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BaggagePanel } from "@/components/booking/baggage-panel";
import { BookingPageFrame, BookingPageShell } from "@/components/booking/booking-page-shell";
import { PassengerPanel } from "@/components/booking/passenger-panel";
import { PreferencesPanel } from "@/components/booking/preferences-panel";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { useBooking } from "@/hooks/use-booking";
import { useRole } from "@/hooks/use-role";
import { getBooking, saveBookingDetails } from "@/lib/api";
import type { Addons } from "@/lib/types";

export default function BookingDetailsPage(props: PageProps<"/bookings/[code]/details">) {
  const { code } = use(props.params);
  const { session } = useSession();
  const { isAdmin, canEdit } = useRole();
  const { booking, loading, setBooking } = useBooking(code);
  const flash = useToast();

  /**
   * Pending edits, or `null` while the form still matches the saved record.
   * Nothing here reaches the booking until `save()` runs, so navigating away
   * discards the edits rather than leaving a change the audit trail never saw.
   */
  const [draft, setDraft] = useState<Addons | null>(null);
  const [savedFlash, setSavedFlash] = useState("");
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Snapshot taken when the page opens; the save diff is measured against it. */
  const baseline = useRef<Addons | null>(null);
  useEffect(() => {
    if (booking && !baseline.current) baseline.current = { ...booking.addons };
  }, [booking]);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  if (loading || !booking) return <BookingPageFrame />;

  /** What the form shows: the pending edits if there are any, else the record. */
  const addons = draft ?? booking.addons;

  /** Stages one field. Local only — `save()` is the only thing that writes. */
  function patch(next: Partial<Addons>) {
    setDraft({ ...addons, ...next });
  }

  async function save() {
    if (!booking || !baseline.current) return;
    const result = await saveBookingDetails(booking.code, baseline.current, addons, session);
    // Rejected by the data layer — unreachable while the UI honours `canEdit`,
    // so leave the edits staged rather than silently dropping them.
    if (!result) return;
    baseline.current = { ...result.addons };
    setDraft(null);
    setBooking(await getBooking(booking.code, session));
    clearTimeout(savedTimer.current);
    setSavedFlash(`Saved · ${result.savedAt}`);
    savedTimer.current = setTimeout(() => setSavedFlash(""), 3000);
    flash(`Booking ${booking.code} updated`);
  }

  return (
    <BookingPageShell
      booking={booking}
      isAdmin={isAdmin}
      canEdit={canEdit}
      title="Passenger & booking details"
      eyebrow={
        <>
          Booking {booking.code} · {booking.flight.no} · {booking.flight.from} — {booking.flight.to} ·{" "}
          {booking.flight.aircraft}
        </>
      }
      actions={
        canEdit ? (
          <div className="flex items-center gap-[18px]">
            {draft ? (
              <span className="text-[12.5px] text-ink-faint">Unsaved changes</span>
            ) : savedFlash ? (
              <span className="text-[12.5px] text-ok">{savedFlash}</span>
            ) : null}
            <Button onClick={save} variant="gold" size="formSm" className="px-[26px] tracking-[.03em]">
              Save changes
            </Button>
          </div>
        ) : null
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PassengerPanel booking={booking} />

        <div className="flex flex-col gap-6">
          <BaggagePanel addons={addons} cabin={booking.cabin} canEdit={canEdit} onChange={patch} />
          <PreferencesPanel booking={booking} addons={addons} canEdit={canEdit} onChange={patch} />
        </div>
      </div>
    </BookingPageShell>
  );
}
