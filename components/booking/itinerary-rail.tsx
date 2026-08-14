import type { BookingView } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

/** The booking overview's left rail: the itinerary card on navy. */
export function ItineraryRail({ booking }: { booking: BookingView }) {
  const f = booking.flight;
  return (
    <aside className="flex flex-col gap-[26px] rounded-2xl bg-navy p-8 text-paper-cream">
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-eyebrow text-onnavy-soft">{f.no}</div>
        <div className="text-[12.5px] text-gold">{f.date}</div>
      </div>

      <div className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-[3px]">
          <div className="font-serif text-[38px] leading-none">{f.dep}</div>
          <div className="text-[13.5px] font-semibold">
            {f.from} · {f.fromCity}
          </div>
          <div className="text-xs text-onnavy-soft">{f.fromTerm}</div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="ml-[3px] h-[22px] w-px bg-navy-hairline" />
          <div className="text-[11.5px] tracking-[.08em] text-gold">{f.dur} · nonstop</div>
        </div>

        <div className="flex flex-col gap-[3px]">
          <div className="font-serif text-[38px] leading-none">{f.arr}</div>
          <div className="text-[13.5px] font-semibold">
            {f.to} · {f.toCity}
          </div>
          <div className="text-xs text-onnavy-soft">{f.toTerm}</div>
        </div>
      </div>

      <Separator className="bg-navy-rule" />

      <dl className="flex flex-col gap-3.5 text-[12.5px]">
        <Line label="Aircraft" value={f.aircraft} />
        <Line label="Boarding" value={f.board} />
        <Line label="Cabin" value={booking.cabin} />
        <Line label="Seat" value={booking.seat} accent />
      </dl>
    </aside>
  );
}

function Line({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-onnavy-soft">{label}</dt>
      <dd className={`text-right font-semibold ${accent ? "text-gold" : ""}`}>{value}</dd>
    </div>
  );
}
