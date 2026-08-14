"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/wordmark";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { useRole } from "@/hooks/use-role";
import { cn, shortName } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

interface NavItem {
  label: string;
  href?: string;
  /** Links that exist in the design but have no screen behind them yet. */
  stub?: string;
}

const AGENT_NAV: NavItem[] = [
  { label: "Booking lookup", href: "/lookup" },
  { label: "Departure board", stub: "Departure board is not part of this prototype" },
  { label: "Flight manifests", stub: "Manifests are not part of this prototype" },
  { label: "Irregular ops", stub: "Irregular ops desk is not part of this prototype" },
];

const PASSENGER_NAV: NavItem[] = [
  { label: "My trips", href: "/bookings" },
  { label: "Book a flight", stub: "Booking is not part of this prototype" },
  { label: "Flight status", stub: "Flight status is not part of this prototype" },
  { label: "Meridian Club", stub: "Meridian Club is not part of this prototype" },
];

export function AppHeader() {
  const { session, signOut } = useSession();
  const { isAdmin, home } = useRole();
  const pathname = usePathname();
  const flash = useToast();

  if (!session) return null;

  const items = isAdmin ? AGENT_NAV : PASSENGER_NAV;
  const roleBadge = isAdmin
    ? `Agent · ${shortName(session.name)} · OPS-4471`
    : `Passenger · ${shortName(session.name)}`;

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/90 backdrop-blur-[8px]">
      <div className="mx-auto flex max-w-[1240px] flex-nowrap items-center justify-between gap-7 px-10 py-4">
        <div className="flex shrink-0 items-center gap-[22px]">
          <Link href={home} aria-label="Meridian home">
            <Wordmark />
          </Link>
          <Separator orientation="vertical" className="h-5 shrink-0 bg-rule-mid" />
          <nav className="flex items-center gap-[26px]">
            {items.map((item) => {
              // "My trips" stays lit while the passenger is inside one of their bookings.
              const active = Boolean(
                item.href && (pathname === item.href || (item.href === "/bookings" && pathname.startsWith("/bookings/")))
              );
              const className = cn(
                "whitespace-nowrap border-b-[1.5px] py-[5px] text-[12.5px] font-semibold transition-colors",
                active ? "border-gold text-navy" : "border-transparent text-ink-muted hover:text-navy"
              );

              // Real destinations are links so cmd/middle-click and prefetch work;
              // the stub items have nowhere to go and only raise a toast.
              return item.href ? (
                <Link key={item.label} href={item.href} className={className}>
                  {item.label}
                </Link>
              ) : (
                <button key={item.label} type="button" onClick={() => flash(item.stub!)} className={className}>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 shrink items-center gap-[18px]">
          <div className="flex min-w-0 shrink items-center gap-2 rounded-full border border-rule-sand bg-paper-card px-3 py-1.5">
            <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            <span className="min-w-0 truncate text-[11.5px] font-semibold tracking-[.06em] text-ink-soft">
              {roleBadge}
            </span>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 whitespace-nowrap text-[12.5px] text-ink-faint hover:text-navy"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
