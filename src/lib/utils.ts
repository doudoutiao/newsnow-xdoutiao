import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/** 📌 shadcn class name merge helper (clsx + tailwind-merge) */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
