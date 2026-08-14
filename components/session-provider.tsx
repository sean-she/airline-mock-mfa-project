"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Account, Session } from "@/lib/types";

const STORAGE_KEY = "meridian.session";

interface SessionContextValue {
  session: Session | null;
  ready: boolean;
  /** Set after password step; user still needs to pass MFA. */
  beginMfa: (account: Account, otp: string, otpExpiresAt: number) => void;
  /** Swaps in a freshly issued passcode when the user asks for a new one. */
  refreshOtp: (otp: string, otpExpiresAt: number) => void;
  completeMfa: () => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  // sessionStorage only exists on the client, so the session has to be read
  // after mount — the render that hydrates must match the server's empty one.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setSession(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const persist = useCallback((next: Session | null) => {
    setSession(next);
    try {
      if (next) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      ready,
      beginMfa: (account, otp, otpExpiresAt) =>
        persist({
          email: account.email,
          role: account.role,
          name: account.name,
          mfa: account.mfa,
          code: account.code,
          codes: account.codes ?? (account.code ? [account.code] : []),
          otp,
          otpExpiresAt,
          verified: false,
        }),
      refreshOtp: (otp, otpExpiresAt) => session && persist({ ...session, otp, otpExpiresAt }),
      completeMfa: () => session && persist({ ...session, verified: true }),
      signOut: () => {
        persist(null);
        router.push("/login");
      },
    }),
    [session, ready, persist, router]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
