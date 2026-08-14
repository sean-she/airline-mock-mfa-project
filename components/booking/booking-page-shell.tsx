import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { WarnBanner } from "@/components/warn-banner";
import type { BookingView } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The seat map runs wider than the details screen; nothing else varies. */
const WIDTHS = {
  page: "max-w-[1140px]",
  wide: "max-w-[1240px]",
};

type Width = keyof typeof WIDTHS;

/**
 * The empty frame the booking sub-screens render while `useBooking` loads.
 * Shares `WIDTHS` with the shell below so the two cannot drift apart, and is
 * the one place to put a real skeleton when one is wanted.
 */
export function BookingPageFrame({ width = "page" }: { width?: Width }) {
  return <main className={cn("mx-auto px-10 py-9", WIDTHS[width])} />;
}

/**
 * The chrome shared by the seat map and details screens: page width, the back
 * link, the closed-window advisory and the title block. Both screens carried
 * their own copy of all four, which is why the seat map ended up 100px wider
 * and the loading states disagreed.
 */
export function BookingPageShell({
  booking,
  isAdmin,
  canEdit,
  width = "page",
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: {
  booking: BookingView;
  isAdmin: boolean;
  canEdit: boolean;
  width?: Width;
  eyebrow: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  /** Right-hand end of the title row — the details screen's save controls. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className={cn("mx-auto px-10 pb-24 pt-9", WIDTHS[width])}>
      <Link
        href={`/bookings/${booking.code}`}
        className="mb-[26px] inline-block text-[13px] text-gold-ink hover:text-navy hover:underline"
      >
        ← {isAdmin ? `Back to booking ${booking.code}` : "Back to my trip"}
      </Link>

      {!canEdit ? (
        <WarnBanner className="mb-[30px]">
          Window to modify booking details has closed. Please call our customer support line for assistance.
        </WarnBanner>
      ) : null}

      <header className="mb-[34px] flex flex-wrap items-end justify-between gap-8">
        <div className="flex flex-col gap-2.5">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="font-serif text-[42px] leading-[1.08]">{title}</h1>
          {subtitle ? <p className="text-sm text-ink-muted">{subtitle}</p> : null}
        </div>
        {actions}
      </header>

      {children}
    </main>
  );
}
