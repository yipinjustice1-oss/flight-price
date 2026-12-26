import { useState, type CSSProperties } from "react";
import { TextReveal } from "../motion/TextReveal";
import { RiseGroup } from "../motion/RiseGroup";
import { OdometerNumber } from "../motion/OdometerNumber";
import { CURRENCIES, convert, money, type Code, type Fx } from "../../lib/fx";
import { fmtDay, fmtStamp, parseLocal } from "../../lib/format";

const CODES = Object.keys(CURRENCIES) as Code[];

export function Money({ fx }: { fx: Fx }) {
  const [text, setText] = useState("10"), [pair, setPair] = useState<[Code, Code]>(["GBP", "SGD"]);
  const [from, to] = pair, q = fx.quote, amount = Number(text.replace(/[,\s]/g, ""));
  const result = q && text.trim() && Number.isFinite(amount) && amount >= 0 ? money(convert(q, amount, from, to), to) : "–";
  /* Picking the currency already on the other side swaps the two. */
  const pick = (side: 0 | 1) => (code: Code) => setPair(side ? (code === from ? [to, from] : [from, code]) : code === to ? [to, from] : [code, to]);
  const select = (label: string, value: Code, set: (c: Code) => void, id: string) => (
    <select id={id} className="field" aria-label={label} value={value} onChange={(e) => set(e.target.value as Code)}>{CODES.map((c) => <option key={c}>{c}</option>)}</select>
  );
  const note = !q ? (fx.failed ? "Exchange rates couldn't be loaded. Reload the page to try again." : "Loading today's rates…")
    : `${CURRENCIES[from].sign}1 is about ${CURRENCIES[to].sign}${convert(q, 1, from, to).toFixed(4)}. ${fx.saved ? "Today's rate couldn't be loaded, so this is the last one saved, from" : "Rate from"} ${q.date.length > 10 ? fmtStamp(q.date) : fmtDay(parseLocal(q.date)!)}.`;
  return (
    <section id="converter" className="block" aria-labelledby="h-converter">
      <div className="block-head"><TextReveal id="h-converter" className="title" text="What is that in real money?" /><p className="lede">{note}</p></div>
      <div className="fx">
        <div className="fx-side">
          <label htmlFor="fxAmount">You have</label>
          <div className="fx-line"><input id="fxAmount" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />{select("Convert from", from, pick(0), "fxFrom")}</div>
        </div>
        <button type="button" className="fx-swap" aria-label="Swap currencies" onClick={() => setPair([to, from])}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" /></svg></button>
        <div className="fx-side fx-out">
          <label htmlFor="fxTo">You get about</label>
          <div className="fx-line"><div className="fx-result" style={{ "--n": Math.max(result.length, 6) } as CSSProperties}><OdometerNumber value={result} live /></div>{select("Convert to", to, pick(1), "fxTo")}</div>
        </div>
      </div>
      {q && <RiseGroup><dl className="quick">{[5, 10, 20, 50, 100, 500].map((n) => <div key={n} data-rise><dt>{CURRENCIES[from].sign}{n}</dt><dd>{money(convert(q, n, from, to), to)}</dd></div>)}</dl></RiseGroup>}
      <p className="footnote">Your card or money changer will charge a little more than this rate.</p>
    </section>
  );
}
