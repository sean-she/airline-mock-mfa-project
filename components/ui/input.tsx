import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const inputVariants = cva(
  "w-full min-w-0 border bg-transparent transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
  {
    variants: {
      variant: {
        default: "h-9 rounded-md border-input px-2.5 py-1 text-base shadow-xs md:text-sm",

        // Meridian variants. `--input` is `--color-rule-field` and `--ring` is gold,
        // so the token defaults already carry the brand; these set shape and scale.
        /** Standard form field — login email/password. */
        field:
          "h-auto rounded-[10px] bg-paper-card px-4 py-3.5 text-sm text-navy focus-visible:ring-ring/30 focus-visible:ring-offset-0 aria-invalid:border-danger-border aria-invalid:ring-0",
        /** The oversized confirmation-code field on the agent lookup screen. */
        code: "h-auto rounded-xl bg-paper-card px-6 py-5 font-mono text-2xl uppercase tracking-[.28em] text-navy focus-visible:ring-ring/30 focus-visible:ring-offset-0 aria-invalid:border-danger-border aria-invalid:ring-0",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Input({
  className,
  type,
  variant,
  ...props
}: React.ComponentProps<"input"> & VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Input, inputVariants }
