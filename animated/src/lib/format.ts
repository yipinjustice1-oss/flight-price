import { PLACES, type Place } from "./places";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* "2027-01-17 23:25" is local time at that place; treat it as a wall-clock value. */
export function parseLocal(s: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(s || "");
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0))) : null;
}
export const fmtDay = (d: Date) => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
export const fmtTime = (d: Date) => `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export function fmtStamp(iso: string) {
  const d = new Date(iso);
  if (isNaN(+d)) return "–";
  const sgt = new Date(+d + 8 * 3600e3);
  return `${fmtDay(sgt)}, ${fmtTime(sgt)} SGT`;
}
export const fmtDuration = (min?: number | null) => (min ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min` : "");

export function metres(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
export const distanceText = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
export const HALLS = PLACES.filter((p) => p.type === "hall");
export const hallById = (id: string) => PLACES.find((p) => p.id === id)!;
export const hallName = (p: Place) => p.name.replace(/ Residences?$/, "");
export function directions(from: Place, to: Place) {
  const q = new URLSearchParams({ api: "1", origin: from.at.join(","), destination: to.at.join(","), travelmode: "walking" });
  return `https://www.google.com/maps/dir/?${q}`;
}
