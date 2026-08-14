"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eyebrow } from "@/components/eyebrow";
import { BookingRow } from "@/components/booking-row";
import { FieldError } from "@/components/ui/field";
import { useSession } from "@/components/session-provider";
import { getBooking, listBookings } from "@/lib/api";
import type { BookingSummary } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

export default function LookupPage() {
  const router = useRouter();
  const { session } = useSession();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<BookingSummary[]>([]);

  useEffect(() => {
    void listBookings().then(setRecent);
  }, []);

  async function submit() {
    const value = code.trim().toUpperCase();
    const booking = await getBooking(value, session);
    if (!booking) {
      setError(
        value.length < 6
          ? "Confirmation codes are six characters."
          : `No booking found for ${value}. Check the code and try again.`
      );
      return;
    }
    router.push(`/bookings/${value}`);
  }

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-11 px-10 pb-20 pt-[88px]">
      <header className="flex flex-col gap-3.5">
        <Eyebrow>Agent workspace</Eyebrow>
        <h1 className="font-serif text-[46px] leading-[1.08]">Look up a booking</h1>
        <p className="max-w-[520px] text-[15px] leading-[1.7] text-ink-muted">
          Enter the six-character confirmation code from the guest&rsquo;s itinerary to open their booking on any
          Meridian departure.
        </p>
      </header>

      <div className="flex flex-col gap-3.5">
        <div className="flex items-stretch gap-3.5">
          <Input
            value={code}
            variant="code"
            maxLength={6}
            placeholder="KX7T2M"
            aria-label="Confirmation code"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "lookup-error" : undefined}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="flex-1"
          />
          <Button
            onClick={submit}
            variant="navy"
            size="form"
            className="w-auto rounded-xl px-8 tracking-[.03em]"
          >
            Find booking
          </Button>
        </div>
        <FieldError id="lookup-error" className="text-[12.5px]">
          {error}
        </FieldError>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-3.5">
          <Eyebrow>Recently opened bookings</Eyebrow>
          <Separator className="flex-1 bg-rule" />
        </div>
        <div className="flex flex-col gap-2.5">
          {recent.map((row) => (
            <BookingRow
              key={row.code}
              heading={row.name}
              status={row.status}
              delayed={row.delayed}
              subheading={row.route}
              meta={row.sub}
              code={row.code}
              onOpen={() => router.push(`/bookings/${row.code}`)}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
