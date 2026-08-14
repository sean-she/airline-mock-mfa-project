import { cn } from "@/lib/utils";

/** Small caps label used above nearly every block in the design. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("text-[11px] font-semibold uppercase tracking-eyebrow text-ink-faint", className)}>
      {children}
    </div>
  );
}
