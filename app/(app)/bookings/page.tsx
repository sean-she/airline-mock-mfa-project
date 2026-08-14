"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eyebrow } from "@/components/eyebrow";
import { BookingRow } from "@/components/booking-row";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { listTrips } from "@/lib/api";
import type { TripSummary } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

/** Passenger landing after MFA: every booking on the account. */
export default function BookingsPage() {
  const router = useRouter();
  const { session } = useSession();
  const flash = useToast();
  const [trips, setTrips] = useState<TripSummary[]>([]);

  useEffect(() => {
    if (!session) return;
    void listTrips(session.codes ?? (session.code ? [session.code] : [])).then(setTrips);
  }, [session]);

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-11 px-10 pb-20 pt-[88px]">
      <header className="flex flex-col gap-3.5">
        <Eyebrow>Meridian Club</Eyebrow>
        <h1 className="font-serif text-[46px] leading-[1.08]">Your upcoming trips</h1>
        <p className="max-w-[520px] text-[15px] leading-[1.7] text-ink-muted">
          Every booking on your Meridian Club account. Open a trip to manage seats, add-ons and check-in.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-3.5">
          <Eyebrow>Upcoming departures</Eyebrow>
          <Separator className="flex-1 bg-rule" />
        </div>

        <div className="flex flex-col gap-2.5">
          {trips.map((trip) => (
            <BookingRow
              key={trip.code}
              title={trip.route}
              status={trip.status}
              delayed={trip.delayed}
              line2={trip.when}
              line3={trip.sub}
              code={trip.code}
              onOpen={() => router.push(`/bookings/${trip.code}`)}
            />
          ))}
        </div>

        <div className="flex items-center gap-[18px] pt-1">
          <button
            type="button"
            onClick={() => flash("Booking history is not part of this prototype")}
            className="inline-flex items-center gap-2 rounded-lg border border-rule-field bg-paper-card px-5 py-[11px] text-[13px] font-semibold text-navy transition-colors hover:border-navy"
          >
            Booking history →
          </button>
          <span className="text-[12.5px] text-ink-faint">Past and cancelled trips</span>
        </div>
      </section>
    </main>
  );
}
