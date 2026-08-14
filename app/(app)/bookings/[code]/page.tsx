"use client";

import { use } from "react";
import Link from "next/link";
import { useBooking } from "@/hooks/use-booking";
import { useRole } from "@/hooks/use-role";
import { Eyebrow } from "@/components/eyebrow";
import { ItineraryRail } from "@/components/booking/itinerary-rail";
import { BookingActions } from "@/components/booking/booking-actions";
import { ActivityLog } from "@/components/booking/activity-log";

/** Booking overview — itinerary rail + action rows, with the agent audit trail. */
export default function BookingOverviewPage(props: PageProps<"/bookings/[code]">) {
  const { code } = use(props.params);
  const { isAdmin, home } = useRole();
  const { booking, activity, loading } = useBooking(code);

  if (loading) return <main className="mx-auto max-w-[1140px] px-10 py-9" />;
  if (!booking) {
    return (
      <main className="mx-auto max-w-[1140px] px-10 py-9">
        <p className="text-sm text-ink-muted">No booking found for {code}.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-[1140px] flex-col gap-9 px-10 pb-24 pt-9">
      <header className="flex flex-col gap-[26px]">
        <Link
          href={home}
          className="text-[13px] text-gold-ink hover:text-navy hover:underline"
        >
          {isAdmin ? "← Look up another booking" : "← All my bookings"}
        </Link>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Eyebrow>Confirmation</Eyebrow>
            <span className="rounded-md border border-rule-sand bg-paper-sand px-2.5 py-1 font-mono text-[13px] tracking-code text-navy">
              {booking.code}
            </span>
          </div>
          <h1 className="font-serif text-[46px] leading-[1.06]">{booking.name}</h1>
          <p className="text-sm text-ink-muted">
            {booking.cabin} · Seat {booking.seat} · Fare class {booking.fareClass}
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-[26px]">
        <div className="grid items-stretch gap-[26px] lg:grid-cols-[352px_1fr]">
          <ItineraryRail booking={booking} />
          <BookingActions booking={booking} isAdmin={isAdmin} />
        </div>

        {isAdmin ? <ActivityLog entries={activity} /> : null}
      </div>
    </main>
  );
}
