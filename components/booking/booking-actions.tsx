"use client";

import { useRouter } from "next/navigation";
import { Eyebrow } from "@/components/eyebrow";
import { GoldCta } from "@/components/gold-cta";
import { Panel } from "@/components/panel";
import type { BookingView } from "@/lib/types";

/** The booking overview's right column: status, seat map and details rows. */
export function BookingActions({ booking, isAdmin }: { booking: BookingView; isAdmin: boolean }) {
  const router = useRouter();
  const f = booking.flight;

  const rows = [
    {
      eyebrow: "Status",
      title: booking.checkedIn ? "Checked in" : "Check-in open",
      sub: `Boarding at ${f.board} · ${f.fromTerm}${
        booking.checkedIn ? " · document check complete" : " · documents outstanding"
      }`,
      cta: null,
      tinted: booking.checkedIn,
    },
    {
      eyebrow: "Cabin",
      title: "Seat map",
      sub: isAdmin
        ? `Reassign the guest to any open seat on ${f.no}.`
        : "See where you are sitting and the cabin layout.",
      cta: { label: "View seat map →", href: `/bookings/${booking.code}/seats` },
      tinted: false,
    },
    {
      eyebrow: "Reservation",
      title: "Passenger & booking details",
      sub: isAdmin
        ? "Edit passenger information, baggage and meals."
        : "Passenger information, baggage and meal preferences.",
      cta: { label: "Open details →", href: `/bookings/${booking.code}/details` },
      tinted: false,
    },
  ];

  return (
    <div className="flex h-full flex-col gap-3.5">
      {rows.map((row) => (
        <Panel
          key={row.title}
          tone={row.tinted ? "sand" : "card"}
          className="flex min-h-[112px] flex-1 items-center justify-between gap-7 px-8 py-7"
        >
          <div className="flex max-w-[520px] flex-col gap-[7px]">
            <Eyebrow>{row.eyebrow}</Eyebrow>
            <h3 className="font-serif text-[27px] leading-[1.15]">{row.title}</h3>
            <p className="text-[13.5px] leading-[1.6] text-ink-muted">{row.sub}</p>
          </div>
          {row.cta ? <GoldCta onClick={() => router.push(row.cta!.href)}>{row.cta.label}</GoldCta> : null}
        </Panel>
      ))}
    </div>
  );
}
