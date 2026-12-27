import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const SECTIONS = [["places", "Map"], ["room", "Room"], ["converter", "Money"], ["trains", "Trains"], ["links", "Links"]];

export function Nav() {
  const [here, setHere] = useState("places");
  useEffect(() => {
    /* The section that crosses the middle of the screen, looked up at most once a frame. */
    let frame = 0;
    const look = () => { frame = 0; setHere(SECTIONS.reduce((found, [id]) => (document.getElementById(id)!.getBoundingClientRect().top < innerHeight / 2 ? id : found), "places")); };
    const soon = () => { if (!frame) frame = requestAnimationFrame(look); };
    const grown = new ResizeObserver(soon);
    grown.observe(document.body);
    addEventListener("scroll", soon, { passive: true });
    return () => { cancelAnimationFrame(frame); grown.disconnect(); removeEventListener("scroll", soon); };
  }, []);
  return (
    <>
      <header className="bar"><a href="#top" className="font-display">Covenant of the Cheap</a></header>
      {/* In the bar at every size. On a phone the links take the place of the name. */}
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
