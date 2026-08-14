import { cn } from "@/lib/utils";

/**
 * The amber dot + copy advisory — used for the closed modify-window notice and
 * the cabin-class warning in the seat-change dialog.
 *
 * Local rather than shadcn's `Alert`, whose icon/title/description structure
 * does not match this design's single-paragraph treatment.
 */
export function WarnBanner({
  children,
  size = "default",
  className,
}: {
  children: React.ReactNode;
  /** `sm` is the tighter treatment used inside dialogs. */
  size?: "default" | "sm";
  className?: string;
}) {
  const sm = size === "sm";
  return (
    <div
      role="status"
      className={cn(
        "flex items-start rounded-xl border border-warn-border bg-warn-bg",
        sm ? "gap-[13px] px-[18px] py-4" : "gap-3.5 px-[22px] py-[18px]",
        className
      )}
    >
      <span
        className={cn("h-[7px] w-[7px] shrink-0 rounded-full bg-warn", sm ? "mt-1.5" : "mt-[7px]")}
      />
      <p className={cn("text-warn-ink", sm ? "text-[13px] leading-[1.6]" : "text-[13.5px] leading-[1.65]")}>
        {children}
      </p>
    </div>
  );
}
