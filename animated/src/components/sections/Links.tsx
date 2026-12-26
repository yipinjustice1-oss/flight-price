import { TextReveal } from "../motion/TextReveal";
import { RiseGroup } from "../motion/RiseGroup";
import { LINK_GROUPS } from "../../lib/links";

export function Links() {
  return (
    <section id="links" className="block" aria-labelledby="h-links">
      <div className="block-head"><TextReveal id="h-links" className="title" text="Useful links." /><p className="lede">Official pages to apply, register and check.</p></div>
      <RiseGroup>
        {LINK_GROUPS.map((g) => (
          <div className="link-group" key={g.name}>
            <h3>{g.name}</h3>
            <ul>{g.links.map((l) => (
              <li key={l.url} data-rise><a href={l.url} target="_blank" rel="noopener noreferrer"><b>{l.title}</b><span>{l.note}</span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></a></li>
            ))}</ul>
          </div>
        ))}
      </RiseGroup>
    </section>
  );
}
