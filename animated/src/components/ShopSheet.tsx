import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AMAZON, ARGOS, DUNELM, PRIMARK, ROOM_ITEMS, SHOPS, type Hall, type ItemId, type RoomItem, type ShopId } from "../lib/room-items";
import { PLACES } from "../lib/places";
import { calmNow } from "../lib/env";
import { distanceText, hallById, hallName, metres } from "../lib/format";

const BASE: Record<ShopId, string> = { argos: ARGOS, dunelm: DUNELM, primark: PRIMARK };
/* What one thing says in the hall that's showing. */
export const itemHere = (item: ItemId, hall: Hall): RoomItem => ({ ...ROOM_ITEMS[item], ...ROOM_ITEMS[item][hall] });
const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

function Body({ item, hall, onClose }: { item: ItemId; hall: Hall; onClose(): void }) {
  const ref = useRef<HTMLDivElement>(null), it = itemHere(item, hall), at = hallById(hall), calm = calmNow();
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, [item]);
  const off = calm ? {} : { y: "110%" };
  return (
    <motion.div ref={ref} className="sheet" role="dialog" aria-labelledby="popTitle" tabIndex={-1} data-lenis-prevent
      initial={off} animate={{ y: 0 }} exit={off} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
      <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <h3 id="popTitle">{it.title || it.name}</h3>
      <p>{it.text}</p>
      {it.amazon && <><h4>Amazon</h4><ul className="buys">{it.amazon.map(([t, u]) => <li key={t}><Out href={AMAZON + u}>{t}</Out></li>)}</ul></>}
      {(["argos", "dunelm", "primark"] as ShopId[]).some((id) => it[id]) && <h4>Shops in Leeds</h4>}
      <ul>{(["argos", "dunelm", "primark"] as ShopId[]).filter((id) => it[id]).map((id) => {
        const s = SHOPS[id], pin = s.near && PLACES.find((p) => p.name === s.near);
        return (
          <li className="shop" key={id}><b>{s.name}</b><span>{s.where}{pin && `, ${distanceText(metres(at.at, pin.at)).replace(" ", "\u00a0")} from ${hallName(at)}`}</span>
            {it[id]!.map(([t, u]) => <Out key={t} href={BASE[id] + u}>{t}</Out>)}<Out href={s.hours}>Store hours</Out></li>
        );
      })}</ul>
    </motion.div>
  );
}

/* Sits outside the page's flow, so nothing in the room section can clip it. */
export function ShopSheet({ item, hall, onClose }: { item: ItemId | null; hall: Hall; onClose(): void }) {
  return createPortal(<AnimatePresence>{item && <Body key="sheet" item={item} hall={hall} onClose={onClose} />}</AnimatePresence>, document.body);
}
