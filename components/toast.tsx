"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

/**
 * Thin seam over sonner so screens keep calling `flash("…")`.
 *
 * Sonner needs no context — `toast()` is importable anywhere — but keeping the
 * provider and the `useToast()` hook means none of the call sites (or the root
 * layout) had to change when the hand-rolled toast was replaced.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}

export function useToast() {
  return useCallback((message: string) => {
    toast(message);
  }, []);
}
