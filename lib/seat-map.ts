import type { CSSProperties } from "react";
import type { CabinSection, SeatStatus, Tier } from "./types";

/** Per-tier geometry. Every seat dimension in the design derives from this. */
export function dims(tier: Tier) {
  if (tier === "business") return { w: 62, h: 56, r: 12, gap: 14, aisle: 64, font: 11, pitch: 20 };
  if (tier === "premium") return { w: 44, h: 46, r: 9, gap: 9, aisle: 46, font: 10, pitch: 13 };
  return { w: 33, h: 34, r: 7, gap: 6, aisle: 34, font: 9, pitch: 8 };
}

export type Dims = ReturnType<typeof dims>;

function palette(status: SeatStatus) {
  if (status === "current") return { fill: "#0B2545", border: "#0B2545", head: "#1B3A63", text: "#FFFFFF" };
  if (status === "selected") return { fill: "#C7A86B", border: "#AE8E4F", head: "#DCC38D", text: "#0B2545" };
  if (status === "taken") return { fill: "#DEDDD8", border: "#DEDDD8", head: "#CBCAC4", text: "#9C9A93" };
  return { fill: "#FFFFFF", border: "#C7CCD5", head: "#EBEEF2", text: "#5A6472" };
}

export interface SeatParts {
  wrap: CSSProperties;
  head: CSSProperties;
  cushion: CSSProperties;
  armL: CSSProperties;
  armR: CSSProperties;
  foot: CSSProperties;
}

const HIDDEN: CSSProperties = { display: "none" };

/**
 * How one tier's seat is drawn. Every tier builds the same parts out of the
 * same properties; only these numbers change, and which parts exist at all.
 *
 * Widths given as a ratio are taken against `dims().w`; the head's top corners
 * and the foot's bottom corners always follow `dims().r`. The cushion's corners
 * do not — see the note on `business` below.
 */
interface TierSpec {
  head: { widthRatio: number; height: number; bottomRadius: number };
  cushion: { insetX: number; insetY: number; topRadius: number; bottomRadius: number };
  /** Armrests: absent in economy. Height is `(seat height − inset) × scale`. */
  arm: { bottom: number; width: number; heightInset: number; heightScale: number; radius: number } | null;
  /** Foot rest: business only. */
  foot: { widthRatio: number; height: number; marginTop: number; topRadius: number } | null;
}

const TIERS: Record<Tier, TierSpec> = {
  business: {
    head: { widthRatio: 0.66, height: 15, bottomRadius: 3 },
    // `cushion.bottomRadius` is 7 while this tier's `dims().r` is 12. Premium
    // and economy happen to match their own `r`; business does not, and always
    // has not, so the radii are stated per tier rather than derived from `r`.
    cushion: { insetX: 18, insetY: 24, topRadius: 4, bottomRadius: 7 },
    arm: { bottom: 10, width: 7, heightInset: 25, heightScale: 0.74, radius: 3 },
    foot: { widthRatio: 0.44, height: 8, marginTop: 1, topRadius: 2 },
  },
  premium: {
    head: { widthRatio: 1, height: 12, bottomRadius: 5 },
    cushion: { insetX: 10, insetY: 12, topRadius: 3, bottomRadius: 9 },
    arm: { bottom: 3, width: 5, heightInset: 13, heightScale: 0.62, radius: 2 },
    foot: null,
  },
  economy: {
    head: { widthRatio: 0.54, height: 8, bottomRadius: 2 },
    cushion: { insetX: 0, insetY: 8, topRadius: 3, bottomRadius: 7 },
    arm: null,
    foot: null,
  },
};

const corners = (top: number, bottom: number) => `${top}px ${top}px ${bottom}px ${bottom}px`;

/**
 * Seat geometry is computed per tier, so these stay inline styles rather than
 * Tailwind classes — the values are arithmetic, not a fixed scale.
 */
