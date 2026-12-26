import { useEffect, useRef, useState } from "react";
import { calmNow } from "../../lib/env";

const DIGITS = "0123456789".split("");

/* Rolls each digit to its place. With `roll` it starts from zeros and rolls in when it's first seen. */
export function OdometerNumber({ value, roll = false, live = false }: { value: string; roll?: boolean; live?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), [on, setOn] = useState(!roll || calmNow());
  useEffect(() => {
    if (on || !ref.current) return;
    const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setOn(true); }, { rootMargin: "0px 0px -6% 0px" });
    seen.observe(ref.current);
    /* A wrong-looking price is worse than a missed effect: never leave the zeros up. */
    const last = setTimeout(() => setOn(true), 2500);
    return () => { seen.disconnect(); clearTimeout(last); };
  }, [on]);
  const chars = [...value];
  return (
    <span ref={ref} className="odo">
      <span className="sr-only" aria-live={live ? "polite" : undefined}>{value}</span>
      <span aria-hidden="true" className="odo-row">
        {chars.map((c, i) => {
          /* Counted from the right, so pence stay pence when the number grows. */
          const key = chars.length - i, n = DIGITS.indexOf(c);
          return n < 0 ? <span key={`s${key}`} className="odo-sign">{c}</span> : (
            <span key={key} className="odo-digit"><span style={{ transform: `translateY(${on ? -n * 10 : 0}%)`, transitionDelay: `${(chars.length - i) * 35}ms` }}>{DIGITS.map((d) => <i key={d}>{d}</i>)}</span></span>
          );
        })}
      </span>
    </span>
  );
}
