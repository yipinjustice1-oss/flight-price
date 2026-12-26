import { useEffect, useState } from "react";
import { isoDate } from "./format";

export type Mode = "train" | "coach" | "flight" | "ferry";
export const MODE_NAMES: Record<Mode, string> = { train: "Train", coach: "Coach", flight: "Flight", ferry: "Ferry" };
export interface Journey { mode: Mode; price: number; depTime: string; arrTime: string; depStation?: string; arrStation?: string; durationMin?: number; changes?: number; ticketsLeft?: number | null; company?: string; link?: string; nearby?: boolean }
export interface Search { from: string; to: string; date: string; earliest?: string | null; people: { under26: number; adults: number; over57: number }; fetchedAt: string; checks?: { t: string; best: Partial<Record<Mode, number>> }[]; journeys: Journey[] }
export interface TrainData { lastRun?: { status?: string; message?: string }; searches?: Record<string, Search> }

const RAW = "https://raw.githubusercontent.com/yipinjustice1-oss/flight-price/main/data/trains.json";

export function useTrains() {
  const [state, set] = useState<{ data: TrainData | null; failed: boolean }>({ data: null, failed: false });
  useEffect(() => {
    let on = true;
    (async () => {
      const here = "./data/trains.json";
      for (const url of import.meta.env.MODE === "page" ? [here] : [`${RAW}?t=${Date.now()}`, here]) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (on) set({ data, failed: false });
          return;
        } catch { /* try the next address */ }
      }
      if (on) set({ data: null, failed: true });
    })();
    return () => { on = false; };
  }, []);
  return state;
}

/* Upcoming trips first, soonest at the top; past ones after them. */
export function savedSearches(data: TrainData | null): [string, Search][] {
  const today = isoDate(new Date());
  return Object.entries(data?.searches || {}).sort(([, a], [, b]) => +(a.date < today) - +(b.date < today) || a.date.localeCompare(b.date) || b.fetchedAt.localeCompare(a.fetchedAt));
}
export const modesOf = (s: Search) => (Object.keys(MODE_NAMES) as Mode[]).filter((m) => s.journeys.some((j) => j.mode === m));
export const cheapest = (s: Search, m: Mode) => Math.min(...s.journeys.filter((j) => j.mode === m).map((j) => j.price));
export function peopleText(p: Search["people"]) {
  const n = p.under26 + p.adults + p.over57;
  const parts = ([[p.under26, "under 26"], [p.adults, "aged 26 to 57"], [p.over57, "58 or over"]] as [number, string][]).filter(([c]) => c);
  return parts.length === 1 ? `${n} ${n === 1 ? "person" : "people"} ${parts[0][1]}` : `${n} people (${parts.map(([c, t]) => `${c} ${t}`).join(", ")})`;
}
