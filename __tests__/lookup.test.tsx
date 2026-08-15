/**
 * The agent workspace: open any booking by confirmation code.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LookupPage from "@/app/(app)/lookup/page";
import { adminSession } from "./helpers";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@/components/session-provider", () => ({
  useSession: () => ({
    session: adminSession(),
    ready: true,
    beginMfa: vi.fn(),
    refreshOtp: vi.fn(),
    completeMfa: vi.fn(),
    signOut: vi.fn(),
  }),
}));

const field = () => screen.getByLabelText("Confirmation code");
const findButton = () => screen.getByRole("button", { name: "Find booking" });

beforeEach(() => {
  push.mockClear();
});

describe("the code field", () => {
  it("upper-cases and strips anything that is not a code character", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "kx7t-2m");

    expect(field()).toHaveValue("KX7T2M");
  });

  it("stops at six characters", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "KX7T2MEXTRA");

    expect(field()).toHaveValue("KX7T2M");
  });
});

describe("looking a booking up", () => {
  it("opens the booking when the code resolves", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "KX7T2M");
    await user.click(findButton());

    expect(push).toHaveBeenCalledWith("/bookings/KX7T2M");
  });

  it("opens it from a lower-cased code too", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "kx7t2m");
    await user.click(findButton());

    expect(push).toHaveBeenCalledWith("/bookings/KX7T2M");
  });

  it("submits on Enter", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "KX7T2M{Enter}");

    expect(push).toHaveBeenCalledWith("/bookings/KX7T2M");
  });

  it("says how long a code is when the entry is too short", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "KX7T");
    await user.click(findButton());

    expect(await screen.findByText("Confirmation codes are six characters.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("names the code it could not find", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "ZZ9ZZ9");
    await user.click(findButton());

    expect(await screen.findByText("No booking found for ZZ9ZZ9. Check the code and try again.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("clears the error as soon as the agent types again", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    await user.type(field(), "ZZ9ZZ9");
    await user.click(findButton());
    await screen.findByText(/No booking found/);

    await user.type(field(), "{Backspace}");

    expect(screen.queryByText(/No booking found/)).not.toBeInTheDocument();
  });
});

describe("recently opened bookings", () => {
  it("lists every booking with its flight and status", async () => {
    render(<LookupPage />);

    expect(await screen.findByText("Daniel Whitfield")).toBeInTheDocument();
    expect(screen.getAllByText("Amara Okonkwo")).toHaveLength(2);
    expect(screen.getByText("Priya Raghunathan")).toBeInTheDocument();
    expect(screen.getByText(/ME 1187 · SJC — ORD/)).toBeInTheDocument();
  });

  it("opens one straight from the list", async () => {
    const user = userEvent.setup();
    render(<LookupPage />);

    // The row itself is not a target — the code chip at its end is the button.
    const open = await screen.findByRole("button", { name: "Open booking R4J9PL" });
    await user.click(open);

    expect(push).toHaveBeenCalledWith("/bookings/R4J9PL");
  });
});
