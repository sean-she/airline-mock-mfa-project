import type { CSSProperties } from "react";
import type { CabinSection, SeatStatus, Tier } from "./types";

/** Per-tier geometry. Every seat dimension in the design derives from this. */
export function dims(tier: Tier) {
  if (tier === "business") return { w: 62, h: 56, r: 12, head: 15, gap: 14, aisle: 64, font: 11, pitch: 20 };
  if (tier === "premium") return { w: 44, h: 46, r: 9, head: 12, gap: 9, aisle: 46, font: 10, pitch: 13 };
  return { w: 33, h: 34, r: 7, head: 9, gap: 6, aisle: 34, font: 9, pitch: 8 };
}

export function palette(status: SeatStatus) {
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
 * Seat geometry is computed per tier, so these stay inline styles rather than
 * Tailwind classes — the values are arithmetic, not a fixed scale.
 */
export function seatStyle(tier: Tier, status: SeatStatus, interactive: boolean): SeatParts {
  const d = dims(tier);
  const p = palette(status);

  const label: CSSProperties = {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: d.font,
    fontWeight: 600,
    color: p.text,
    flex: "none",
  };

  const wrap: CSSProperties = {
    position: "relative",
    width: d.w,
    height: d.h,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    cursor: interactive ? "pointer" : "default",
    transition: "transform .12s ease",
  };

  if (tier === "business") {
    const arm: CSSProperties = {
      position: "absolute",
      bottom: 10,
      width: 7,
      height: Math.round((d.h - 25) * 0.74),
      border: `1.5px solid ${p.border}`,
      borderRadius: 3,
      background: p.head,
      boxSizing: "border-box",
    };
    return {
      wrap,
      head: {
        width: Math.round(d.w * 0.66),
        height: 15,
        // Longhands, not `border` + `borderBottom: none`: React warns when it
        // diffs a shorthand against a longhand for the same property.
        borderTop: `1.5px solid ${p.border}`,
        borderLeft: `1.5px solid ${p.border}`,
        borderRight: `1.5px solid ${p.border}`,
        borderRadius: `${d.r}px ${d.r}px 3px 3px`,
        background: p.head,
        boxSizing: "border-box",
        flex: "none",
      },
      cushion: {
        ...label,
        width: d.w - 18,
        height: d.h - 24,
        border: `1.5px solid ${p.border}`,
        borderRadius: "4px 4px 7px 7px",
        background: p.fill,
      },
      armL: { ...arm, left: 0 },
      armR: { ...arm, right: 0 },
      foot: {
        width: Math.round(d.w * 0.44),
        height: 8,
        marginTop: 1,
        border: `1.5px solid ${p.border}`,
        borderRadius: `2px 2px ${d.r}px ${d.r}px`,
        background: p.head,
        boxSizing: "border-box",
        flex: "none",
      },
    };
  }
  if (tier === "premium") {
    const arm: CSSProperties = {
      position: "absolute",
      bottom: 3,
      width: 5,
      height: Math.round((d.h - 13) * 0.62),
      border: `1.5px solid ${p.border}`,
      borderRadius: 2,
      background: p.head,
      boxSizing: "border-box",
    };
    return {
      wrap,
      head: {
        width: d.w,
        height: 12,
        // Longhands, not `border` + `borderBottom: none`: React warns when it
        // diffs a shorthand against a longhand for the same property.
        borderTop: `1.5px solid ${p.border}`,
        borderLeft: `1.5px solid ${p.border}`,
        borderRight: `1.5px solid ${p.border}`,
        borderRadius: `${d.r}px ${d.r}px 5px 5px`,
        background: p.head,
        boxSizing: "border-box",
        flex: "none",
      },
      cushion: {
        ...label,
        width: d.w - 10,
        height: d.h - 12,
        border: `1.5px solid ${p.border}`,
        borderRadius: `3px 3px ${d.r}px ${d.r}px`,
        background: p.fill,
      },
      armL: { ...arm, left: 0 },
      armR: { ...arm, right: 0 },
      foot: HIDDEN,
    };
  }
  return {
    wrap,
    head: {
      width: Math.round(d.w * 0.54),
      height: 8,
      // See the note on the business/premium heads above.
      borderTop: `1.5px solid ${p.border}`,
      borderLeft: `1.5px solid ${p.border}`,
      borderRight: `1.5px solid ${p.border}`,
      borderRadius: `${d.r}px ${d.r}px 2px 2px`,
      background: p.head,
      boxSizing: "border-box",
      flex: "none",
    },
    cushion: {
      ...label,
      width: d.w,
      height: d.h - 8,
      border: `1.5px solid ${p.border}`,
      borderRadius: `3px 3px ${d.r}px ${d.r}px`,
      background: p.fill,
    },
    armL: HIDDEN,
    armR: HIDDEN,
    foot: HIDDEN,
  };
}

/**
 * Deterministic occupancy stand-in so the map looks plausible without a
 * backend. Replace with real inventory from your availability service.
 */
export function isTaken(row: number, letter: string) {
  const li = letter.charCodeAt(0) - 65;
  return (row * 13 + li * 7 + (row % 3) * 5) % 10 < 4;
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

export function tierOf(seat: string, layout: CabinSection[]): Tier {
  const n = parseInt(seat, 10);
  return layout.find((s) => s.rows.includes(n))?.tier ?? "economy";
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
