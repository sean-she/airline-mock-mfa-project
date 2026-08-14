"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { useSession } from "@/components/session-provider";
import { ROLE_HOME, canAccess } from "@/lib/access";

/**
 * Auth and role gate for every signed-in screen. Route access rules live in
 * `lib/access.ts`; pages below this layout can assume the viewer is verified
 * and allowed to be there. Client-side because the demo session lives in
 * sessionStorage — move to `proxy.ts` + a cookie session when a real auth
 * provider is wired in.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  const { session, ready } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = Boolean(session?.verified) && canAccess(pathname, session);

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login");
    else if (!session.verified) router.replace("/verify");
    else if (!canAccess(pathname, session)) router.replace(ROLE_HOME[session.role]);
  }, [ready, session, pathname, router]);

  // Render nothing while redirecting so a passenger never sees a frame of
  // the agent workspace (or vice versa). A booking that isn't yours redirects
  // exactly like one that doesn't exist, so the app never confirms a code.
  if (!ready || !allowed) return null;

  return (
    <>
      <AppHeader />
      {children}
    </>
  );
}