export function seatStyle(tier: Tier, status: SeatStatus, interactive: boolean): SeatParts {
  const d = dims(tier);
  const p = palette(status);
  const spec = TIERS[tier];
  const border = `1.5px solid ${p.border}`;

  const arm: CSSProperties | null = spec.arm && {
    position: "absolute",
    bottom: spec.arm.bottom,
    width: spec.arm.width,
    height: Math.round((d.h - spec.arm.heightInset) * spec.arm.heightScale),
    border,
    borderRadius: spec.arm.radius,
    background: p.head,
    boxSizing: "border-box",
  };

  return {
    wrap: {
      position: "relative",
      width: d.w,
      height: d.h,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      cursor: interactive ? "pointer" : "default",
      transition: "transform .12s ease",
    },
    head: {
      width: Math.round(d.w * spec.head.widthRatio),
      height: spec.head.height,
      // Longhands, not `border` + `borderBottom: none`: React warns when it
      // diffs a shorthand against a longhand for the same property.
      borderTop: border,
      borderLeft: border,
      borderRight: border,
      borderRadius: corners(d.r, spec.head.bottomRadius),
      background: p.head,
      boxSizing: "border-box",
      flex: "none",
    },
    cushion: {
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: d.font,
      fontWeight: 600,
      color: p.text,
      flex: "none",
      width: d.w - spec.cushion.insetX,
      height: d.h - spec.cushion.insetY,
      border,
      borderRadius: corners(spec.cushion.topRadius, spec.cushion.bottomRadius),
      background: p.fill,
    },
    armL: arm ? { ...arm, left: 0 } : HIDDEN,
    armR: arm ? { ...arm, right: 0 } : HIDDEN,
    foot: spec.foot
      ? {
          width: Math.round(d.w * spec.foot.widthRatio),
          height: spec.foot.height,
          marginTop: spec.foot.marginTop,
          border,
          borderRadius: corners(spec.foot.topRadius, d.r),
          background: p.head,
          boxSizing: "border-box",
          flex: "none",
        }
      : HIDDEN,
  };
}

/** Of every ten seats, how many the occupancy stand-in marks as sold. */
const SOLD_PER_TEN = 4;

/**
 * Deterministic occupancy stand-in so the map looks plausible without a
 * backend. Replace with real inventory from your availability service.
 *
 * Pure in the seat name, so a seat keeps its state across re-renders and
 * between the server and client passes.
 */
export function isTaken(row: number, letter: string) {
  const column = letter.charCodeAt(0) - 65;
  return (row * 13 + column * 7 + (row % 3) * 5) % 10 < SOLD_PER_TEN;
}

export function seatType(letter: string) {
  if (letter === "A" || letter === "F") return "Window";
  if (letter === "C" || letter === "D") return "Aisle";
  return "Middle";
}

export function seatFeature(sec: CabinSection, row: number) {
  const first = sec.rows[0];
  const last = sec.rows[sec.rows.length - 1];
  if (sec.tier === "business") return "Flat-recline · 60in pitch";
  if (sec.tier === "premium") return row === first ? "Bulkhead · 38in pitch" : "Extra legroom · 38in pitch";
  if (row === first) return "Bulkhead · 31in pitch";
  if (row === last) return "Aft cabin · 31in pitch";
  return "Standard · 31in pitch";
}

export function cabinOf(seat: string, layout: CabinSection[]) {
  const n = parseInt(seat, 10);
  return layout.find((s) => s.rows.includes(n))?.cabin ?? "Main Cabin";
}

export function statusLabel(status: SeatStatus) {
  if (status === "current") return "Assigned";
  if (status === "selected") return "Selected";
  if (status === "taken") return "Occupied";
  return "Available";
}

export function blockStyle(kind: string): CSSProperties {
  const base: CSSProperties = {
    height: 46,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
    fontSize: 9.5,
    letterSpacing: ".16em",
  };
  if (kind === "exit")
    return { ...base, height: 34, background: "#FDF7E9", border: "1px dashed #E2CFA4", color: "#A98545" };
  if (kind === "galley")
    return {
      ...base,
      backgroundImage: "repeating-linear-gradient(45deg,#EDE9E0 0 5px,#F8F6F1 5px 10px)",
      border: "1px solid #E1DCD2",
      color: "#8C8578",
    };
  return {
    ...base,
    backgroundImage: "repeating-linear-gradient(45deg,#F1EEE7 0 5px,#FBFAF6 5px 10px)",
    border: "1px solid #E4DFD3",
    color: "#A09889",
  };
}
