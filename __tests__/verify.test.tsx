/**
 * The verify screen. The rules it enforces are unit-tested in `mfa.test.ts`;
 * this covers what only the screen does — showing the mock passcode, naming the
 * delivery method, and wiring the six boxes to the check.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VerifyPage, { maskedEmail } from "@/app/(auth)/verify/page";
import { MFA_TTL_MS } from "@/lib/api";
import type { Session } from "@/lib/types";
import { adminSession, AMARA, passengerSession, PRIYA } from "./helpers";

const push = vi.fn();
const completeMfa = vi.fn();
const signOut = vi.fn();
const auth: { session: Session | null } = { session: null };

/** Swaps in the newly issued code the way SessionProvider does. */
const refreshOtp = vi.fn((otp: string, otpExpiresAt: number) => {
  auth.session = { ...auth.session!, otp, otpExpiresAt };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@/components/session-provider", () => ({
  useSession: () => ({
    session: auth.session,
    ready: true,
    beginMfa: vi.fn(),
    refreshOtp,
    completeMfa,
    signOut,
  }),
}));

/** A session sitting on the verify screen with a live passcode. */
function pending(email: string, otp = "123456", ttl = MFA_TTL_MS) {
  const base = email === "ops.kim@meridianair.com" ? adminSession() : passengerSession(email);
  return { ...base, verified: false, otp, otpExpiresAt: Date.now() + ttl };
}

const boxes = () => screen.getByLabelText("One-time passcode");
const verifyButton = () => screen.getByRole("button", { name: "Verify and continue" });

beforeEach(() => {
  vi.restoreAllMocks();
  push.mockClear();
  completeMfa.mockClear();
  refreshOtp.mockClear();
  signOut.mockClear();
  auth.session = pending(AMARA);
});

describe("the demo passcode panel", () => {
  it("shows the issued code, because nothing actually sends it", () => {
    render(<VerifyPage />);

    expect(screen.getByText("Demo · your code")).toBeInTheDocument();
    expect(screen.getByText("123456")).toBeInTheDocument();
  });

  it("counts down to expiry", () => {
    render(<VerifyPage />);

    expect(screen.getByText("Expires in 5:00")).toBeInTheDocument();
  });

  it("says so once the code is dead", () => {
    auth.session = { ...pending(AMARA), otpExpiresAt: Date.now() - 1 };

    render(<VerifyPage />);

    expect(screen.getByText("Code expired")).toBeInTheDocument();
  });
});

describe("delivery method", () => {
  it("names the text message and masks all but the last two digits", () => {
    render(<VerifyPage />);

    expect(screen.getByText("Text message · one-time passcode")).toBeInTheDocument();
    // Amara's booking carries +1 (415) 555-0138.
    expect(screen.getByText(/●●38$/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resend code" })).toBeInTheDocument();
  });

  it("names the email and masks the address", () => {
    auth.session = pending(PRIYA);

    render(<VerifyPage />);

    expect(screen.getByText(/Check your email for the code/)).toBeInTheDocument();
    // "Email code" names both the delivery method and the field below it.
    expect(screen.getAllByText("Email code")).toHaveLength(2);
    expect(screen.getByText(/p●●●●●@studioaxis\.io/)).toBeInTheDocument();
  });

  it("asks an agent for the authenticator code, and offers a refresh instead of a resend", () => {
    auth.session = pending("ops.kim@meridianair.com");

    render(<VerifyPage />);

    expect(screen.getByText("Authenticator app")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh code" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resend code" })).not.toBeInTheDocument();
  });

  it("masks an address down to its first character", () => {
    expect(maskedEmail("praghu@studioaxis.io")).toBe("p●●●●●@studioaxis.io");
    expect(maskedEmail("a.okonkwo@gmail.com")).toBe("a●●●●●●@gmail.com");
    expect(maskedEmail("")).toBe("your email");
  });
});

describe("entering the code", () => {
  it("lets the right code through and sends the passenger to their trips", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "123456");
    await user.click(verifyButton());

    expect(completeMfa).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/bookings");
  });

  it("sends an agent to the lookup desk instead", async () => {
    auth.session = pending("ops.kim@meridianair.com");
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "123456");
    await user.click(verifyButton());

    expect(push).toHaveBeenCalledWith("/lookup");
  });

  it("asks for all six digits before checking anything", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "123");
    await user.click(verifyButton());

    expect(screen.getByText("Enter all six digits of your verification code.")).toBeInTheDocument();
    expect(completeMfa).not.toHaveBeenCalled();
  });

  it("clears the boxes after a wrong code", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "999999");
    await user.click(verifyButton());

    expect(screen.getByText("That code isn't correct. Check it and try again.")).toBeInTheDocument();
    expect(boxes()).toHaveValue("");
    expect(completeMfa).not.toHaveBeenCalled();
  });

  /** A correct code typed too late is expired, not wrong — and stays on screen. */
  it("keeps a correct but expired code in the boxes", async () => {
    auth.session = { ...pending(AMARA), otpExpiresAt: Date.now() - 1 };
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "123456");
    await user.click(verifyButton());

    expect(screen.getByText("That code has expired. Request a new one.")).toBeInTheDocument();
    expect(boxes()).toHaveValue("123456");
    expect(completeMfa).not.toHaveBeenCalled();
  });

  it("verifies on Enter as well as on the button", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "123456{Enter}");

    expect(completeMfa).toHaveBeenCalledOnce();
  });
});

describe("resending", () => {
  it("issues a new code, shows it, and forgets the old one", async () => {
    // Pinned so "the new code" is a known value rather than whatever came up.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const user = userEvent.setup();
    const { rerender } = render(<VerifyPage />);

    await user.click(screen.getByRole("button", { name: "Resend code" }));

    expect(refreshOtp).toHaveBeenCalledOnce();
    const [otp, expiresAt] = refreshOtp.mock.calls[0];
    expect(otp).toBe("550000");
    expect(expiresAt).toBeGreaterThan(Date.now());

    rerender(<VerifyPage />);
    expect(screen.getByText("550000")).toBeInTheDocument();
    expect(screen.queryByText("123456")).not.toBeInTheDocument();

    // The code that was on screen a moment ago no longer verifies.
    await user.type(boxes(), "123456");
    await user.click(verifyButton());

    expect(screen.getByText("That code isn't correct. Check it and try again.")).toBeInTheDocument();
    expect(completeMfa).not.toHaveBeenCalled();
  });

  it("clears a standing error", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.type(boxes(), "999999");
    await user.click(verifyButton());
    expect(screen.getByText("That code isn't correct. Check it and try again.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resend code" }));

    expect(screen.queryByText("That code isn't correct. Check it and try again.")).not.toBeInTheDocument();
  });

  it("offers a way out to a different account", async () => {
    const user = userEvent.setup();
    render(<VerifyPage />);

    await user.click(screen.getByRole("button", { name: "Use a different account" }));

    expect(signOut).toHaveBeenCalledOnce();
  });
});
