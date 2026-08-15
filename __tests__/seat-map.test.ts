/**
 * Seat geometry and the derived labels around it. All pure, all per-tier — the
 * numbers live in the `TIERS` spec table in lib/seat-map.ts, and these tests
 * pin the parts of it a refactor could quietly flatten.
 */
import { describe, expect, it } from "vitest";
import { FLEET } from "@/lib/data";
import { blockStyle, cabinOf, dims, isTaken, seatFeature, seatStyle, seatType, statusLabel } from "@/lib/seat-map";

const A321 = FLEET["Airbus A321neo"];
const [FIRST, PREMIUM, MAIN] = A321;

describe("seatStyle", () => {
  it("gives business both armrests and a footrest", () => {
    const seat = seatStyle("business", "open", true);
    expect(seat.armL.display).not.toBe("none");
    expect(seat.armR.display).not.toBe("none");
    expect(seat.foot.display).not.toBe("none");
  });

  it("gives premium armrests but no footrest", () => {
    const seat = seatStyle("premium", "open", true);
    expect(seat.armL.display).not.toBe("none");
    expect(seat.foot.display).toBe("none");
  });

  it("gives economy neither", () => {
    const seat = seatStyle("economy", "open", true);
    expect(seat.armL.display).toBe("none");
    expect(seat.armR.display).toBe("none");
    expect(seat.foot.display).toBe("none");
  });

  it("mirrors the armrests to opposite edges", () => {
    const seat = seatStyle("business", "open", true);
    expect(seat.armL).toMatchObject({ left: 0 });
    expect(seat.armR).toMatchObject({ right: 0 });
    expect(seat.armL.right).toBeUndefined();
  });

  /**
   * Business states its cushion radius rather than deriving it from `dims().r`,
   * because the two have never matched. Deriving it would be a visible change
   * to the drawing, so the mismatch is pinned here on purpose.
   */
  it("keeps the business cushion radius independent of the tier radius", () => {
    const { cushion } = seatStyle("business", "open", false);
    expect(dims("business").r).toBe(12);
    expect(cushion.borderRadius).toBe("4px 4px 7px 7px");
  });

  it("sizes every part off the tier's dims", () => {
    for (const tier of ["business", "premium", "economy"] as const) {
      const d = dims(tier);
      const seat = seatStyle(tier, "open", false);
      expect(seat.wrap).toMatchObject({ width: d.w, height: d.h });
      expect(Number(seat.head.width)).toBeLessThanOrEqual(d.w);
      expect(Number(seat.cushion.width)).toBeLessThanOrEqual(d.w);
      expect(seat.cushion.fontSize).toBe(d.font);
    }
  });

  it("colours the four seat states differently", () => {
    const fills = (["open", "taken", "current", "selected"] as const).map(
      (status) => seatStyle("economy", status, true).cushion.background
    );
    expect(new Set(fills).size).toBe(4);
  });

  it("only shows a pointer where the seat can be picked", () => {
    expect(seatStyle("economy", "open", true).wrap.cursor).toBe("pointer");
    expect(seatStyle("economy", "open", false).wrap.cursor).toBe("default");
  });

  it("draws the head with border longhands, which React needs to diff cleanly", () => {
    const { head } = seatStyle("economy", "open", false);
    expect(head.borderTop).toBeDefined();
    expect(head.borderBottom).toBeUndefined();
    expect(head.border).toBeUndefined();
  });
});

describe("isTaken", () => {
  it("answers the same way every time it is asked", () => {
    for (const [row, letter] of [
      [12, "A"],
      [14, "C"],
      [22, "F"],
    ] as const) {
      const first = isTaken(row, letter);
      expect(isTaken(row, letter)).toBe(first);
      expect(isTaken(row, letter)).toBe(first);
    }
  });

  it("sells roughly four seats in ten", () => {
    let taken = 0;
    let total = 0;
    for (const row of MAIN.rows) {
      for (const letter of [...MAIN.left, ...MAIN.right]) {
        total++;
        if (isTaken(row, letter)) taken++;
      }
    }
    expect(taken / total).toBeGreaterThan(0.2);
    expect(taken / total).toBeLessThan(0.6);
  });
});

describe("cabinOf", () => {
  it("reads the cabin off the row number", () => {
    expect(cabinOf("2D", A321)).toBe("Meridian First");
    expect(cabinOf("8C", A321)).toBe("Premium Select");
    expect(cabinOf("14A", A321)).toBe("Main Cabin");
  });

  it("falls back to Main Cabin for a row no section claims", () => {
    expect(cabinOf("5A", A321)).toBe("Main Cabin");
    expect(cabinOf("99Z", A321)).toBe("Main Cabin");
  });
});

describe("seat labels", () => {
  it("names the seat position by letter", () => {
    expect(seatType("A")).toBe("Window");
    expect(seatType("F")).toBe("Window");
    expect(seatType("C")).toBe("Aisle");
    expect(seatType("D")).toBe("Aisle");
    expect(seatType("B")).toBe("Middle");
    expect(seatType("E")).toBe("Middle");
  });

  it("describes a row by where it sits in its section", () => {
    expect(seatFeature(FIRST, FIRST.rows[0])).toBe("Flat-recline · 60in pitch");
    expect(seatFeature(PREMIUM, PREMIUM.rows[0])).toBe("Bulkhead · 38in pitch");
    expect(seatFeature(PREMIUM, PREMIUM.rows[1])).toBe("Extra legroom · 38in pitch");
    expect(seatFeature(MAIN, MAIN.rows[0])).toBe("Bulkhead · 31in pitch");
    expect(seatFeature(MAIN, MAIN.rows[MAIN.rows.length - 1])).toBe("Aft cabin · 31in pitch");
    expect(seatFeature(MAIN, MAIN.rows[3])).toBe("Standard · 31in pitch");
  });

  it("names each seat state for the legend", () => {
    expect(statusLabel("current")).toBe("Assigned");
    expect(statusLabel("selected")).toBe("Selected");
    expect(statusLabel("taken")).toBe("Occupied");
    expect(statusLabel("open")).toBe("Available");
  });

  it("draws exits shorter than the cabin blocks around them", () => {
    expect(blockStyle("exit").height).toBeLessThan(Number(blockStyle("galley").height));
    expect(blockStyle("galley").backgroundImage).toContain("repeating-linear-gradient");
  });
});
