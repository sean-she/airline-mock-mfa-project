import { cn } from "@/lib/utils";

/**
 * The bordered card that every content block on the signed-in screens sits in.
 *
 * Padding is deliberately not baked in — the design uses a different inset per
 * instance (`p-8`, `px-8 pb-2 pt-7`, `p-6`, `px-[22px] py-5`) — so callers pass
 * it through `className`. This is a local primitive rather than shadcn's `Card`
 * precisely because `Card` brings its own padding and header-grid opinions.
 */
export function Panel({
  tone = "card",
  radius = "lg",
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & {
  /** `sand` is the tinted treatment used for read-only / completed states. */
  tone?: "card" | "sand";
  /** The design uses 16px on wide blocks and 14px on the seat-map rail. */
  radius?: "lg" | "md";
}) {
  return (
    <section
      className={cn(
        radius === "lg" ? "rounded-2xl" : "rounded-[14px]",
        tone === "sand" ? "border border-rule-sand bg-paper-sand" : "border border-rule bg-paper-card",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}
