import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const SECTIONS = [["places", "Map"], ["room", "Room"], ["converter", "Money"], ["trains", "Trains"], ["links", "Links"]];

export function Nav() {
  const [here, setHere] = useState("places");
  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setHere(e.target.id); }), { rootMargin: "-45% 0px -50% 0px" });
    SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el) seen.observe(el); });
    return () => seen.disconnect();
  }, []);
  return (
    <>
      <header className="bar"><a href="#top" className="font-display">Covenant of the Cheap</a></header>
      {/* At the top on a computer, by your thumb on a phone. */}
      <nav className="jump" aria-label="Sections">
        {SECTIONS.map(([id, name]) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? "true" : undefined}>
            {here === id && <motion.span layoutId="here" className="jump-here" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
            <span className="relative">{name}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
