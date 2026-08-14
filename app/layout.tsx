import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/components/session-provider";
import { ToastProvider } from "@/components/toast";
import { cn } from "@/lib/utils";

/**
 * The only webfont in the design. Body copy uses the system Helvetica Neue
 * stack and mono uses the system UI-mono stack (see `--font-sans`/`--font-mono`
 * in globals.css).
 */
const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Meridian Passenger Services",
  description: "Seat assignments, booking details and add-ons for departing flights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("h-full", instrumentSerif.variable)}>
      <body className="min-h-full bg-paper font-sans text-ink antialiased">
        <SessionProvider>
          <ToastProvider>{children}</ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
