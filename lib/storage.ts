/* ── lib/storage.ts ── */
"use client";

export const LS = {
  get: <T>(k: string, d: T): T => {
    if (typeof window === "undefined") return d;
    try {
      const v = localStorage.getItem(k);
      return v !== null ? (JSON.parse(v) as T) : d;
    } catch {
      return d;
    }
  },
  set: <T>(k: string, v: T): void => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch { /* ignore */ }
  },
};
