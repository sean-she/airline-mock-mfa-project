import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { seatStyle } from "@/lib/seat-map";
import type { CabinSection } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

const STATUSES = [
  { label: "Available", className: "bg-paper-card border-[1.5px] border-[#C7CCD5]" },
  { label: "Occupied", className: "bg-[#DEDDD8]" },
  { label: "Assigned", className: "bg-navy" },
  { label: "Selected", className: "bg-gold" },
];

export function SeatLegend({ layout }: { layout: CabinSection[] }) {
  return (
    <Panel radius="md" className="flex flex-col gap-5 p-6">
      <Eyebrow>Legend</Eyebrow>
      <div className="flex flex-col gap-3">
        {STATUSES.map((s) => (
          <div key={s.label} className="flex items-center gap-3">
            <div className={`h-[22px] w-[22px] rounded-md ${s.className}`} />
            <div className="text-[12.5px] text-ink-soft">{s.label}</div>
          </div>
        ))}
      </div>

      <Separator className="bg-rule-soft" />

      <div className="flex flex-col gap-3.5">
        <Eyebrow>Cabin shapes</Eyebrow>
        {layout.map((sec) => {
          const parts = seatStyle(sec.tier, "open", false);
          return (
            <div key={sec.cabin} className="flex items-end gap-3.5">
              <div className="flex w-[70px] justify-center">
                <div style={parts.wrap}>
                  <div style={parts.head} />
                  <div style={parts.cushion} />
                  <div style={parts.foot} />
                  <div style={parts.armL} />
                  <div style={parts.armR} />
                </div>
              </div>
              <div className="flex flex-col gap-[3px] pb-0.5">
                <div className="text-[12.5px] font-semibold text-navy">{sec.cabin}</div>
                <div className="text-[11.5px] text-ink-faint">{sec.note}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
