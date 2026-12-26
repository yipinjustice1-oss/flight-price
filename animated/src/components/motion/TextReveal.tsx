import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCalm } from "../../lib/env";

/* Each word rises out of its own mask. Give it a new key to play it again. */
export function TextReveal({ text, as: Tag = "h2", className, id, delay = 0 }: { text: string; as?: "h1" | "h2" | "p"; className?: string; id?: string; delay?: number }) {
  const ref = useRef<HTMLHeadingElement>(null), calm = useCalm();
  useLayoutEffect(() => {
    if (calm) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(".word > span", { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.07, delay, scrollTrigger: { trigger: ref.current, start: "top 92%", once: true } });
    }, ref);
    return () => ctx.revert();
  }, [text, calm, delay]);
  return (
    <Tag ref={ref as never} id={id} className={className}>
      {text.split(" ").map((w, i) => <span key={i}><span className="word"><span>{w}</span></span>{" "}</span>)}
    </Tag>
  );
}
