"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * Meridian's six-box one-time-passcode field.
 *
 * The stock `InputOTPSlot` draws one connected strip (`border-y border-r`,
 * `first:rounded-l-md`); the design wants six discrete boxes, so the radius is
 * reset under the same `first:`/`last:` modifiers the primitive uses — a plain
 * `rounded-*` sits in a different modifier scope and would not override them.
 */
const SLOT =
  "h-[60px] flex-1 rounded-[10px] first:rounded-[10px] last:rounded-[10px] border bg-paper-card font-mono text-[22px] text-navy shadow-none data-[active=true]:z-10 data-[active=true]:ring-3 data-[active=true]:ring-ring/30";

export function OtpInput({
  value,
  onChange,
  onSubmit,
  invalid,
  describedBy,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  invalid?: boolean;
  /** id of the `FieldError` describing this input, when one is showing. */
  describedBy?: string;
}) {
  return (
    <InputOTP
      maxLength={LENGTH}
      value={value}
      onChange={onChange}
      pattern={REGEXP_ONLY_DIGITS}
      // Lets iOS/Android offer the incoming SMS code, and lets a pasted code
      // fill all six boxes — neither worked in the hand-rolled version.
      autoComplete="one-time-code"
      inputMode="numeric"
      aria-label="One-time passcode"
      aria-invalid={invalid}
      aria-describedby={describedBy}
      onKeyDown={(e) => {
        if (e.key === "Enter") onSubmit();
      }}
      containerClassName="w-full"
    >
      <InputOTPGroup className="w-full gap-2.5">
        {Array.from({ length: LENGTH }, (_, i) => (
          <InputOTPSlot
            key={i}
            index={i}
            className={cn(
              SLOT,
              invalid ? "border-danger-border" : value[i] ? "border-navy" : "border-rule-field"
            )}
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
