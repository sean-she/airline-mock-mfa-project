"use client";

import { GoldCta } from "@/components/gold-cta";
import { Panel } from "@/components/panel";

/**
 * One row in a list of bookings — the passenger's trip list and the agent's
 * recently-opened list render the same shape, so they share this.
 *
 * The two lists previously differed by a couple of pixels (16px/`py-5` vs
 * 15px/`py-[18px]`); they are unified on the agent screen's metrics.
 */
export function BookingRow({
  title,
  status,
  delayed,
  line2,
  line3,
  code,
  onOpen,
}: {
  title: string;
  status: string;
  delayed?: boolean;
  line2: string;
  line3: string;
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
          <div className="text-[15px] font-semibold leading-none text-navy">{title}</div>
          <div
            className={`relative top-[.5px] text-[11px] font-semibold uppercase leading-none tracking-[.10em] ${
              delayed ? "text-danger" : "text-ok"
            }`}
          >
            {status}
          </div>
        </div>
        <div className="text-[12.5px] font-semibold text-ink-soft">{line2}</div>
        <div className="text-[12.5px] text-ink-faint">{line3}</div>
      </div>
      <GoldCta onClick={onOpen} aria-label={`Open booking ${code}`}>
        <span className="font-mono tracking-[.14em]">{code}</span> →
      </GoldCta>
    </Panel>
  );
}
