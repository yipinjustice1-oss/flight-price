const src = new URLSearchParams(location.search).get("src") || "../dist/index.html", o = document.getElementById("o");
const say = (...t) => { o.textContent += t.join(" ") + "\n"; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const p = new URLSearchParams(location.search), SIZES = [[320, 640, ""], [360, 740, ""], [412, 860, ""], [412, 860, "?still=1"], [620, 800, ""], [621, 800, ""], [820, 900, ""], [1280, 800, ""]].slice(+(p.get("from") || 0), +(p.get("to") || 8));
async function one([W, H, q]) {
  const f = document.createElement("iframe");
  f.style.cssText = `width:${W}px;height:${H}px`;
  const errors = [], lines = [];
  f.src = src + q;
  document.body.append(f);
  await new Promise((r) => { f.onload = r; });
  const w = f.contentWindow, d = w.document;
  w.addEventListener("error", (e) => errors.push(e.message));
  await wait(3500);
  const bar = d.querySelector(".bar").getBoundingClientRect(), links = [...d.querySelectorAll(".jump a")];
  const boxes = links.map((a) => a.getBoundingClientRect()), name = d.querySelector(".bar a").getBoundingClientRect();
  const inBar = boxes.every((b) => b.top >= 0 && b.bottom <= bar.bottom + 0.5 && b.left >= 0 && b.right <= d.documentElement.clientWidth + 0.5);
  const clash = boxes.some((b, i) => (i && b.left < boxes[i - 1].right - 0.5) || (name.width && b.left < name.right));
  let ok = inBar && !clash && d.documentElement.scrollWidth <= W;
  for (const id of [3, 1, 4, 2, 0]) {
    links[id].click();
    let last = -1, still = 0;
    for (let i = 0; i < 60 && still < 6; i++) { await wait(80); still = w.scrollY === last ? still + 1 : 0; last = w.scrollY; }
    await wait(900);
    const s = d.querySelector(links[id].getAttribute("href")), h = s.querySelector("h1, h2"), b = h.getBoundingClientRect(), on = d.querySelector(".jump [aria-current]")?.textContent;
    const good = b.top >= bar.bottom && b.top <= bar.bottom + 60 && b.bottom < H && on === links[id].textContent && Math.abs(d.querySelector(".bar").getBoundingClientRect().top) < 1;
    ok &&= good;
    lines.push(`${good ? "" : "BAD "}${on} "${h.textContent}" ${Math.round(b.top)}-${Math.round(b.bottom)}`);
  }
  say(ok && !errors.length ? "ok  " : "FAIL", `${W}x${H}${q}`, "| bar to", bar.bottom, "| links in bar:", inBar, "| overlap:", clash, "| name shown:", !!name.width, "| link height", Math.round(boxes[0].height), "| page wide", d.documentElement.scrollWidth, "| errors:", errors.join(";") || "none", "\n     ", lines.join(" | "));
  f.remove();
}
(async () => { for (const s of SIZES) { try { await one(s); } catch (e) { say("FAIL", s.join(), e.message); } } say("finished"); document.title = "Checks done"; })();
