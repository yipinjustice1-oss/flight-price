import { useState } from "react";
import { TextReveal } from "../motion/TextReveal";
import { RiseGroup } from "../motion/RiseGroup";
import { OdometerNumber } from "../motion/OdometerNumber";
import { Segmented } from "../Segmented";
import { convert, money, type Fx } from "../../lib/fx";
import { MODE_NAMES, cheapest, modesOf, peopleText, savedSearches, type Journey, type Mode, type TrainData } from "../../lib/trains";
import { fmtDay, fmtDuration, fmtStamp, fmtTime, isoDate, parseLocal } from "../../lib/format";

const ROWS = 6;
const RUN = "https://github.com/yipinjustice1-oss/flight-price/actions/workflows/check-trains.yml";
const safe = (link?: string) => (/^https:\/\/([a-z0-9-]+\.)*omio\.(com|co\.uk)\//.test(link || "") ? link : undefined);

export function Trains({ data, failed, fx }: { data: TrainData | null; failed: boolean; fx: Fx }) {
  const [key, setKey] = useState(""), [mode, setMode] = useState<Mode | "all">("all"), [all, setAll] = useState(false);
  const saved = savedSearches(data), s = data?.searches?.[key] ?? saved[0]?.[1];
  const sgd = (gbp: number) => (fx.quote ? money(convert(fx.quote, gbp, "GBP", "SGD"), "SGD") : "–");
  const modes = s ? modesOf(s) : [], active = mode !== "all" && modes.includes(mode) ? mode : "all";
  const list = s ? s.journeys.filter((j) => active === "all" || j.mode === active).sort((a, b) => a.price - b.price || a.depTime.localeCompare(b.depTime)) : [];
  const shown = all ? list : list.slice(0, ROWS), run = data?.lastRun;

  const move = (m: Mode) => {
    const best = cheapest(s!, m), past = (s!.checks || []).slice(0, -1).map((c) => c.best[m]).filter((v): v is number => typeof v === "number");
    const diff = past.length ? best - past[past.length - 1] : 0;
    return Math.abs(diff) >= 0.01 ? `${diff < 0 ? "down" : "up"} ${money(Math.abs(diff), "GBP")} since the last lookup` : fx.quote ? `about ${sgd(best)}` : "";
  };
  /* On many routes the lookup only returns trains around one time of day, so say which ones this covers. */
  const span = (m: Mode) => {
    if (m !== "train") return "";
    const times = s!.journeys.filter((j) => j.mode === m).map((j) => j.depTime).sort(), first = parseLocal(times[0]), last = parseLocal(times[times.length - 1]);
    return first && last ? `, leaving ${fmtTime(first)} to ${fmtTime(last)}` : "";
  };
  const row = (j: Journey, i: number) => {
    const dep = parseLocal(j.depTime), arr = parseLocal(j.arrTime), name = j.company || MODE_NAMES[j.mode], link = safe(j.link);
    const next = dep && arr && isoDate(arr) !== isoDate(dep) ? ` ${fmtDay(arr)}` : "";
    return (
      <tr key={`${j.depTime}${j.arrTime}${j.arrStation}${i}`} data-rise>
        <td>{link ? <a href={link} target="_blank" rel="noopener noreferrer">{name}</a> : <b>{name}</b>}<small>{MODE_NAMES[j.mode]}{j.nearby ? ", nearby stop" : ""}</small></td>
        <td><b>{dep ? fmtTime(dep) : "–"}</b><small>{j.depStation}</small></td>
        <td><b>{arr ? fmtTime(arr) : "–"}{next}</b><small>{j.arrStation}</small></td>
        <td>{fmtDuration(j.durationMin) || "–"}<small>{j.changes ? `${j.changes} change${j.changes > 1 ? "s" : ""}` : "Direct"}{j.ticketsLeft ? `, ${j.ticketsLeft} left` : ""}</small></td>
        <td className="num"><b>{money(j.price, "GBP")}</b></td>
        <td className="num">{sgd(j.price)}</td>
      </tr>
    );
  };

  return (
    <section id="trains" className="block" aria-labelledby="h-trains">
      <div className="block-head"><TextReveal id="h-trains" className="title" text="Train and coach prices." /><p className="lede">One-way prices for the routes and dates you've looked up.</p></div>
      <div className="train-bar">
        {s && <select className="field" id="trainPick" aria-label="Saved lookup" value={saved.find(([, v]) => v === s)?.[0]} onChange={(e) => setKey(e.target.value)}>{saved.map(([k, v]) => <option key={k} value={k}>{`${v.from} to ${v.to}, ${fmtDay(parseLocal(v.date)!)}${v.earliest ? ` from ${v.earliest}` : ""}`}</option>)}</select>}
        {s && <Segmented<Mode | "all"> label="Way to travel" value={active} options={[["all", "All"], ...modes.map((m) => [m, MODE_NAMES[m]] as [Mode, string])]} onChange={(m: Mode | "all") => setMode(m)} />}
        <a className="btn" href={RUN} target="_blank" rel="noopener noreferrer">Look up a route</a>
      </div>
      {run?.status === "error" && <p className="notice">The last lookup didn't work. {String(run.message || "").replace(/\.+$/, "")}.</p>}
      {s ? (
        <>
          <dl className="bests">{modes.map((m) => <div key={m}><dt>Cheapest {MODE_NAMES[m].toLowerCase()}{span(m)}</dt><dd><OdometerNumber value={money(cheapest(s, m), "GBP")} roll /><small>{move(m)}</small></dd></div>)}</dl>
          <RiseGroup when={`${key}${active}${all}`}>
            <table>
              <thead><tr><th scope="col">Travel with</th><th scope="col">Leaves</th><th scope="col">Arrives</th><th scope="col">Journey</th><th scope="col" className="num">Price</th><th scope="col" className="num">In SGD</th></tr></thead>
              <tbody>{shown.map(row)}</tbody>
            </table>
          </RiseGroup>
          {list.length > ROWS && <button type="button" className="more" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${list.length} options`}</button>}
          <p className="footnote">Checked {fmtStamp(s.fetchedAt)} for {peopleText(s.people)}, one way, total price. No railcard is applied.{modes.includes("train") && " Only trains around one time of day are listed: for later ones, look up the route again with an earliest departure."}</p>
        </>
      ) : <p className="footnote">{failed ? "Saved lookups couldn't be loaded." : data ? "No lookups saved yet. Press the button, choose Run workflow, then pick the two places and the date. Prices show here about a minute later." : "Loading saved lookups…"}</p>}
    </section>
  );
}
