import { useEffect, useState } from "react";

export type Code = "GBP" | "EUR" | "SGD";
export const CURRENCIES: Record<Code, { name: string; sign: string }> = { GBP: { name: "Pounds", sign: "£" }, EUR: { name: "Euros", sign: "€" }, SGD: { name: "Singapore dollars", sign: "S$" } };
type Rates = Record<Code, number>;
export interface Quote { rates: Rates; date: string }
export interface Fx { quote: Quote | null; saved: boolean; failed: boolean }

/* Two free sources, no key and no SerpApi. README.md ("Where the numbers come from") says why there are two. */
const STORE = "fx-rates-v2";
const MARKET = "https://hexarate.paikama.co/api/rates/GBP/";
const BANKS = "https://api.frankfurter.dev/v2/rates?base=GBP&quotes=SGD,EUR";
const MAX_GAP = 0.02;
/* Only in the private preview, where the page can't ask for today's rate. */
const PREVIEW: Quote | null = import.meta.env.MODE === "page" ? { rates: { GBP: 1, EUR: 1.19259, SGD: 1.6614 }, date: "2026-12-26T00:04:00Z" } : null;

export const convert = (q: Quote, amount: number, from: Code, to: Code) => (amount / q.rates[from]) * q.rates[to];
export const money = (n: number, code: Code) => CURRENCIES[code].sign + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Browsers can block storage inside an embedded page, so every use is guarded. */
function store(value?: Quote): Quote | null {
  try {
    if (!value) return JSON.parse(localStorage.getItem(STORE) || "null");
    localStorage.setItem(STORE, JSON.stringify(value));
  } catch { /* storage is off: carry on without it */ }
  return null;
}
async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
/* The market's mid rate, taken once a day just after midnight UTC (8 am in Singapore). */
async function marketRates(): Promise<Quote> {
  const [sgd, eur] = (await Promise.all(["SGD", "EUR"].map((c) => getJson(`${MARKET}${c}/latest`)))).map((r) => r.data);
  const rates = { GBP: 1, EUR: eur.mid / (eur.unit || 1), SGD: sgd.mid / (sgd.unit || 1) };
  if (!(rates.EUR > 0 && rates.SGD > 0) || isNaN(+new Date(sgd.timestamp))) throw new Error("rates missing");
  return { rates, date: sgd.timestamp };
}
/* An average of central banks' published rates: steadier, but up to a few days behind the market. */
async function bankRates(): Promise<Quote> {
  const rows: { quote: string; rate: number; date: string }[] = await getJson(BANKS);
  const sgd = rows.find((r) => r.quote === "SGD"), eur = rows.find((r) => r.quote === "EUR");
  if (!(sgd && sgd.rate > 0 && eur && eur.rate > 0)) throw new Error("rates missing");
  return { rates: { GBP: 1, EUR: eur.rate, SGD: sgd.rate }, date: sgd.date };
}
/* Use the market rate unless it's old or far from the banks' average, which would mean a bad quote. */
export function pickRates(market: Quote | null, banks: Quote | null) {
  if (!market) return banks;
  const old = Date.now() - +new Date(market.date) > 4 * 864e5;
  const off = banks && (["EUR", "SGD"] as Code[]).some((c) => Math.abs(market.rates[c] / banks.rates[c] - 1) > MAX_GAP);
  return banks && (old || off) ? banks : market;
}

export function useFx(): Fx {
  const [fx, set] = useState<Fx>({ quote: null, saved: false, failed: false });
  useEffect(() => {
    let at = 0;
    const load = async () => {
      at = Date.now();
      if (PREVIEW) return set({ quote: PREVIEW, saved: true, failed: false });
      const [market, banks] = await Promise.all([marketRates().catch(() => null), bankRates().catch(() => null)]);
      const best = pickRates(market, banks);
      if (best) { store(best); set({ quote: best, saved: false, failed: false }); return; }
      const old = store();
      set(old?.rates ? { quote: old, saved: true, failed: false } : { quote: null, saved: false, failed: true });
    };
    load();
    /* A tab left open picks up the new day's rate when you come back to it. */
    const back = () => { if (!document.hidden && Date.now() - at > 3600e3) load(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  return fx;
}
