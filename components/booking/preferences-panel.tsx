"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { MEAL_OPTIONS } from "@/lib/data";
import type { Addons, BookingView } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXTRAS: Array<{ key: keyof Addons; label: string; note: string }> = [
  // The lounge note is per-flight, so it is filled in at render.
  { key: "lounge", label: "Lounge access", note: "" },
  { key: "wifi", label: "Full-flight Wi-Fi", note: "Streaming quality" },
  { key: "priority", label: "Priority boarding", note: "Group 2 · early bin access" },
];

/**
 * Meal preference and the paid extras. `addons` is the details screen's working
 * draft, deliberately not `booking.addons` — it holds edits the record has not
 * been given yet; `booking` is only read for the flight the lounge sits in.
 */
export function PreferencesPanel({
  booking,
  addons,
  canEdit,
  onChange,
}: {
  booking: BookingView;
  addons: Addons;
  canEdit: boolean;
  onChange: (patch: Partial<Addons>) => void;
}) {
  const loungeTerminal = booking.flight.fromTerm.split(" · ")[0];

  return (
    <Panel className="flex flex-col gap-[22px] p-8">
      <Eyebrow>Meal preference</Eyebrow>
      {canEdit ? (
        <Select value={addons.meal} onValueChange={(meal) => onChange({ meal: meal ?? addons.meal })}>
          <SelectTrigger className="h-auto w-full rounded-[10px] border-rule-field bg-paper-card px-[15px] py-[13px] text-sm text-ink focus:ring-[3px] focus:ring-gold/30 focus:ring-offset-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {MEAL_OPTIONS.map((m) => (
                /* pl-3 + the group's p-1 lines item text up with the trigger's 15px
                   padding + 1px border, so the popup sits flush over the trigger. */
                <SelectItem key={m} value={m} className="pl-3">
                  {m}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : (
        <div className="text-sm font-semibold text-ink">{addons.meal}</div>
      )}

      <Separator className="bg-rule-softer" />
      <Eyebrow>Extras</Eyebrow>

      <div className="flex flex-col gap-3.5">
        {EXTRAS.map((extra) => {
          const on = Boolean(addons[extra.key]);
          const note =
            extra.key === "lounge" ? `Meridian Lounge · SJC ${loungeTerminal}` : extra.note;
          return (
            <div key={extra.key} className="flex items-center justify-between gap-5">
              <div className="flex flex-col gap-[3px]">
                <div className="text-sm font-semibold text-ink">{extra.label}</div>
                <div className="text-[12.5px] text-ink-faint">{note}</div>
              </div>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => onChange({ [extra.key]: !on } as Partial<Addons>)}
                className={cn(
                  "w-[88px] rounded-lg border py-2 text-center text-xs font-semibold whitespace-nowrap",
                  on
                    ? "border-gold bg-gold text-navy"
                    : canEdit
                      ? "border-rule-mid bg-paper-card text-ink-faint"
                      : "border-ok-border bg-ok-bg text-ink-faint",
                  canEdit ? "cursor-pointer" : "cursor-default"
                )}
              >
                {/* Added either way once it is on; only the off state depends on
                    whether the guest can still change it. */}
                {on ? "Added" : canEdit ? "Add" : "Not added"}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
