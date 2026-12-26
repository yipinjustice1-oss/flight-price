import { useState, type ReactNode } from "react";

/* Two copies side by side, moved by half their width for ever. The button is there because
   anything that moves by itself for more than five seconds needs a way to stop it. */
export function Marquee({ children, label }: { children: ReactNode; label: string }) {
  const [stopped, stop] = useState(false);
  return (
    <div className="marquee" data-stopped={stopped}>
      <div className="marquee-view" role="group" aria-label={label}>
        <div className="marquee-track">
          <ul>{children}</ul>
          <ul aria-hidden="true">{children}</ul>
        </div>
      </div>
      <button type="button" className="marquee-stop" onClick={() => stop(!stopped)} aria-label={stopped ? "Move the prices" : "Stop the prices moving"}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">{stopped ? <path d="M6 3.5v13l10-6.5z" fill="currentColor" /> : <path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" fill="currentColor" />}</svg>
      </button>
    </div>
  );
}
