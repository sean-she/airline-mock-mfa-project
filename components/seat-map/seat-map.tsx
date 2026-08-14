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
  type Dims,
} from "@/lib/seat-map";
import type { CabinBlock, CabinSection, SeatStatus } from "@/lib/types";

export interface HoverInfo {
  label: string;
  cabin: string;
  type: string;
  status: string;
  feature: string;
  x: number;
  y: number;
}

/** The row-number gutters either side of every row. */
const ROW_LABEL_WIDTH = 26;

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

        {layout.map((section) => (
          <Cabin
            key={section.cabin}
            section={section}
            currentSeat={currentSeat}
            selectedSeat={selectedSeat}
            interactive={interactive}
            onSelect={onSelect}
            onHover={setHover}
            onHoverEnd={() => setHover(null)}
          />
        ))}
      </div>

      {hover ? <SeatTooltip info={hover} /> : null}
    </>
  );
}

/** Which of the four states a seat is in. The assigned seat wins over everything. */
function statusOf(
  id: string,
  row: number,
  letter: string,
  currentSeat: string,
  selectedSeat: string | null
): SeatStatus {
  if (id === currentSeat) return "current";
  if (id === selectedSeat) return "selected";
  if (isTaken(row, letter)) return "taken";
  return "open";
}

interface CabinProps {
  section: CabinSection;
  currentSeat: string;
  selectedSeat: string | null;
  interactive: boolean;
  onSelect: (seat: string) => void;
  onHover: (info: HoverInfo) => void;
  onHoverEnd: () => void;
}

/** One cabin: its rule, column letters, rows of seats, then the fixtures aft of it. */
function Cabin({
  section,
  currentSeat,
  selectedSeat,
  interactive,
  onSelect,
  onHover,
  onHoverEnd,
}: CabinProps) {
  const d = dims(section.tier);
  const columns = section.left.length + section.right.length;
  const seatArea = columns * d.w + (columns - 2) * d.gap + d.aisle + d.gap * 2;

  const seat = (row: number, letter: string) => (
    <Seat
      key={`${row}${letter}`}
      section={section}
      row={row}
      letter={letter}
      status={statusOf(`${row}${letter}`, row, letter, currentSeat, selectedSeat)}
      interactive={interactive}
      onSelect={onSelect}
      onHover={onHover}
      onHoverEnd={onHoverEnd}
    />
  );

  return (
    <div className="flex w-full flex-col items-center gap-[18px]">
      <div className="flex w-full max-w-[520px] items-center gap-4">
        <div className="text-[11px] font-semibold uppercase tracking-eyebrow text-navy">{section.cabin}</div>
        <div className="h-px flex-1 bg-rule-soft" />
        <div className="text-[11px] tracking-[.04em] text-ink-fainter">{section.note}</div>
      </div>

      <ColumnLetters section={section} d={d} />

      <div className="flex flex-col items-center" style={{ gap: d.pitch }}>
        {section.rows.map((row) => (
          <div key={row} className="flex items-end" style={{ gap: d.gap }}>
            <div
              className="self-center text-right text-[11px] text-ink-fainter"
              style={{ width: ROW_LABEL_WIDTH }}
            >
              {row}
            </div>
            <div className="flex items-end" style={{ gap: d.gap }}>
              {section.left.map((letter) => seat(row, letter))}
            </div>
            <div style={{ width: d.aisle }} />
            <div className="flex items-end" style={{ gap: d.gap }}>
              {section.right.map((letter) => seat(row, letter))}
            </div>
            <div className="self-center text-[11px] text-ink-fainter" style={{ width: ROW_LABEL_WIDTH }}>
              {row}
            </div>
          </div>
        ))}
      </div>

      <CabinFixtures blocks={section.blocks} width={seatArea} />
    </div>
  );
}

/** The A/C/D/F strip above a cabin's rows, aligned to the same gutters and aisle. */
function ColumnLetters({ section, d }: { section: CabinSection; d: Dims }) {
  return (
    <div className="flex items-center text-[10px] tracking-[.10em] text-ink-ghost" style={{ gap: d.gap }}>
      <div style={{ width: ROW_LABEL_WIDTH }} />
      <div className="flex items-end" style={{ gap: d.gap }}>
        {section.left.map((letter) => (
          <div key={letter} className="text-center" style={{ width: d.w }}>
            {letter}
          </div>
        ))}
      </div>
      <div style={{ width: d.aisle }} />
      <div className="flex items-end" style={{ gap: d.gap }}>
        {section.right.map((letter) => (
          <div key={letter} className="text-center" style={{ width: d.w }}>
            {letter}
          </div>
        ))}
      </div>
      <div style={{ width: ROW_LABEL_WIDTH }} />
    </div>
  );
}

/** Lavatories, galleys and exit rows, sitting aft of the cabin they belong to. */
function CabinFixtures({ blocks, width }: { blocks: CabinBlock[]; width: number }) {
  return (
    <div className="mb-[30px] mt-5 flex gap-[7px]" style={{ width }}>
      {blocks.map((block, i) => (
        <div key={i} style={{ flex: block.flex, ...blockStyle(block.kind) }}>
          {block.label}
        </div>
      ))}
    </div>
  );
}

interface SeatProps {
  section: CabinSection;
  row: number;
  letter: string;
  status: SeatStatus;
  interactive: boolean;
  onSelect: (seat: string) => void;
  onHover: (info: HoverInfo) => void;
  onHoverEnd: () => void;
}

function Seat({ section, row, letter, status, interactive, onSelect, onHover, onHoverEnd }: SeatProps) {
  const id = `${row}${letter}`;
  const clickable = interactive && (status === "open" || status === "selected");
  const parts = seatStyle(section.tier, status, clickable);

  return (
    <div
      role={clickable ? "button" : undefined}
      aria-label={`Seat ${id} · ${statusLabel(status)}`}
      style={parts.wrap}
      className="hover:-translate-y-0.5"
      onMouseEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onHover({
          label: id,
          cabin: section.cabin,
          type: seatType(letter),
          status: statusLabel(status),
          feature: seatFeature(section, row),
          x: rect.left + rect.width / 2,
          y: rect.top,
        });
      }}
      onMouseLeave={onHoverEnd}
      onClick={() => clickable && onSelect(id)}
    >
      <div style={parts.head} />
      <div style={parts.cushion}>{id}</div>
      <div style={parts.foot} />
      <div style={parts.armL} />
      <div style={parts.armR} />
    </div>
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
