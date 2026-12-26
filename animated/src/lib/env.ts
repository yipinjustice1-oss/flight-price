import { useSyncExternalStore } from "react";

/* The build for a private claude.ai page, where other sites can't be reached. */
export const PRIVATE_PAGE = import.meta.env.MODE === "page";

function useMedia(query: string) {
  return useSyncExternalStore((cb) => { const m = matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); }, () => matchMedia(query).matches, () => false);
}
export const usePhone = () => useMedia("(max-width: 820px)");
/* ?still=1 shows what someone with reduced motion turned on sees. */
const ASKED = new URLSearchParams(location.search);
const FORCED = ASKED.has("still");
/* ?theme=dark or ?theme=light, for looking at both. */
if (ASKED.get("theme")) document.documentElement.dataset.theme = ASKED.get("theme") === "dark" ? "dark" : "light";
export const calmNow = () => FORCED || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const useCalm = () => useMedia("(prefers-reduced-motion: reduce)") || FORCED;
if (FORCED) document.documentElement.classList.add("still");

/* A viewer such as claude.ai can set the theme on the page; otherwise the device decides. */
export function isDark() {
  const set = document.documentElement.dataset.theme;
  return set ? set === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
}
export function useDark() {
  return useSyncExternalStore((cb) => {
    const m = matchMedia("(prefers-color-scheme: dark)"), o = new MutationObserver(cb);
    m.addEventListener("change", cb);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { m.removeEventListener("change", cb); o.disconnect(); };
  }, isDark, () => false);
}
