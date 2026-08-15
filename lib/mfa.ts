/**
 * The rules the second factor is judged by, kept apart from the screen that
 * renders them. `app/(auth)/verify/page.tsx` owns the copy; this owns the
 * decision, so the decision can be read — and tested — without typing into six
 * boxes.
 */
import type { Session } from "./types";

/** Digits in an issued passcode. */
export const OTP_LENGTH = 6;

export type OtpFailure = "incomplete" | "expired" | "mismatch";
export type OtpResult = { ok: true } | { ok: false; reason: OtpFailure };

/**
 * Whether `entered` passes as the passcode issued for `session` at time `now`.
 *
 * The order of the three checks is the substance of this function: complete,
 * then unexpired, then equal. Once a passcode has expired every entry reads as
 * expired, whatever was typed — checking equality first would tell someone who
 * mistyped a dead code to look more carefully at digits that could not have
 * worked either way, when what they need is a new code.
 *
 * Takes `now` rather than reading the clock so the boundary is testable.
 */
export function checkOtp(
  entered: string,
  session: Pick<Session, "otp" | "otpExpiresAt">,
  now: number
): OtpResult {
  if (entered.length < OTP_LENGTH) return { ok: false, reason: "incomplete" };
  if (now > session.otpExpiresAt) return { ok: false, reason: "expired" };
  if (entered !== session.otp) return { ok: false, reason: "mismatch" };
  return { ok: true };
}

/** mm:ss remaining, floored at zero. */
export function countdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}
