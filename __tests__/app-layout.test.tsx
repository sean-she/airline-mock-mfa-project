/**
 * The gate every signed-in screen sits behind.
 *
 * Two things matter here and they are separate: that the redirect happens, and
 * that nothing renders while it does. A passenger who deep-links to someone
 * else's booking must not see a frame of it on the way out.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/app/(app)/layout";
import type { Session } from "@/lib/types";
import { adminSession, AMARA, passengerSession } from "./helpers";

const replace = vi.fn();
const pathname = { current: "/bookings" };
const auth: { session: Session | null; ready: boolean } = { session: null, ready: true };

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => pathname.current,
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

vi.mock("@/components/session-provider", () => ({
  useSession: () => ({
    session: auth.session,
    ready: auth.ready,
    beginMfa: vi.fn(),
    refreshOtp: vi.fn(),
    completeMfa: vi.fn(),
    signOut: vi.fn(),
  }),
}));

const SECRET = "another passenger's booking";

function renderGate() {
  return render(
    <AppLayout params={Promise.resolve({})}>
      <div>{SECRET}</div>
    </AppLayout>
  );
}

beforeEach(() => {
  replace.mockClear();
  auth.session = null;
  auth.ready = true;
  pathname.current = "/bookings";
});

describe("redirects", () => {
  it("sends a signed-out visitor to the login screen", async () => {
    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });

  it("sends a half-signed-in visitor back to the second factor", async () => {
    auth.session = passengerSession(AMARA, { verified: false });

    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/verify"));
  });

  it("sends each role home from a route meant for the other", async () => {
    auth.session = passengerSession(AMARA);
    pathname.current = "/lookup";
    renderGate();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/bookings"));

    replace.mockClear();
    auth.session = adminSession();
    pathname.current = "/bookings";
    renderGate();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/lookup"));
  });

  it("sends a passenger home from a booking that is not theirs", async () => {
    auth.session = passengerSession(AMARA);
    pathname.current = "/bookings/R4J9PL";

    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/bookings"));
  });

  it("waits for the stored session before deciding anything", () => {
    auth.ready = false;
    auth.session = null;

    renderGate();

    expect(replace).not.toHaveBeenCalled();
  });
});

describe("what renders while redirecting", () => {
  it("shows nothing to a signed-out visitor", async () => {
    renderGate();

    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
  });

  it("shows nothing to a visitor who has not passed the second factor", async () => {
    auth.session = passengerSession(AMARA, { verified: false });

    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/verify"));
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
  });

  /** The one that matters: no frame of a booking that isn't yours, ever. */
  it("shows nothing of a booking the viewer does not own", async () => {
    auth.session = passengerSession(AMARA);
    pathname.current = "/bookings/R4J9PL";

    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/bookings"));
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
    expect(document.body.textContent).toBe("");
  });

  it("shows nothing while the session is still being read", () => {
    auth.ready = false;
    auth.session = adminSession();

    renderGate();

    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
  });
});

describe("when the viewer belongs there", () => {
  it("renders the screen under the app header", async () => {
    auth.session = passengerSession(AMARA);
    pathname.current = "/bookings/KX7T2M";

    renderGate();

    expect(screen.getByText(SECRET)).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByText(/Passenger · Amara/)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("gives an agent the agent navigation", async () => {
    auth.session = adminSession();
    pathname.current = "/lookup";

    renderGate();

    expect(screen.getByText(SECRET)).toBeInTheDocument();
    expect(screen.getByText("Booking lookup")).toBeInTheDocument();
    expect(screen.queryByText("My trips")).not.toBeInTheDocument();
    expect(screen.getByText(/Agent · Kenji/)).toBeInTheDocument();
  });
});
