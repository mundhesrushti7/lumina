import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function getAttendanceColor(pct: number): string {
  if (pct >= 85) return "text-green-400";
  if (pct >= 75) return "text-amber-400";
  return "text-red-400";
}

export function getBunkInfo(attended: number, total: number, threshold = 0.75) {
  const pct = total === 0 ? 0 : (attended / total) * 100;
  if (total === 0) return { pct, safe: 0, needed: 0 };
  const eps = 1e-9;
  // Max classes you can skip: attended / (total + x) >= threshold
  const safe = Math.max(0, Math.floor(attended / threshold - total + eps));
  // Min consecutive classes to attend: (attended + y) / (total + y) >= threshold
  const needed =
    attended / total >= threshold
      ? 0
      : Math.max(0, Math.ceil((threshold * total - attended) / (1 - threshold) - eps));
  return { pct, safe, needed };
}
