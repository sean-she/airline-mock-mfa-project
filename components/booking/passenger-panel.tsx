import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import type { BookingView } from "@/lib/types";

/** The read-only left column on the details screen. */
export function PassengerPanel({ booking }: { booking: BookingView }) {
  const fields: Array<[label: string, value: string]> = [
    ["Passenger name", booking.name],
    ["Confirmation code", booking.code],
    ["Flight", `${booking.flight.no} · ${booking.flight.from} — ${booking.flight.to}`],
    ["Departure", `${booking.flight.date} · ${booking.flight.dep}`],
    ["Aircraft", booking.flight.aircraft],
    ["Cabin & seat", `${booking.cabin} · ${booking.seat}`],
    ["Fare", `${booking.cabin} · fare class ${booking.fareClass}`],
    ["Email", booking.email],
    ["Mobile", booking.phone],
    ["Date of birth", booking.dob],
    ["Travel document", booking.doc],
    ["Frequent flyer", `${booking.ff} · ${booking.ffnum}`],
    ["Check-in", booking.checkedInLabel],
  ];

  return (
    <Panel className="flex flex-col gap-6 p-8">
      <Eyebrow>Passenger</Eyebrow>
      <dl className="flex flex-col">
        {fields.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 border-b border-rule-softer py-3.5">
            <dt className="text-[13px] text-ink-faint">{label}</dt>
            <dd className="text-right text-[13.5px] font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
