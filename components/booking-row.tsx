"use client";

import { GoldCta } from "@/components/gold-cta";
import { Panel } from "@/components/panel";

/**
 * One row in a list of bookings — the passenger's trip list and the agent's
 * recently-opened list render the same shape, so they share this.
 *
 * The props name slots, not content, because the two lists fill them
 * differently: /bookings leads with the route, /lookup leads with the
 * passenger's name. Deciding what belongs on top is the call site's job.
 *
 * The two lists previously differed by a couple of pixels (16px/`py-5` vs
 * 15px/`py-[18px]`); they are unified on the agent screen's metrics.
 */
export function BookingRow({
  heading,
  status,
  delayed,
  subheading,
  meta,
  code,
  onOpen,
}: {
  heading: string;
  status: string;
  delayed?: boolean;
  subheading: string;
  meta: string;
  code: string;
  onOpen: () => void;
}) {
  return (
    <Panel
      radius="md"
      className="flex items-center justify-between gap-5 rounded-xl px-[22px] py-[18px]"
    >
      <div className="flex flex-col gap-[5px]">
        <div className="flex items-center gap-2.5">
          <div className="text-[15px] font-semibold leading-none text-navy">{heading}</div>
          <div
            className={`relative top-[.5px] text-[11px] font-semibold uppercase leading-none tracking-[.10em] ${
              delayed ? "text-danger" : "text-ok"
            }`}
          >
            {status}
          </div>
        </div>
        <div className="text-[12.5px] font-semibold text-ink-soft">{subheading}</div>
        <div className="text-[12.5px] text-ink-faint">{meta}</div>
      </div>
      <GoldCta onClick={onOpen} aria-label={`Open booking ${code}`}>
        <span className="font-mono tracking-[.14em]">{code}</span> →
      </GoldCta>
    </Panel>
  );
}
