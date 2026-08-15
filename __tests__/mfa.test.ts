/**
 * The second factor: issuing a passcode, and judging one that comes back.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { MFA_TTL_MS, sendMfaCode } from "@/lib/api";
import { checkOtp, countdown, OTP_LENGTH } from "@/lib/mfa";

/** The two fields `checkOtp` reads off a session. */
const issued = (otp: string, otpExpiresAt: number) => ({ otp, otpExpiresAt });

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("sendMfaCode", () => {
  it("issues six digits at both ends of the random range", async () => {
    const random = vi.spyOn(Math, "random");

    random.mockReturnValue(0);
    expect((await sendMfaCode()).otp).toBe("100000");

    random.mockReturnValue(0.9999999999);
    expect((await sendMfaCode()).otp).toBe("999999");
  });

  it("never issues anything but six digits", async () => {
    for (let i = 0; i < 200; i++) {
      expect((await sendMfaCode()).otp).toMatch(/^\d{6}$/);
    }
  });

  it("expires exactly one TTL from now", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-18T09:42:00Z"));

    const { expiresAt } = await sendMfaCode();

    expect(expiresAt - Date.now()).toBe(MFA_TTL_MS);
    expect(MFA_TTL_MS).toBe(5 * 60 * 1000);
  });

  it("issues an independent code each time it is called", async () => {
    const first = await sendMfaCode();
    const second = await sendMfaCode();
    expect(second.expiresAt).toBeGreaterThanOrEqual(first.expiresAt);
    // Two random draws can collide; a hundred all landing on one value cannot.
    const codes = new Set<string>();
    for (let i = 0; i < 100; i++) codes.add((await sendMfaCode()).otp);
    expect(codes.size).toBeGreaterThan(1);
  });
});

describe("checkOtp", () => {
  const now = 1_000_000;
  const live = issued("123456", now + MFA_TTL_MS);

  it("accepts the issued code", () => {
    expect(checkOtp("123456", live, now)).toEqual({ ok: true });
  });

  it("rejects a short code as incomplete", () => {
    expect(checkOtp("", live, now)).toEqual({ ok: false, reason: "incomplete" });
    expect(checkOtp("12345", live, now)).toEqual({ ok: false, reason: "incomplete" });
    expect(OTP_LENGTH).toBe(6);
  });

  it("rejects the wrong code as a mismatch", () => {
    expect(checkOtp("999999", live, now)).toEqual({ ok: false, reason: "mismatch" });
  });

  it("calls a correct-but-late code expired, not wrong", () => {
    const stale = issued("123456", now - 1);
    expect(checkOtp("123456", stale, now)).toEqual({ ok: false, reason: "expired" });
  });

  /**
   * The ordering rule, and the reason `checkOtp` exists as its own function.
   * A dead passcode is dead for every entry, right or wrong: checking equality
   * first would answer a mistyped expired code with "that isn't correct" and
   * send the guest back to compare digits that could not have worked anyway.
   * Swap the two checks and this is the test that fails.
   */
  it("treats an expired passcode as expired whatever was typed", () => {
    const stale = issued("123456", now - 1);
    expect(checkOtp("999999", stale, now)).toEqual({ ok: false, reason: "expired" });
  });

  it("checks completeness before expiry", () => {
    const stale = issued("123456", now - 1);
    expect(checkOtp("12", stale, now)).toEqual({ ok: false, reason: "incomplete" });
  });

  it("holds the expiry boundary at the last valid millisecond", () => {
    const at = issued("123456", now);
    expect(checkOtp("123456", at, now - 1)).toEqual({ ok: true });
    expect(checkOtp("123456", at, now)).toEqual({ ok: true });
    expect(checkOtp("123456", at, now + 1)).toEqual({ ok: false, reason: "expired" });
  });

  it("stops accepting the previous code once a new one is issued", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const first = await sendMfaCode();

    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const second = await sendMfaCode();

    const session = issued(second.otp, second.expiresAt);
    expect(first.otp).not.toBe(second.otp);
    expect(checkOtp(first.otp, session, Date.now())).toEqual({ ok: false, reason: "mismatch" });
    expect(checkOtp(second.otp, session, Date.now())).toEqual({ ok: true });
  });
});

describe("countdown", () => {
  it("renders mm:ss", () => {
    expect(countdown(5 * 60 * 1000)).toBe("5:00");
    expect(countdown(60 * 1000)).toBe("1:00");
    expect(countdown(9 * 1000)).toBe("0:09");
    expect(countdown(1)).toBe("0:01");
  });

  it("rounds up, so the clock only reads 0:00 when the code is actually dead", () => {
    expect(countdown(59_999)).toBe("1:00");
  });

  it("floors at zero rather than counting backwards", () => {
    expect(countdown(0)).toBe("0:00");
    expect(countdown(-1)).toBe("0:00");
    expect(countdown(-60_000)).toBe("0:00");
  });
});
