import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCalm } from "../../lib/env";

gsap.registerPlugin(ScrollTrigger);
/* Phone address bars slide in and out as you scroll; don't recalculate every time. */
ScrollTrigger.config({ ignoreMobileResize: true });

/* Lenis eases the mouse wheel and runs on GSAP's clock, so the two never disagree about where the page is.
   Touch keeps the phone's own scrolling. */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const calm = useCalm();
  /* A link straight to a section: the browser looks for it before React has drawn it, so go there once it exists. */
  useEffect(() => {
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!el) return;
    const t = setTimeout(() => { ScrollTrigger.refresh(); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 56); }, 60);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    /* Late fonts and pictures move things; measure again once they're in. */
    const measure = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(measure);
    window.addEventListener("load", measure);
    if (calm) return () => window.removeEventListener("load", measure);
    const lenis = new Lenis({ anchors: { offset: -56 }, lerp: 0.12 });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { window.removeEventListener("load", measure); gsap.ticker.remove(tick); lenis.destroy(); };
  }, [calm]);
  return <>{children}</>;
}
