import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextReveal } from "../motion/TextReveal";
import { Segmented } from "../Segmented";
import { ShopSheet, itemHere } from "../ShopSheet";
import { calmNow, useCalm, usePhone } from "../../lib/env";
import { HALLS, hallName } from "../../lib/format";
import { ROOM_ITEMS, type Hall, type ItemId } from "../../lib/room-items";
import type { RoomView, Stop } from "../../lib/room";

/* One full turn of the room, stopping at the things worth knowing before you fly. */
const TURN = Math.PI * 2, HOME = 0.62;
const STOPS: Stop[] = [{ az: HOME, item: null }, { az: HOME + 0.25, item: "bed" }, { az: -0.62, item: "desk" }, { az: -2.55, item: "kitchen" }, { az: HOME - TURN, item: null }];
const BEATS: { item: ItemId | null; title: string; text?: string }[] = [
  { item: null, title: "Your room, before you land.", text: "Bed, desk, chair, shelves, wardrobe and curtains are already there. Scroll to walk round it." },
  { item: "bed", title: "Bring your own bedding." },
  { item: "desk", title: "Your plugs already fit." },
  { item: "kitchen", title: "The kitchen comes empty." },
  { item: null, title: "Now you turn it.", text: "Swipe the room sideways, or tap a plus sign to see what comes with it and where to buy what doesn't." },
];
const ITEMS = Object.keys(ROOM_ITEMS) as ItemId[];
const FOOT: Record<Hall, string> = {
  lupton: "The layout follows the university's own Lupton photos. Sizes and the door are estimates, and your room may differ. Bedding, books and plants are only for show.",
  stmarks: "The layout follows one photo from a room advert, not the university's. Sizes, colours and door positions are estimates, and your room may differ. Bedding, the lamp, books and plants are only for show.",
};

export function RoomStory({ dark }: { dark: boolean }) {
  const calm = useCalm(), phone = usePhone();
  const root = useRef<HTMLElement>(null), frame = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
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
      ScrollTrigger.update();
    }).catch(() => { if (!gone) setState("none"); });
    return () => { gone = true; view.current?.dispose(); view.current = null; };
  }, [near, open, close]);
  useEffect(() => { view.current?.setDark(dark); }, [dark]);
  useEffect(() => { view.current?.show(hall); }, [hall]);

  /* The scroll story. */
  useLayoutEffect(() => {
    if (calm) return;
    const last = STOPS.length - 1;
    const follow = (p: number) => { if (!live.current.item) view.current?.track(STOPS, p * last); };
    const ctx = gsap.context(() => {
      const beats = gsap.utils.toArray<HTMLElement>(".beat");
      if (phone) {
        /* No pin: the room is only sticky, and the notes scroll past under it as normal text. */
        const first = beats[0], end = beats[last];
        ScrollTrigger.create({ trigger: first, start: "center 78%", endTrigger: end, end: "center 78%", scrub: true, onUpdate: (s) => follow(s.progress) });
        return;
      }
      gsap.set(beats.slice(1), { autoAlpha: 0, yPercent: 40 });
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: frame.current, start: "top 56px", end: () => `+=${innerHeight * 0.75 * last}`, pin: true, scrub: 1, invalidateOnRefresh: true, onLeave: () => close(), onLeaveBack: () => close() }, onUpdate: () => follow(tl.progress()) });
      for (let i = 0; i < last; i++) tl.to(beats[i], { autoAlpha: 0, yPercent: -40, duration: 0.3 }, i + 0.3).to(beats[i + 1], { autoAlpha: 1, yPercent: 0, duration: 0.3 }, i + 0.5);
      tl.to(".story-line > i", { scaleX: 1, duration: last }, 0);
    }, root);
    return () => ctx.revert();
  }, [calm, phone, close]);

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
    /* On a phone, bring the room back above the sheet so the thing you tapped stays in view. */
    if (phone && stage.current!.getBoundingClientRect().top < 0) stage.current!.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  };
  const still = `./img/room-${hall}-${dark ? "dark" : "light"}.jpg`;

  return (
    <section id="room" ref={root} className={calm ? "story calm" : "story"} aria-labelledby="h-room">
      <div className="block-head story-head">
        <TextReveal id="h-room" className="title" text="The room, in 3D." />
        <Segmented label="Show the room at" value={hall} options={HALLS.map((h) => [h.id as Hall, hallName(h)] as [Hall, string])} onChange={(h) => { close(); setHall(h); }} />
      </div>
      <div className="story-pin"><div ref={frame} className="story-frame">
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
        <div className="story-line" aria-hidden="true"><i /></div>
      </div></div>
      <div className="chips story-chips" role="group" aria-label="Things in the room">{ITEMS.map((it) => <button key={it} type="button" aria-expanded={it === item} aria-haspopup="dialog" onClick={(e) => tap(it, e.currentTarget)}>{ROOM_ITEMS[it].name}</button>)}</div>
      <p className="footnote gutter">{FOOT[hall]}</p>
      <ShopSheet item={item} hall={hall} onClose={() => close(true)} />
    </section>
  );
}
