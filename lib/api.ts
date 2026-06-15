/* ── lib/api.ts ── */
import type { Fridge, MonthDataResponse, RecordPayload, RecordResult } from "./types";

export async function apiGet<T>(url: string, params: Record<string, string | number> = {}): Promise<T> {
  const u = new URL(url);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const r = await fetch(u.toString(), { redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json() as T & { error?: string };
  if (d.error) throw new Error(d.error);
  return d;
}

export async function apiPost<T>(url: string, body: object): Promise<T> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
    redirect: "follow",
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json() as T & { error?: string };
  if (d.error) throw new Error(d.error);
  return d;
}

export const getFridges = (url: string) =>
  apiGet<{ fridges: Fridge[] }>(url, { action: "getFridges" }).then(r => r.fridges);

export const getMonthData = (url: string, fridgeId: string, month: number, year: number) =>
  apiGet<MonthDataResponse>(url, { action: "getMonthData", fridgeId, month, year });

export const recordTemp = (url: string, payload: Omit<RecordPayload, "action">) =>
  apiPost<RecordResult>(url, { action: "recordTemp", ...payload });

export const saveFridge = (url: string, fridge: Fridge) =>
  apiPost<{ status: string }>(url, { action: "saveFridge", ...fridge });

export const deleteFridge = (url: string, id: string) =>
  apiPost<{ status: string }>(url, { action: "deleteFridge", id });

export const ping = (url: string) =>
  apiGet<{ status: string }>(url, { action: "ping" });

