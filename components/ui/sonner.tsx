"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

/**
 * The app has no dark mode (nothing ever sets a `.dark` class), so the stock
 * `next-themes` lookup is dropped and the theme is pinned to light — that keeps
 * `next-themes` out of the dependency tree entirely.
 *
 * Visuals are the Meridian navy pill from the original hand-rolled toast.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="bottom-center"
      offset={36}
      // The design shows a single pill; queueing still applies, but stacked
      // pills of differing widths read as clutter.
      visibleToasts={1}
      // Sonner centres its container by translating half of `--width`, so the
      // container keeps a real width and the pill hugs its content inside it.
      style={{ "--width": "min(92vw, 640px)" } as React.CSSProperties}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            // Sonner positions toasts absolutely, so `inset-x-0` is what lets
            // the auto margins centre a width-fitted pill.
            "inset-x-0 mx-auto flex w-fit items-center justify-center whitespace-nowrap rounded-full border-0 bg-navy px-[26px] py-[13px] text-[13px] tracking-[.02em] text-paper-cream shadow-[0_10px_30px_rgba(11,37,69,.22)]",
          title: "font-normal",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
