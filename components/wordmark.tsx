import { cn } from "@/lib/utils";

export function Wordmark({
  size = "sm",
  className,
}: {
  size?: "sm" | "lg";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-semibold tracking-wordmark text-navy",
        size === "lg" ? "text-xl" : "text-[13px]",
        className
      )}
    >
      MERIDIAN
    </span>
  );
}
