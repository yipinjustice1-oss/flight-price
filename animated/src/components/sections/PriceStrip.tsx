import type { ReactNode } from "react";
import { Marquee } from "../motion/Marquee";
import { convert, money, type Fx } from "../../lib/fx";
import { cheapest, modesOf, savedSearches, MODE_NAMES, type TrainData } from "../../lib/trains";
import { distanceText, fmtDay, hallById, metres, parseLocal } from "../../lib/format";
import { PLACES } from "../../lib/places";
import type { Hall } from "../../lib/room-items";

/* Real prices from further down the page, never made-up ones. */
export function PriceStrip({ hall, fx, trains }: { hall: Hall; fx: Fx; trains: TrainData | null }) {
  const at = hallById(hall).at, near = PLACES.filter((p) => p.type === "shop").sort((a, b) => metres(at, a.at) - metres(at, b.at))[0];
  const items: [string, ReactNode][] = [];
  const next = savedSearches(trains)[0]?.[1];
  if (next) modesOf(next).forEach((m) => items.push([`${next.to} by ${MODE_NAMES[m].toLowerCase()}, ${fmtDay(parseLocal(next.date)!).slice(4)}`, money(cheapest(next, m), "GBP")]));
  if (fx.quote) items.push(["One pound", `S$${convert(fx.quote, 1, "GBP", "SGD").toFixed(2)}`]);
  items.push([near.name, distanceText(metres(at, near.at))], ["Single bedding set", "£15.40"], ["Pans and utensils", "£14.50"], ["Railcard", "⅓ off trains"]);
  return (
    <section className="strip" aria-label="Prices at a glance">
      <Marquee label="Prices at a glance">{items.map(([name, price]) => <li key={name}>{name}<b>{price}</b></li>)}</Marquee>
      <p className="footnote gutter">Fares are the cheapest seen on 24 Dec, Dunelm prices were read on 25 Dec.</p>
    </section>
  );
}
