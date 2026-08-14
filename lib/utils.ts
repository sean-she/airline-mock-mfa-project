import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** "Amara Okonkwo" → "Amara O." */
export function shortName(full: string) {
  const parts = (full || "").trim().split(/\s+/)
  if (parts.length < 2) return full || ""
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

/** "Amara Okonkwo" → "AO" */
export function initialsOf(full: string) {
  const parts = full.split(" ")
  return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase()
}
