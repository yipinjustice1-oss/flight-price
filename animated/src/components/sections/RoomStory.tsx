import { useCallback, useEffect, useRef, useState } from "react";
import { TextReveal } from "../motion/TextReveal";
import { Segmented } from "../Segmented";
import { ShopSheet, itemHere } from "../ShopSheet";
import { calmNow, usePhone } from "../../lib/env";
import { HALLS, hallName } from "../../lib/format";
import { ROOM_ITEMS, type Hall, type ItemId } from "../../lib/room-items";
import type { RoomView } from "../../lib/room";

const BEATS: { item: ItemId | null; title: string; text?: string }[] = [
  { item: null, title: "Your room, before you land.", text: "Bed, desk, chair, shelves, wardrobe and curtains are already there. Drag or swipe it sideways to look round." },
  { item: "bed", title: "Bring your own bedding." },
  { item: "desk", title: "Your plugs already fit." },
  { item: "kitchen", title: "The kitchen comes empty." },
  { item: null, title: "Tap a plus sign.", text: "You'll see what comes with it and where to buy what doesn't." },
];
const ITEMS = Object.keys(ROOM_ITEMS) as ItemId[];
const FOOT: Record<Hall, string> = {
  lupton: "The layout follows the university's own Lupton photos. Sizes and the door are estimates, and your room may differ. Bedding, books and plants are only for show.",
  stmarks: "The layout follows one photo from a room advert, not the university's. Sizes, colours and door positions are estimates, and your room may differ. Bedding, the lamp, books and plants are only for show.",
};

export function RoomStory({ dark }: { dark: boolean }) {
  const phone = usePhone();
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<RoomView | null>(null), spots = useRef<Partial<Record<ItemId, HTMLButtonElement | null>>>({}), opener = useRef<HTMLElement | null>(null);
  const [hall, setHall] = useState<Hall>("lupton"), [item, setItem] = useState<ItemId | null>(null), [state, setState] = useState<"wait" | "ready" | "none">("wait"), [near, setNear] = useState(false);
  const live = useRef({ item, dark, hall });
  live.current = { item, dark, hall };

  const open = useCallback((next: ItemId | null, from?: HTMLElement) => {
    if (from) opener.current = from;
    setItem(next);
    view.current?.focus(next);
  }, []);
  const close = useCallback((back = false) => {
    if (!live.current.item) return;
    open(null);
    if (back) opener.current?.focus({ preventScroll: true });
  }, [open]);

  /* three.js and the model are the heaviest thing here, so they wait until the section is close. */
  useEffect(() => {
    const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen.disconnect(); setNear(true); } }, { rootMargin: "500px 0px" });
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let gone = false;
    import("../../lib/room").then(({ createRoom }) => {
      if (gone) return;
      const v = createRoom(canvas.current!, {
        calm: calmNow,
        onPick: (it) => (it && it !== live.current.item ? open(it) : close()),
        onView: (list) => list.forEach(({ item: it, x, y, shown }) => {
          const b = spots.current[it];
          if (!b) return;
          b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          b.classList.toggle("off", !shown);
        }),
      });
      view.current = v;
      v.show(live.current.hall);
      v.setDark(live.current.dark);
      if (live.current.item) v.focus(live.current.item);
      setState("ready");
    }).catch(() => { if (!gone) setState("none"); });
    return () => { gone = true; view.current?.dispose(); view.current = null; };
  }, [near, open, close]);
  useEffect(() => { view.current?.setDark(dark); }, [dark]);
  useEffect(() => { view.current?.show(hall); }, [hall]);

  /* The room scrolls past like the rest of the page, so an open pop-up closes once the section is out of sight. */
  useEffect(() => {
    const gone = new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) close(); });
    gone.observe(root.current!);
    return () => gone.disconnect();
  }, [close]);

  /* Something was picked: bring the room back under the top bar if it has scrolled away, or on a phone if the pop-up would cover it. */
  useEffect(() => {
    if (!item) return;
    const at = stage.current!.getBoundingClientRect(), bar = phone ? 48 : 56;
    if (at.top < bar - 8 || (phone && at.top > bar + 8)) stage.current!.scrollIntoView({ block: "start", behavior: calmNow() ? "auto" : "smooth" });
  }, [item, phone]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    const out = (e: MouseEvent) => { const t = e.target as Element; if (live.current.item && !t.closest(".sheet, .stage, .story-chips") && document.contains(t)) close(); };
    document.addEventListener("keydown", key);
    document.addEventListener("click", out);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("click", out); };
  }, [close]);

  const tap = (it: ItemId, b: HTMLElement) => {
    if (it === item) return close();
    open(it, b);
  };
  const still = `./img/room-${hall}-${dark ? "dark" : "light"}.jpg`;

  return (
    <section id="room" ref={root} className="story" aria-labelledby="h-room">
      <div className="block-head story-head">
        <TextReveal id="h-room" className="title" text="The room, in 3D." />
        <Segmented label="Show the room at" value={hall} options={HALLS.map((h) => [h.id as Hall, hallName(h)] as [Hall, string])} onChange={(h) => { close(); setHall(h); }} />
      </div>
      <div className="story-frame">
        <div ref={stage} className={state === "ready" ? "stage ready" : "stage"}>
          <canvas ref={canvas} role="img" aria-label="3D model of a student bedroom with a bed, wardrobe, desk, shelves, noticeboard, window and door" />
          {state !== "ready" && <img src={still} alt="" loading="lazy" width="1048" height="1000" />}
          {state !== "ready" && <p className="stage-note">{state === "wait" ? "Loading the 3D view…" : "This browser can't turn the room, so here's a picture. The buttons still work."}</p>}
          {state === "ready" && <>
            {ITEMS.map((it) => <button key={it} ref={(b) => { spots.current[it] = b; }} type="button" className={itemHere(it, hall).amazon ? "spot buy" : "spot"} aria-label={ROOM_ITEMS[it].name} title={ROOM_ITEMS[it].name} aria-expanded={it === item} onClick={(e) => tap(it, e.currentTarget)} />)}
            <div className="turns">
              {([[-1, "left", "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"], [1, "right", "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"]] as [number, string, string][]).map(([by, name, d]) => <button key={name} type="button" aria-label={`Turn the room ${name}`} onClick={() => view.current?.turn(by * 0.785)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></button>)}
            </div>
          </>}
        </div>
        <div className="beats">
          {BEATS.map((b, i) => (
            <div className="beat" key={i}>
              <h3>{b.title}</h3>
              <p>{b.text ?? itemHere(b.item!, hall).text}</p>
              {b.item && <button type="button" className="btn story-chips" onClick={(e) => tap(b.item!, e.currentTarget)}>Where to buy</button>}
            </div>
          ))}
        </div>
      </div>
      <div className="chips story-chips" role="group" aria-label="Things in the room">{ITEMS.map((it) => <button key={it} type="button" aria-expanded={it === item} aria-haspopup="dialog" onClick={(e) => tap(it, e.currentTarget)}>{ROOM_ITEMS[it].name}</button>)}</div>
      <p className="footnote gutter">{FOOT[hall]}</p>
      <ShopSheet item={item} hall={hall} onClose={() => close(true)} />
    </section>
  );
}
