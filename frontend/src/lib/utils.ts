import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// Helper to merge Tailwind CSS class names. Combines multiple class strings and resolves conflicts
// (e.g. "px-2 px-4" becomes just "px-4"). Used throughout all components.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
