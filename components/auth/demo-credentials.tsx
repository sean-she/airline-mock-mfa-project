"use client";

import { Eyebrow } from "@/components/eyebrow";
import { ACCOUNTS, PASSWORDS } from "@/lib/data";
import type { MfaMethod } from "@/lib/types";

/** Typed so adding a second factor forces a label for it. */
const METHOD_LABELS: Record<MfaMethod, string> = {
  sms: "text OTP",
  email: "email code",
  app: "authenticator",
};

/**
 * The tap-to-fill directory under the sign-in form. Remove this along with
 * `ACCOUNTS` / `PASSWORDS` once a real identity provider is wired in — it is
 * the only thing in the app that renders a password.
 */
export function DemoCredentials({ onPick }: { onPick: (email: string, password: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-rule-sand bg-paper-sand px-4 py-3.5">
      <Eyebrow className="text-[10px]">Demo credentials</Eyebrow>
      <div className="flex flex-col gap-[7px]">
        {Object.values(ACCOUNTS).map((account) => (
          <button
            key={account.email}
            type="button"
            onClick={() => onPick(account.email, PASSWORDS[account.email])}
            className="flex flex-col gap-px text-left hover:opacity-70"
          >
            <div className="flex items-center justify-between gap-3.5">
              <span className="font-mono text-[11px] text-ink-soft">{account.email}</span>
              <span className="whitespace-nowrap text-[10.5px] tracking-[.04em] text-ink-faint">
                {account.role} · {METHOD_LABELS[account.mfa]}
              </span>
            </div>
            <span className="font-mono text-[10.5px] text-ink-fainter">{PASSWORDS[account.email]}</span>
          </button>
        ))}
        <p className="pt-0.5 font-mono text-[10.5px] text-ink-fainter">tap a row to fill</p>
      </div>
    </div>
  );
}
