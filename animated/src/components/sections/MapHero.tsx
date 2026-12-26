import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { TextReveal } from "../motion/TextReveal";
import { ParallaxLayer } from "../motion/ParallaxLayer";
import { Segmented } from "../Segmented";
import { PLACES, PLACE_TYPES, type Place, type PlaceType } from "../../lib/places";
import { HALLS, directions, distanceText, hallById, hallName, metres } from "../../lib/format";
import { PRIVATE_PAGE, usePhone } from "../../lib/env";
import { STILL_MAP } from "../../lib/still-map";
import type { Hall } from "../../lib/room-items";

type View = Hall | "area";
type Show = PlaceType | "all";
const RINGS = [250, 500];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function popup(p: Place, hall: Place) {
  const away = p === hall ? "" : `<br>${distanceText(metres(hall.at, p.at))} from ${esc(hallName(hall))}<br><a class="btn go" href="${esc(directions(hall, p))}" target="_blank" rel="noopener noreferrer">Walking directions</a>`;
  return `<strong>${esc(p.name)}</strong><br>${esc(p.note)}${away}`;
}

export function MapHero({ hall: hallId, onHall }: { hall: Hall; onHall(h: Hall): void }) {
  const box = useRef<HTMLDivElement>(null), phone = usePhone();
  const kit = useRef<{ map: L.Map; layers: Record<string, L.LayerGroup>; markers: L.Marker[]; rings: L.Circle[]; tags: L.Marker[] } | null>(null);
  const [view, setView] = useState<View>(hallId), [show, setShow] = useState<Show>("all"), [open, setOpen] = useState(false);
  const hall = hallById(hallId), hallRef = useRef(hall);
  hallRef.current = hall;

  const rows = useMemo(() => PLACES.map((p, i) => ({ p, i, m: metres(hall.at, p.at) })).filter(({ p }) => p !== hall && (show === "all" || p.type === show)).sort((a, b) => a.m - b.m), [hall, show]);
  const shop = useMemo(() => PLACES.filter((p) => p.type === "shop").map((p) => metres(hall.at, p.at)).sort((a, b) => a - b)[0], [hall]);

  /* The map itself, made once. */
  useEffect(() => {
    /* The wheel scrolls the page, not the map; the + and - buttons and pinching zoom. */
    const map = L.map(box.current!, { scrollWheelZoom: false, zoomControl: false, minZoom: PRIVATE_PAGE ? 13 : 3, maxZoom: PRIVATE_PAGE ? 18 : 19 });
    L.control.zoom({ position: "bottomleft" }).addTo(map);
    const credit = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
    if (PRIVATE_PAGE) {
      STILL_MAP.pieces.forEach((s) => L.imageOverlay(s.url, s.bounds, { attribution: credit }).addTo(map));
      map.setMaxBounds(L.latLngBounds(STILL_MAP.bounds));
    } else L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: credit }).addTo(map);
    const rings = RINGS.map((radius) => L.circle(hallRef.current.at, { radius, interactive: false, className: "ring" }).addTo(map));
    const tags = RINGS.map(() => L.marker(hallRef.current.at, { interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [64, 24], html: "" }) }).addTo(map));
    const layers: Record<string, L.LayerGroup> = {};
    Object.keys(PLACE_TYPES).forEach((t) => { layers[t] = L.layerGroup().addTo(map); });
    const markers = PLACES.map((p) => {
      const c = PLACE_TYPES[p.type], size = p.type === "hall" ? 44 : 32;
      const icon = L.divIcon({ className: "", iconSize: [size, size], html: `<div class="pin ${p.type}"${c.color ? ` style="background:${c.color}"` : ""}>${p.letter || c.letter}</div>` });
      return L.marker(p.at, { icon, title: p.name, alt: p.name }).bindPopup(() => popup(p, hallRef.current)).addTo(layers[p.type]);
    });
    kit.current = { map, layers, markers, rings, tags };
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(box.current!);
    return () => { resize.disconnect(); map.remove(); kit.current = null; };
  }, []);

  /* Frame what's chosen, then let the pins land nearest first. */
  useEffect(() => {
    const k = kit.current;
    if (!k) return;
    const { map, layers, markers, rings, tags } = k;
    map.closePopup();
    Object.entries(layers).forEach(([t, layer]) => { if (t === "hall" || show === "all" || show === t) layer.addTo(map); else layer.remove(); });
    rings.forEach((r) => r.setLatLng(hall.at));
    tags.forEach((t, i) => {
      t.setLatLng([hall.at[0] + RINGS[i] / 111320, hall.at[1]]);
      t.setIcon(L.divIcon({ className: "", iconSize: [64, 24], html: `<div class="ring-tag">${RINGS[i]} m</div>` }));
    });
    /* On a computer the list floats over the right side, so keep the middle of things to its left. */
    const side = phone ? 0 : 380;
    if (view !== "area" && show === "all") {
      map.setView(hall.at, 16, { animate: false });
      if (side) map.panBy([side / 2, 0], { animate: false });
    } else {
      const wide = view === "area";
      let picked = PLACES.filter((p) => (wide && p.type === "hall") || show === "all" || p.type === show);
      /* Around one hall, a filter shows the closest few rather than all of Leeds. */
      if (!wide) picked = picked.sort((a, b) => metres(hall.at, a.at) - metres(hall.at, b.at)).slice(0, 4);
      map.fitBounds(L.latLngBounds([hall, ...picked].map((p) => p.at)), { paddingTopLeft: [34, 40], paddingBottomRight: [34 + side, 34], maxZoom: 16, animate: false });
    }
    const order = PLACES.map((p, i) => [i, metres(hall.at, p.at)]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
    order.forEach((i, rank) => {
      const pin = markers[i].getElement()?.querySelector<HTMLElement>(".pin");
      if (!pin) return;
      pin.classList.remove("land");
      void pin.offsetWidth;
      pin.style.animationDelay = `${250 + rank * 45}ms`;
      pin.classList.add("land");
    });
    rings.forEach((r, i) => {
      const el = r.getElement() as SVGElement | null;
      if (!el) return;
      el.classList.remove("open");
      void el.getBoundingClientRect();
      el.style.animationDelay = `${150 + i * 160}ms`;
      el.classList.add("open");
    });
  }, [hall, view, show, phone]);

  const go = (i: number) => {
    const k = kit.current;
    if (!k) return;
    k.map.setView(PLACES[i].at, 17);
    if (!phone) k.map.panBy([190, 0], { animate: false });
    k.markers[i].openPopup();
    if (phone) box.current!.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const views: [View, string][] = [...HALLS.map((h) => [h.id as Hall, hallName(h)] as [View, string]), ["area", "Whole area"]];
  const types = (Object.entries(PLACE_TYPES) as [PlaceType, (typeof PLACE_TYPES)[PlaceType]][]).filter(([t]) => t !== "hall");
  const title = view === "area" ? "Around Leeds." : `Around ${hallName(hall)}.`;

  return (
    <section id="places" className="hero" aria-labelledby="placeTitle">
      <span id="top" />
      <div className="hero-head">
        <TextReveal key={title} as="h1" id="placeTitle" className="display" text={title} />
        <div className="hero-controls">
          <Segmented label="Show the area around" value={view} options={views} onChange={(v) => { setView(v); if (v !== "area") onHall(v); }} />
          <div className="chips" role="group" aria-label="Show on the map">
            <button type="button" aria-pressed={show === "all"} onClick={() => setShow("all")}>All</button>
            {types.map(([t, c]) => <button key={t} type="button" aria-pressed={show === t} onClick={() => setShow(t)}><i style={{ background: c.color }} />{c.name}</button>)}
          </div>
        </div>
      </div>
      <div className="map-wrap">
        <div ref={box} id="map" role="region" aria-label="Map of places near Lupton Residences and St Marks Residence" />
        <ParallaxLayer className="sticker-spot" by={-60} turn={16}>
          <p className="sticker" key={hallId}><span>Nearest food shop</span><b>{distanceText(shop)}</b></p>
        </ParallaxLayer>
        <div className="nearby" data-lenis-prevent>
          <h2>Nearest to {hallName(hall)}</h2>
          <ul className={open ? "place-list open" : "place-list"}>
            {rows.map(({ p, i, m }) => (
              <li key={i}>
                <button type="button" onClick={() => go(i)}>{p.name}<span>{p.note}</span></button>
                <span className="far">{distanceText(m)}<a href={directions(hall, p)} target="_blank" rel="noopener noreferrer" aria-label={`Walking directions to ${p.name}`}>Directions</a></span>
              </li>
            ))}
          </ul>
          {phone && rows.length > 5 && <button type="button" className="more" onClick={() => setOpen(!open)}>{open ? "Show fewer" : `Show all ${rows.length} places`}</button>}
        </div>
      </div>
      <p className="footnote gutter">Distances are in a straight line, so the walk is longer. Check opening hours before you go.{PRIVATE_PAGE && " In this preview the streets are a still picture. The real site loads the live map."}</p>
    </section>
  );
}
