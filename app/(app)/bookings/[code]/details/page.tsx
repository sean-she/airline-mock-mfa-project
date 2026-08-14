"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { WarnBanner } from "@/components/warn-banner";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { useBooking } from "@/hooks/use-booking";
import { useRole } from "@/hooks/use-role";
import { getBooking, saveBookingDetails } from "@/lib/api";
import { MEAL_OPTIONS } from "@/lib/data";
import type { Addons } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const EXTRAS: Array<{ key: keyof Addons; label: string; note: string }> = [
  { key: "lounge", label: "Lounge access", note: "" },
  { key: "wifi", label: "Full-flight Wi-Fi", note: "Streaming quality" },
  { key: "priority", label: "Priority boarding", note: "Group 2 · early bin access" },
];

export default function BookingDetailsPage(props: PageProps<"/bookings/[code]/details">) {
  const { code } = use(props.params);
  const { session } = useSession();
  const { isAdmin, canEdit } = useRole();
  const { booking, loading, setBooking } = useBooking(code);
  const flash = useToast();

  /**
   * Pending edits, or `null` while the form still matches the saved record.
   * Nothing here reaches the booking until `save()` runs, so navigating away
   * discards the edits rather than leaving a change the audit trail never saw.
   */
  const [draft, setDraft] = useState<Addons | null>(null);
  const [savedFlash, setSavedFlash] = useState("");
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Snapshot taken when the page opens; the save diff is measured against it. */
  const baseline = useRef<Addons | null>(null);
  useEffect(() => {
    if (booking && !baseline.current) baseline.current = { ...booking.addons };
  }, [booking]);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  if (loading || !booking) return <main className="mx-auto max-w-[1140px] px-10 py-9" />;

  /** What the form shows: the pending edits if there are any, else the record. */
  const a = draft ?? booking.addons;
  const backLabel = isAdmin ? `Back to booking ${booking.code}` : "Back to my trip";
  const bagAllowance =
    booking.cabin === "Meridian First"
      ? "2 included · 32kg each"
      : booking.cabin === "Premium Select"
        ? "1 included · 23kg each"
        : "First bag chargeable · 23kg each";

  /** Stages one field. Local only — `save()` is the only thing that writes. */
  function patch(next: Partial<Addons>) {
    setDraft({ ...a, ...next });
  }

  async function save() {
    if (!booking || !baseline.current) return;
    const result = await saveBookingDetails(booking.code, baseline.current, a, session);
    // Rejected by the data layer — unreachable while the UI honours `canEdit`,
    // so leave the edits staged rather than silently dropping them.
    if (!result) return;
    baseline.current = { ...result.addons };
    setDraft(null);
    setBooking(await getBooking(booking.code, session));
    clearTimeout(savedTimer.current);
    setSavedFlash(`Saved · ${result.savedAt}`);
    savedTimer.current = setTimeout(() => setSavedFlash(""), 3000);
    flash(`Booking ${booking.code} updated`);
  }

  const paxFields = [
    ["Passenger name", booking.name],
    ["Confirmation code", booking.code],
    ["Flight", `${booking.flight.no} · ${booking.flight.from} — ${booking.flight.to}`],
    ["Departure", `${booking.flight.date} · ${booking.flight.dep}`],
    ["Aircraft", booking.flight.aircraft],
    ["Cabin & seat", `${booking.cabin} · ${booking.seat}`],
    ["Fare", `${booking.cabin} · fare class ${booking.fareClass}`],
    ["Email", booking.email],
    ["Mobile", booking.phone],
    ["Date of birth", booking.dob],
    ["Travel document", booking.doc],
    ["Frequent flyer", `${booking.ff} · ${booking.ffnum}`],
    ["Check-in", booking.checkedInLabel],
  ];

  return (
    <main className="mx-auto max-w-[1140px] px-10 pb-24 pt-9">
      <Link
        href={`/bookings/${booking.code}`}
        className="mb-[26px] inline-block text-[13px] text-gold-ink hover:text-navy hover:underline"
      >
        ← {backLabel}
      </Link>

      {!canEdit ? (
        <WarnBanner className="mb-[30px]">
          Window to modify booking details has closed. Please call our customer support line for assistance.
        </WarnBanner>
      ) : null}

      <header className="mb-[34px] flex flex-wrap items-end justify-between gap-8">
        <div className="flex flex-col gap-2.5">
          <Eyebrow>
            Booking {booking.code} · {booking.flight.no} · {booking.flight.from} — {booking.flight.to} ·{" "}
            {booking.flight.aircraft}
          </Eyebrow>
          <h1 className="font-serif text-[42px] leading-[1.08]">Passenger &amp; booking details</h1>
        </div>
        {canEdit ? (
          <div className="flex items-center gap-[18px]">
            {draft ? (
              <span className="text-[12.5px] text-ink-faint">Unsaved changes</span>
            ) : savedFlash ? (
              <span className="text-[12.5px] text-ok">{savedFlash}</span>
            ) : null}
            <Button onClick={save} variant="gold" size="formSm" className="px-[26px] tracking-[.03em]">
              Save changes
            </Button>
          </div>
        ) : null}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel className="flex flex-col gap-6 p-8">
          <Eyebrow>Passenger</Eyebrow>
          <dl className="flex flex-col">
            {paxFields.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 border-b border-rule-softer py-3.5">
                <dt className="text-[13px] text-ink-faint">{label}</dt>
                <dd className="text-right text-[13.5px] font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel className="flex flex-col gap-[26px] p-8">
            <Eyebrow>Baggage</Eyebrow>
            <div className="flex items-center justify-between gap-5">
              <div className="flex flex-col gap-1">
                <div className="text-sm font-semibold text-ink">Checked bags</div>
                <div className="text-[12.5px] text-ink-faint">{bagAllowance}</div>
              </div>
              {canEdit ? (
                <div className="flex items-center gap-1.5">
                  <Stepper label="−" onClick={() => patch({ bags: Math.max(0, a.bags - 1) })} />
                  <div className="w-[42px] text-center text-[15px] font-semibold">{a.bags}</div>
                  <Stepper label="+" onClick={() => patch({ bags: Math.min(4, a.bags + 1) })} />
                </div>
              ) : (
                <div className="text-[15px] font-semibold text-ink">{a.bags}</div>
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

          <Panel className="flex flex-col gap-[22px] p-8">
            <Eyebrow>Meal preference</Eyebrow>
            {canEdit ? (
              <Select value={a.meal} onValueChange={(meal) => patch({ meal: meal ?? a.meal })}>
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
              <div className="text-sm font-semibold text-ink">{a.meal}</div>
            )}

            <Separator className="bg-rule-softer" />
            <Eyebrow>Extras</Eyebrow>

            <div className="flex flex-col gap-3.5">
              {EXTRAS.map((x) => {
                const on = Boolean(a[x.key]);
                const note =
                  x.key === "lounge"
                    ? `Meridian Lounge · SJC ${booking.flight.fromTerm.split(" · ")[0]}`
                    : x.note;
                return (
                  <div key={x.key} className="flex items-center justify-between gap-5">
                    <div className="flex flex-col gap-[3px]">
                      <div className="text-sm font-semibold text-ink">{x.label}</div>
                      <div className="text-[12.5px] text-ink-faint">{note}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => patch({ [x.key]: !on } as Partial<Addons>)}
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
                      {canEdit ? (on ? "Added" : "Add") : on ? "Added" : "Not added"}
                    </button>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </main>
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
