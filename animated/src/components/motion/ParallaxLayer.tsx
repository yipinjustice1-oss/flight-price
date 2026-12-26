import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useCalm } from "../../lib/env";

/* Drifts and turns a little against the scroll. */
export function ParallaxLayer({ children, className, by = 80, turn = 0 }: { children: ReactNode; className?: string; by?: number; turn?: number }) {
  const ref = useRef<HTMLDivElement>(null), calm = useCalm();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 800], [0, by]), rotate = useTransform(scrollY, [0, 800], [0, turn]);
  return <motion.div ref={ref} className={className} style={calm ? undefined : { y, rotate }}>{children}</motion.div>;
}
