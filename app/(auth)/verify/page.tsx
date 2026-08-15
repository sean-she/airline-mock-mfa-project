"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { FieldError } from "@/components/ui/field";
import { OtpInput } from "@/components/auth/otp-input";
import { useSession } from "@/components/session-provider";
import { ROLE_HOME } from "@/lib/access";
import { sendMfaCode } from "@/lib/api";
import { BOOKINGS } from "@/lib/data";
import { checkOtp, countdown, type OtpFailure } from "@/lib/mfa";
import type { MfaMethod } from "@/lib/types";

function maskedPhone(bookingCode: string | null) {
  const raw = bookingCode ? BOOKINGS[bookingCode].phone : "+1 (415) 555-0138";
  return `+1 ●●● ●●● ●●${raw.replace(/\D/g, "").slice(-2)}`;
}

export function maskedEmail(email: string) {
  return email ? email.replace(/^(.)(.*)(?=@)/, (_m, a, rest) => a + "●".repeat(Math.min(rest.length, 6))) : "your email";
}

export function methodCopy(method: MfaMethod, email: string, bookingCode: string | null) {
  if (method === "sms") {
    return {
      label: "Text message · one-time passcode",
      glyph: "SMS",
      dest: `Check your text messages — code sent to ${maskedPhone(bookingCode)}`,
      blurb:
        "Check your text messages. We sent a 6-digit one-time passcode to the mobile number on this account.",
      codeLabel: "One-time passcode",
    };
  }
  if (method === "email") {
    return {
      label: "Email code",
      glyph: "@",
      dest: `Check your email — code sent to ${maskedEmail(email)}`,
      blurb: "Check your email for the code. We sent a 6-digit sign-in code to the address on this account.",
      codeLabel: "Email code",
    };
  }
  return {
    label: "Authenticator app",
    glyph: "2FA",
    dest: "Meridian Ops · enter the code showing now",
    blurb: "Open your authenticator app and enter the current 6-digit code for Meridian Ops.",
    codeLabel: "Authenticator code",
  };
}

/** One sentence per way the check in `lib/mfa.ts` can fail. */
const OTP_ERROR: Record<OtpFailure, string> = {
  incomplete: "Enter all six digits of your verification code.",
  expired: "That code has expired. Request a new one.",
  mismatch: "That code isn't correct. Check it and try again.",
};

export default function VerifyPage() {
  const router = useRouter();
  const { session, ready, completeMfa, refreshOtp, signOut } = useSession();
  /** What the guest has typed so far, checked against the issued `session.otp`. */
  const [entered, setEntered] = useState("");
  const [error, setError] = useState("");
  // Ticks once a second purely to re-render the expiry countdown.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, session, router]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!session) return null;

  const copy = methodCopy(session.mfa, session.email, session.codes[0] ?? null);
  const remaining = session.otpExpiresAt - now;
  const expired = remaining <= 0;

  function verify() {
    const result = checkOtp(entered, session!, Date.now());
    if (!result.ok) {
      setError(OTP_ERROR[result.reason]);
      // Only a wrong code clears the boxes. An expired one was typed correctly,
      // so it stays on screen next to the resend button.
      if (result.reason === "mismatch") setEntered("");
      return;
    }
    completeMfa();
    router.push(ROLE_HOME[session!.role]);
  }

  async function resend() {
    const { otp, expiresAt } = await sendMfaCode();
    refreshOtp(otp, expiresAt);
    setEntered("");
    setError("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-8 py-14">
      <div className="flex w-full max-w-[470px] flex-col gap-[26px]">
        <div className="flex flex-col items-center gap-3 text-center">
          <Wordmark />
          <h1 className="font-serif text-[38px] leading-[1.12]">Verify it&rsquo;s you</h1>
          <p className="max-w-[360px] text-sm leading-[1.6] text-ink-muted">{copy.blurb}</p>
        </div>

        <Panel className="flex flex-col gap-[26px] p-8">
          <div className="flex items-center gap-3.5 rounded-[10px] border border-rule-sand bg-paper-sand px-4 py-3.5">
            <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg bg-navy text-[13px] font-bold text-gold">
              {copy.glyph}
            </div>
            <div className="flex flex-col gap-[3px]">
              <div className="text-[13px] font-semibold text-navy">{copy.label}</div>
              <div className="text-[11.5px] text-ink-faint">{copy.dest}</div>
            </div>
          </div>

          {/* Mock delivery — a real passcode never comes back to the browser.
              Remove along with the rest of the demo layer. */}
          <div className="flex items-center justify-between gap-3.5 rounded-[10px] border border-rule-sand bg-paper-sand px-4 py-3.5">
            <div className="flex flex-col gap-[3px]">
              <Eyebrow className="text-[10px]">Demo · your code</Eyebrow>
              <div className="font-mono text-[22px] tracking-[.22em] text-navy">{session.otp}</div>
            </div>
            <div className="whitespace-nowrap text-[10.5px] tracking-[.04em] text-ink-faint">
              {expired ? "Code expired" : `Expires in ${countdown(remaining)}`}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Eyebrow>{copy.codeLabel}</Eyebrow>
            <OtpInput
              value={entered}
              invalid={Boolean(error)}
              describedBy={error ? "otp-error" : undefined}
              onChange={(next) => {
                setEntered(next);
                setError("");
              }}
              onSubmit={verify}
            />
            <FieldError id="otp-error">{error}</FieldError>
          </div>

          <Button onClick={verify} variant="navy" size="form" className="tracking-[.03em]">
            Verify and continue
          </Button>

          <div className="flex items-center justify-between text-[12.5px]">
            <button type="button" onClick={resend} className="text-gold-ink">
              {session.mfa === "app" ? "Refresh code" : "Resend code"}
            </button>
            <button type="button" onClick={signOut} className="text-ink-faint">
              Use a different account
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
