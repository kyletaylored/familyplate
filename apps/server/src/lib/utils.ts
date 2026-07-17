import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Member-color tinted backgrounds (icon wells, selected chip fills) need a
// translucent version of a stored hex color — CSS color-mix() would need a
// browser-support check, so a plain hex->rgba conversion is simpler.
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "")
  const bigint = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
