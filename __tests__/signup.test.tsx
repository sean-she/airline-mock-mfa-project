/**
 * The join form. It validates properly and then, deliberately, creates nothing:
 * `ACCOUNTS` is a fixed set, so a valid submission hands the guest to /login.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SignupPage, { validate } from "@/app/(auth)/signup/page";

const push = vi.fn();
const flash = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/components/toast", () => ({
  useToast: () => flash,
}));

const VALID = {
  first: "Jane",
  last: "Doe",
  email: "jane@example.com",
  password: "correct-horse",
  confirm: "correct-horse",
  mobile: "+1 (415) 555-0138",
};

beforeEach(() => {
  push.mockClear();
  flash.mockClear();
});

describe("validate", () => {
  it("passes a filled-in form", () => {
    expect(validate(VALID)).toEqual({});
  });

  it("names every empty field", () => {
    const errors = validate({ first: "", last: "", email: "", password: "", confirm: "", mobile: "" });

    expect(errors).toEqual({
      first: "First name is required.",
      last: "Last name is required.",
      email: "Email address is required.",
      password: "Password is required.",
      confirm: "Confirm your password.",
      mobile: "Mobile number is required.",
    });
  });

  it("treats whitespace as empty for the name fields", () => {
    const errors = validate({ ...VALID, first: "   ", last: "\t" });
    expect(errors.first).toBe("First name is required.");
    expect(errors.last).toBe("Last name is required.");
  });

  it.each([
    ["no at sign", "jane.example.com"],
    ["no domain", "jane@"],
    ["no tld", "jane@example"],
    ["one-letter tld", "jane@example.c"],
    ["a space in it", "jane doe@example.com"],
    ["two at signs", "jane@@example.com"],
  ])("rejects an email with %s", (_why, email) => {
    expect(validate({ ...VALID, email }).email).toBe("Enter a valid email address.");
  });

  it.each(["jane@example.com", "JANE@EXAMPLE.CO.UK", "jane.doe+tag@sub.example.io", "  jane@example.com  "])(
    "accepts %s",
    (email) => {
      expect(validate({ ...VALID, email }).email).toBeUndefined();
    }
  );

  it("wants eight characters of password", () => {
    expect(validate({ ...VALID, password: "1234567", confirm: "1234567" }).password).toBe(
      "Password must be at least 8 characters."
    );
    expect(validate({ ...VALID, password: "12345678", confirm: "12345678" }).password).toBeUndefined();
  });

  it("wants the confirmation to match, exactly", () => {
    expect(validate({ ...VALID, confirm: "correct-horse " }).confirm).toBe("Passwords do not match.");
    expect(validate({ ...VALID, confirm: "Correct-Horse" }).confirm).toBe("Passwords do not match.");
  });

  it("counts digits in the mobile number without policing the format", () => {
    expect(validate({ ...VALID, mobile: "415 555 013" }).mobile).toBe("Enter a valid mobile number.");
    expect(validate({ ...VALID, mobile: "+44 20 7946 0958" }).mobile).toBeUndefined();
    expect(validate({ ...VALID, mobile: "4155550138" }).mobile).toBeUndefined();
  });
});

describe("the form", () => {
  async function fill(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("First name"), VALID.first);
    await user.type(screen.getByLabelText("Last name"), VALID.last);
    await user.type(screen.getByLabelText("Email address"), VALID.email);
    await user.type(screen.getByLabelText("Password"), VALID.password);
    await user.type(screen.getByLabelText("Confirm password"), VALID.confirm);
    await user.type(screen.getByLabelText(/Mobile number/), VALID.mobile);
  }

  it("says nothing until the first submit", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    // "jane@example" is the interesting shape: it clears the browser's own
    // type="email" check and fails the form's stricter one. Something plainly
    // malformed never gets this far — native validation blocks the submit and
    // shows its own bubble instead.
    await user.type(screen.getByLabelText("Email address"), "jane@example");

    expect(screen.queryByText("Enter a valid email address.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("First name is required.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("describes the invalid field to a screen reader", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    await user.click(screen.getByRole("button", { name: "Create account" }));

    const email = screen.getByLabelText("Email address");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("aria-describedby", "email-error");
    expect(document.getElementById("email-error")).toHaveTextContent("Email address is required.");
  });

  it("hands a valid submission to sign in, since registration is not wired up", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    await fill(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(flash).toHaveBeenCalledWith(expect.stringContaining("isn't wired up"));
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("reveals both passwords together, because they are only read against each other", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    const password = screen.getByLabelText("Password");
    const confirm = screen.getByLabelText("Confirm password");
    expect(password).toHaveAttribute("type", "password");
    expect(confirm).toHaveAttribute("type", "password");

    await user.click(screen.getByLabelText("Show password"));

    expect(password).toHaveAttribute("type", "text");
    expect(confirm).toHaveAttribute("type", "text");
  });

  it("offers a way back to sign in", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    await user.click(screen.getByRole("button", { name: "Back to sign in" }));

    expect(push).toHaveBeenCalledWith("/login");
  });
});
