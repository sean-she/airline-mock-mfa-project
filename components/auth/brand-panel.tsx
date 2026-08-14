import { Wordmark } from "@/components/wordmark";

/** The navy half of the sign-in split screen. Decorative — no auth state here. */
export function BrandPanel() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-navy px-[60px] py-14 text-paper-cream">
      <div className="flex flex-col gap-2.5">
        <Wordmark size="lg" className="text-paper-cream" />
        <div className="flex items-center gap-3">
          <div className="h-px w-[52px] bg-gold" />
          <div className="text-[10px] tracking-[.30em] text-gold">AIRWAYS</div>
        </div>
      </div>

      <div className="flex max-w-[420px] flex-col gap-[22px]">
        <h1 className="text-pretty font-serif text-[52px] font-normal leading-[1.06]">
          Passenger Services Portal
        </h1>
        <p className="text-[15px] leading-[1.7] text-onnavy-muted">
          Seat assignments, booking details and add-ons for departing flights. Staff and guests sign in with the
          same credentials.
        </p>
      </div>

      {/* Replace with real cabin photography (next/image). */}
      <div className="flex flex-col gap-2.5">
        <div className="h-[180px] rounded-xl border border-paper-cream/15 bg-[repeating-linear-gradient(135deg,rgba(244,241,234,.10)_0_8px,transparent_8px_16px)]" />
        <div className="font-mono text-[10px] tracking-[.08em] text-onnavy-faint">
          [ cabin photography — drop image here ]
        </div>
      </div>
    </div>
  );
}
