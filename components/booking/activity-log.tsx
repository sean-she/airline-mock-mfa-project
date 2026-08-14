import { Eyebrow } from "@/components/eyebrow";
import { Panel } from "@/components/panel";
import { initialsOf } from "@/lib/utils";
import type { LogEntry } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

function avatarTone(role: string) {
  if (role.startsWith("System")) return "bg-paper-sand border-rule-sand text-ink-faint";
  if (role.startsWith("Agent")) return "bg-navy border-navy text-paper-cream";
  return "bg-gold-tint border-gold-border text-gold-ink";
}

export function ActivityLog({ entries }: { entries: LogEntry[] }) {
  return (
    <Panel className="flex flex-col gap-1.5 px-8 pb-2 pt-7">
      <div className="flex items-end justify-between gap-6 pb-3.5">
        <div className="flex flex-col gap-[7px]">
          <Eyebrow>Audit trail</Eyebrow>
          <h2 className="font-serif text-[27px] leading-[1.15]">Booking activity</h2>
        </div>
        <div className="flex items-center gap-3.5 pb-1 text-[11.5px] text-ink-fainter">
          <span>{entries.length} entries</span>
          <Separator orientation="vertical" className="h-3 bg-rule-sand" />
          <span>Newest first</span>
        </div>
      </div>

      <div className="flex flex-col">
        {entries.map((e, i) => (
          <div
            key={`${e.t}-${i}`}
            className="grid grid-cols-[104px_30px_1fr_auto] items-start gap-[18px] border-t border-rule-soft py-[17px]"
          >
            <div className="whitespace-nowrap pt-[3px] font-mono text-[11.5px] tracking-[.05em] text-ink-fainter">
              {e.t}
            </div>
            <div
              className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${avatarTone(
                e.role
              )}`}
            >
              {initialsOf(e.actor)}
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[13.5px] leading-[1.45] text-ink">
                <span className="font-semibold">{e.actor}</span> {e.action}
              </p>
              <p className="text-[12.5px] leading-[1.5] text-ink-muted">{e.detail}</p>
              <p className="text-[11.5px] text-ink-fainter">{e.role}</p>
            </div>
            <div className="mt-0.5 whitespace-nowrap rounded-full border border-rule bg-paper-shell px-3 py-[5px] text-[11px] font-semibold uppercase tracking-[.06em] text-ink-soft">
              {e.source}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
