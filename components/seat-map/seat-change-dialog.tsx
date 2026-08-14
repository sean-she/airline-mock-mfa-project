"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/eyebrow";
import { WarnBanner } from "@/components/warn-banner";

export function SeatChangeDialog({
  open,
  onOpenChange,
  fromSeat,
  fromCabin,
  toSeat,
  toCabin,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fromSeat: string;
  fromCabin: string;
  toSeat: string;
  toCabin: string;
  onConfirm: () => void;
}) {
  const crossing = Boolean(toCabin) && toCabin !== fromCabin;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[492px] gap-6 rounded-2xl border-0 bg-paper-card p-9 ring-0 sm:max-w-[492px]"
      >
        <div className="flex flex-col gap-2.5">
          <Eyebrow>Confirm seat change</Eyebrow>
          <DialogTitle className="font-serif text-[30px] leading-[1.15] font-normal text-ink">
            {crossing ? "This change crosses cabin class" : `Reassign seat ${fromSeat} to ${toSeat}`}
          </DialogTitle>
        </div>

        <div className="flex items-center gap-5 rounded-xl border border-rule-soft bg-paper-shell px-[22px] py-[18px]">
          <div className="flex flex-col gap-1">
            <Eyebrow className="tracking-[.12em] text-ink-fainter">From</Eyebrow>
            <div className="text-[17px] font-semibold text-navy">{fromSeat}</div>
            <div className="text-xs text-ink-faint">{fromCabin}</div>
          </div>
          <div className="text-[18px] text-gold">→</div>
          <div className="flex flex-col gap-1">
            <Eyebrow className="tracking-[.12em] text-ink-fainter">To</Eyebrow>
            <div className="text-[17px] font-semibold text-navy">{toSeat}</div>
            <div className="text-xs text-ink-faint">{toCabin}</div>
          </div>
        </div>

        {crossing ? (
          <WarnBanner size="sm">
            Moving from {fromCabin} to {toCabin} changes the cabin class on this booking. A fare difference may
            apply and must be collected before departure.
          </WarnBanner>
        ) : null}

        <DialogDescription className="text-[12.5px] leading-[1.65] text-ink-faint">
          The guest will receive an updated boarding pass by email. This action is logged against agent ID OPS-4471.
        </DialogDescription>

        <div className="flex gap-3">
          <Button variant="outlineSand" size="formSm" onClick={() => onOpenChange(false)} className="flex-1">
            Cancel
          </Button>
          <Button variant="navy" size="formSm" onClick={onConfirm} className="flex-[1.4]">
            Confirm change
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
