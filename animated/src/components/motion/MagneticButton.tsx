import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { calmNow } from "../../lib/env";

/* Leans towards the mouse and springs back. A finger has no hover, so on a phone it's a plain button. */
export function MagneticButton({ href, children }: { href: string; children: ReactNode }) {
  const spring = { stiffness: 300, damping: 30 };
  const mx = useMotionValue(0), my = useMotionValue(0), x = useSpring(mx, spring), y = useSpring(my, spring);
  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || calmNow()) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left - r.width / 2) * 0.28);
    my.set((e.clientY - r.top - r.height / 2) * 0.4);
  };
  const back = () => { mx.set(0); my.set(0); };
  return <motion.a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-big" style={{ x, y }} onPointerMove={move} onPointerLeave={back}>{children}</motion.a>;
}
