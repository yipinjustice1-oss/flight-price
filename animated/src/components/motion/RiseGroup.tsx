import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCalm } from "../../lib/env";

/* Everything marked data-rise inside comes up one after another. Runs again when `when` changes. */
export function RiseGroup({ children, className, when }: { children: ReactNode; className?: string; when?: unknown }) {
  const ref = useRef<HTMLDivElement>(null), calm = useCalm();
  useLayoutEffect(() => {
    if (calm) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>("[data-rise]");
      if (!items.length) return;
      gsap.set(items, { y: 28, autoAlpha: 0 });
      ScrollTrigger.batch(items, { start: "top 96%", once: true, onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power4.out", stagger: 0.06, overwrite: true }) });
    }, ref);
    return () => ctx.revert();
  }, [when, calm]);
  return <div ref={ref} className={className}>{children}</div>;
}
