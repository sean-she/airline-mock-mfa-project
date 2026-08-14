"use client";

import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { Separator } from "@/components/ui/separator";
import { BAG_ALLOWANCE } from "@/lib/data";
import type { Addons } from "@/lib/types";

/** What the stepper will take the guest between. */
const MIN_BAGS = 0;
const MAX_BAGS = 4;

/**
 * Checked and cabin baggage. `addons` is the details screen's working draft,
 * deliberately not `booking.addons` — it holds edits the record has not been
 * given yet.
 */
export function BaggagePanel({
  addons,
  cabin,
  canEdit,
  onChange,
}: {
  addons: Addons;
  cabin: string;
  canEdit: boolean;
  onChange: (patch: Partial<Addons>) => void;
}) {
  return (
    <Panel className="flex flex-col gap-[26px] p-8">
      <Eyebrow>Baggage</Eyebrow>
      <div className="flex items-center justify-between gap-5">
        <div className="flex flex-col gap-1">
          <div className="text-sm font-semibold text-ink">Checked bags</div>
          <div className="text-[12.5px] text-ink-faint">
            {BAG_ALLOWANCE[cabin] ?? BAG_ALLOWANCE["Main Cabin"]}
          </div>
        </div>
        {canEdit ? (
          <div className="flex items-center gap-1.5">
            <Stepper label="−" onClick={() => onChange({ bags: Math.max(MIN_BAGS, addons.bags - 1) })} />
            <div className="w-[42px] text-center text-[15px] font-semibold">{addons.bags}</div>
            <Stepper label="+" onClick={() => onChange({ bags: Math.min(MAX_BAGS, addons.bags + 1) })} />
          </div>
        ) : (
          <div className="text-[15px] font-semibold text-ink">{addons.bags}</div>
        )}
      </div>

      <Separator className="bg-rule-softer" />

      <div className="flex items-center justify-between gap-5">
        <div className="flex flex-col gap-1">
          <div className="text-sm font-semibold text-ink">Cabin bag</div>
          <div className="text-[12.5px] text-ink-faint">1 carry-on + 1 personal item</div>
        </div>
        <div className="rounded-lg border border-ok-border bg-ok-bg px-3 py-[5px] text-[12.5px] font-semibold text-ok">
          Included
        </div>
      </div>
    </Panel>
  );
}

function Stepper({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-rule-field bg-paper-card text-base text-navy hover:border-gold"
    >
      {label}
    </button>
  );
}
