"use client";

import { useState } from "react";
import {
  blockStyle,
  dims,
  isTaken,
  seatFeature,
  seatStyle,
  seatType,
  statusLabel,
} from "@/lib/seat-map";
import type { CabinSection, SeatStatus } from "@/lib/types";

export interface HoverInfo {
  label: string;
  cabin: string;
  type: string;
  status: string;
  feature: string;
  x: number;
  y: number;
}

interface SeatMapProps {
  layout: CabinSection[];
  /** Seat currently assigned to the booking. */
  currentSeat: string;
  /** Staged seat, not yet confirmed. */
  selectedSeat: string | null;
  onSelect: (seat: string) => void;
  /** Agents can reassign; passengers get a read-only map. */
  interactive: boolean;
}

export function SeatMap({
  layout,
  currentSeat,
  selectedSeat,
  onSelect,
  interactive,
}: SeatMapProps) {
  const [hover, setHover] = useState<HoverInfo | null>(null);

  return (
    <>
      <div className="flex flex-col items-center rounded-[140px_140px_20px_20px] border border-rule bg-paper-card px-10 pb-14 pt-[70px]">
        <div className="mb-11 font-mono text-[10px] tracking-[.20em] text-ink-ghost">FWD</div>

        {layout.map((sec) => {
          const d = dims(sec.tier);
          const seatArea =
            (sec.left.length + sec.right.length) * d.w +
            (sec.left.length + sec.right.length - 2) * d.gap +
            d.aisle +
            d.gap * 2;

          const renderSeat = (row: number, letter: string) => {
            const id = `${row}${letter}`;
            let status: SeatStatus = "open";
            if (id === currentSeat) status = "current";
            else if (id === selectedSeat) status = "selected";
            else if (isTaken(row, letter)) status = "taken";

            const clickable = interactive && (status === "open" || status === "selected");
            const parts = seatStyle(sec.tier, status, clickable);

            return (
              <div
                key={id}
                role={clickable ? "button" : undefined}
                aria-label={`Seat ${id} · ${statusLabel(status)}`}
                style={parts.wrap}
                className="hover:-translate-y-0.5"
                onMouseEnter={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setHover({
                    label: id,
                    cabin: sec.cabin,
                    type: seatType(letter),
                    status: statusLabel(status),
                    feature: seatFeature(sec, row),
                    x: r.left + r.width / 2,
                    y: r.top,
                  });
                }}
                onMouseLeave={() => setHover(null)}
                onClick={() => clickable && onSelect(id)}
              >
                <div style={parts.head} />
                <div style={parts.cushion}>{id}</div>
                <div style={parts.foot} />
                <div style={parts.armL} />
                <div style={parts.armR} />
              </div>
            );
          };

          return (
            <div key={sec.cabin} className="flex w-full flex-col items-center gap-[18px]">
              <div className="flex w-full max-w-[520px] items-center gap-4">
                <div className="text-[11px] font-semibold uppercase tracking-eyebrow text-navy">{sec.cabin}</div>
                <div className="h-px flex-1 bg-rule-soft" />
                <div className="text-[11px] tracking-[.04em] text-ink-fainter">{sec.note}</div>
              </div>

              {/* column letters */}
              <div
                className="flex items-center text-[10px] tracking-[.10em] text-ink-ghost"
                style={{ gap: d.gap }}
              >
                <div style={{ width: 26 }} />
                <div className="flex items-end" style={{ gap: d.gap }}>
                  {sec.left.map((L) => (
                    <div key={L} className="text-center" style={{ width: d.w }}>
                      {L}
                    </div>
                  ))}
                </div>
                <div style={{ width: d.aisle }} />
                <div className="flex items-end" style={{ gap: d.gap }}>
                  {sec.right.map((L) => (
                    <div key={L} className="text-center" style={{ width: d.w }}>
                      {L}
                    </div>
                  ))}
                </div>
                <div style={{ width: 26 }} />
              </div>

              {/* rows */}
              <div className="flex flex-col items-center" style={{ gap: d.pitch }}>
                {sec.rows.map((row) => (
                  <div key={row} className="flex items-end" style={{ gap: d.gap }}>
                    <div className="self-center text-right text-[11px] text-ink-fainter" style={{ width: 26 }}>
                      {row}
                    </div>
                    <div className="flex items-end" style={{ gap: d.gap }}>
                      {sec.left.map((L) => renderSeat(row, L))}
                    </div>
                    <div style={{ width: d.aisle }} />
                    <div className="flex items-end" style={{ gap: d.gap }}>
                      {sec.right.map((L) => renderSeat(row, L))}
                    </div>
                    <div className="self-center text-[11px] text-ink-fainter" style={{ width: 26 }}>
                      {row}
                    </div>
                  </div>
                ))}
              </div>

              {/* lavatories, galleys, exit rows */}
              <div className="mb-[30px] mt-5 flex gap-[7px]" style={{ width: seatArea }}>
                {sec.blocks.map((bl, i) => (
                  <div key={i} style={{ flex: bl.flex, ...blockStyle(bl.kind) }}>
                    {bl.label}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {hover ? <SeatTooltip info={hover} /> : null}
    </>
  );
}

function SeatTooltip({ info }: { info: HoverInfo }) {
  return (
    <div
      className="pointer-events-none fixed z-[100] flex min-w-[206px] -translate-x-1/2 -translate-y-full flex-col gap-[11px] rounded-xl bg-navy px-[18px] py-4 text-white shadow-[0_14px_34px_rgba(11,37,69,.26)]"
      style={{ left: info.x, top: info.y - 14 }}
    >
      <div className="flex items-baseline gap-2.5">
        <div className="font-serif text-[22px] leading-none">{info.label}</div>
        <div className="text-[11px] font-semibold uppercase tracking-[.10em] text-gold">{info.status}</div>
      </div>
      <div className="h-px bg-navy-rule" />
      <div className="flex flex-col gap-[5px] text-xs text-onnavy-label">
        <Row label="Cabin" value={info.cabin} />
        <Row label="Seat type" value={info.type} />
        <Row label="Feature" value={info.feature} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-[18px]">
      <span>{label}</span>
      <span className="text-white">{value}</span>
    </div>
  );
}
