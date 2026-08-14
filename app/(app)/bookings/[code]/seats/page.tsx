"use client";

import { use, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { SeatMap } from "@/components/seat-map/seat-map";
import { SeatLegend } from "@/components/seat-map/seat-legend";
import { SeatChangeDialog } from "@/components/seat-map/seat-change-dialog";
import { WarnBanner } from "@/components/warn-banner";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { useBooking } from "@/hooks/use-booking";
import { useRole } from "@/hooks/use-role";
import { getActivity, updateSeat } from "@/lib/api";
import { cabinOf } from "@/lib/seat-map";

export default function SeatMapPage(props: PageProps<"/bookings/[code]/seats">) {
  const { code } = use(props.params);
  const { session } = useSession();
  const { isAdmin, canEdit } = useRole();
  const { booking, loading, setBooking, setActivity } = useBooking(code);
  const flash = useToast();

  const [selected, setSelected] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  if (loading || !booking) return <main className="mx-auto max-w-[1240px] px-10 py-9" />;

  const backLabel = isAdmin ? `Back to booking ${booking.code}` : "Back to my trip";
  const selectedCabin = selected ? cabinOf(selected, booking.layout) : "";

  async function confirm() {
    if (!selected || !booking) return;
    const next = await updateSeat(booking.code, selected, session);
    // Rejected by the data layer — unreachable while the UI honours `canEdit`,
    // so treat it as a bug surfacing rather than a state the guest can hit.
    if (!next) {
      setDialogOpen(false);
      flash("That change is no longer available. Please contact customer support.");
      return;
    }
    setBooking(next);
    setActivity(await getActivity(booking.code, session));
    setSelected(null);
    setDialogOpen(false);
    flash(`Seat updated to ${next.seat} · boarding pass reissued`);
  }

  return (
    <main className="mx-auto max-w-[1240px] px-10 pb-24 pt-9">
      <Link
        href={`/bookings/${booking.code}`}
        className="mb-[26px] inline-block text-[13px] text-gold-ink hover:text-navy hover:underline"
      >
        ← {backLabel}
      </Link>

      {!canEdit ? (
        <WarnBanner className="mb-[30px]">
          Window to modify booking details has closed. Please call our customer support line for assistance.
        </WarnBanner>
      ) : null}

      <header className="mb-[34px]">
        <div className="flex flex-col gap-2.5">
          <Eyebrow>
            {booking.flight.no} · {booking.flight.from} — {booking.flight.to} · {booking.flight.aircraft}
          </Eyebrow>
          <h1 className="font-serif text-[42px] leading-[1.08]">Seat map</h1>
          <p className="text-sm text-ink-muted">
            {canEdit
              ? "Select an open seat, then confirm the change."
              : `Seat ${booking.seat} · ${booking.cabin}`}
          </p>
        </div>
      </header>

      <div className="grid items-start gap-[38px] lg:grid-cols-[1fr_306px]">
        <SeatMap
          layout={booking.layout}
          currentSeat={booking.seat}
          selectedSeat={selected}
          interactive={canEdit}
          onSelect={(seat) => setSelected((prev) => (prev === seat ? null : seat))}
        />

        <div className="sticky top-24 flex flex-col gap-[18px]">
          <SeatLegend layout={booking.layout} />

          {canEdit ? (
            <Panel radius="md" className="flex flex-col gap-[18px] p-6">
              <Eyebrow>Seat assignment</Eyebrow>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[12.5px] text-ink-faint">Current</span>
                  <span className="text-sm font-semibold text-navy">
                    {booking.seat} · {booking.cabin}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[12.5px] text-ink-faint">New selection</span>
                  <span className={`text-sm font-semibold ${selected ? "text-gold-ink" : "text-ink-ghost"}`}>
                    {selected ? `${selected} · ${selectedCabin}` : "None selected"}
                  </span>
                </div>
              </div>
              <Button
                disabled={!selected}
                onClick={() => setDialogOpen(true)}
                variant="navy"
                size="formSm"
                className="w-full tracking-[.02em]"
              >
                Modify seat selection
              </Button>
              <p className="text-[11.5px] leading-[1.6] text-ink-fainter">
                Select any white seat on the map to stage a change. Occupied seats cannot be assigned.
              </p>
            </Panel>
          ) : (
            <Panel radius="md" tone="sand" className="flex flex-col gap-2.5 p-[22px]">
              <Eyebrow>View only</Eyebrow>
              <p className="text-[12.5px] leading-[1.65] text-ink-soft">
                Your seat is {booking.seat}. Seat changes are no longer available online for this flight — please
                speak with an agent at the airport.
              </p>
            </Panel>
          )}
        </div>
      </div>

      <SeatChangeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        fromSeat={booking.seat}
        fromCabin={booking.cabin}
        toSeat={selected ?? ""}
        toCabin={selectedCabin}
        onConfirm={confirm}
      />
    </main>
  );
}
