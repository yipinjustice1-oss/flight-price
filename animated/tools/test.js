const p = new URLSearchParams(location.search), W = +(p.get("w") || 400), H = +(p.get("h") || 800), Q = p.get("q") || "";
const o = document.getElementById("o"), errors = [];
const say = (ok, ...t) => { o.textContent += (ok === true ? "ok   " : ok === false ? "FAIL " : "     ") + t.join(" ") + "\n"; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* Slow test browsers draw few frames a second, so wait for the end state and say how long it took. */
const until = async (ok, max = 8000) => { const t = performance.now(); while (!ok()) { if (performance.now() - t > max) return -1; await wait(50); } return Math.round(performance.now() - t); };
const frames = (w) => new Promise((r) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 1000 ? w.requestAnimationFrame(f) : r(n); }; w.requestAnimationFrame(f); });
const f = document.createElement("iframe");
f.style.width = W + "px";
f.style.height = H + "px";
document.body.append(f);

/* A pretend graphics card: accepts everything, draws nothing. It lets the room's code run where there's no 3D. */
const CONST = { VERSION: 7938, SHADING_LANGUAGE_VERSION: 35724, SCISSOR_BOX: 3088, VIEWPORT: 2978, ACTIVE_UNIFORMS: 35718, ACTIVE_ATTRIBUTES: 35721, FRAMEBUFFER_COMPLETE: 36053 };
const CALLS = {
  getParameter: (v) => (v === 7938 ? "WebGL 2.0" : v === 35724 ? "WebGL GLSL ES 3.00" : v === 3088 || v === 2978 ? new Int32Array([0, 0, 600, 400]) : 16),
  getExtension: () => null, getSupportedExtensions: () => [], getContextAttributes: () => ({}),
  getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
  getProgramParameter: (_, v) => (v === 35718 || v === 35721 ? 0 : true), getShaderParameter: () => true,
  getProgramInfoLog: () => "", getShaderInfoLog: () => "", checkFramebufferStatus: () => 36053, isContextLost: () => false, getError: () => 0,
};
const fake = (canvas) => new Proxy({ canvas, drawingBufferWidth: 600, drawingBufferHeight: 400 }, {
  get(t, k) {
    if (k in t) return t[k];
    if (typeof k === "symbol") return undefined;
    if (k === k.toUpperCase()) return CONST[k] ?? 1;
    return CALLS[k] || (() => ({}));
  },
});
let hooked = null;
function hook() {
  const w = f.contentWindow;
  if (!w || w === hooked || w.location.href === "about:blank") return;
  hooked = w;
  w.addEventListener("error", (e) => errors.push(e.message));
  w.addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));
  const old = w.console.error, get = w.HTMLCanvasElement.prototype.getContext;
  w.console.error = (...a) => { errors.push(a.join(" ").slice(0, 200)); old.apply(w.console, a); };
  w.HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? fake(this) : get.call(this, k, ...a); };
}
const early = setInterval(hook, 1);

async function run() {
  await wait(4500);
  const w = f.contentWindow, d = w.document, $ = (s) => d.querySelector(s), $$ = (s) => [...d.querySelectorAll(s)];
  const btn = (t, r = "button") => $$(r).find((b) => b.textContent.trim() === t), txt = (s) => $(s)?.textContent.trim();
  const go = async (y, ms = 900) => { w.scrollTo({ top: y, behavior: "instant" }); await wait(ms); };
  const top = (s) => $(s).getBoundingClientRect().top + w.scrollY, box = (s) => $(s).getBoundingClientRect();
  const shift = (el) => new w.DOMMatrix(w.getComputedStyle(el).transform);
  const phone = W <= 820, still = Q.includes("still");
  say(null, `${W}x${H} ${Q}`, "frames a second:", await frames(w));
  say(d.documentElement.scrollWidth <= W, "no sideways scroll; page is", d.documentElement.scrollHeight, "tall");
  say($$("#map .pin").length === 27, "pins", $$("#map .pin").length, "| street pictures", $$("#map img.leaflet-tile-loaded, #map img.leaflet-image-layer").length);
  if (phone) say(box("#map").bottom <= H, "map ends at", Math.round(box("#map").bottom), "of", H, "on the first screen");

  btn("St Marks").click(); await wait(700);
  say(txt("h1") === "Around St Marks." && /St Marks/.test(txt(".nearby h2")), "St Marks:", txt("h1"), "|", txt(".sticker"), "|", $(".place-list li button").firstChild.textContent);
  btn("Whole area").click(); await wait(500);
  say(txt("h1") === "Around Leeds.", "whole area:", txt("h1"));
  btn("Lupton").click(); btn("Groceries").click(); await wait(500);
  say($$("#map .pin").length === 11, "groceries only, pins", $$("#map .pin").length);
  btn("All").click(); await wait(300);
  $(".place-list button").click(); await wait(900);
  say(!!$(".leaflet-popup .go"), "place opens:", txt(".leaflet-popup strong"), "|", $(".leaflet-popup .go")?.href.slice(0, 60));
  if (phone) {
    const b = $$(".nearby .more")[0], n = () => $$(".place-list li").filter((l) => l.offsetHeight).length, a = n();
    b.click(); await wait(200);
    say(a === 5 && n() === 26, "show all places:", a, "to", n());
    b.click();
  }

  const track = () => shift($(".marquee-track")).m41, t0 = track();
  await wait(500);
  const t1 = track();
  say(still ? t0 === t1 : t0 !== t1, "price strip moved", Math.round(t0 - t1), "px in half a second");
  if (!still) {
    $(".marquee-stop").click();
    let last = track(), same = performance.now();
    const ms = await until(() => { const x = track(); if (x !== last) { last = x; same = performance.now(); } return performance.now() - same > 600; });
    say(ms >= 0, "stop button stops it, still after ms:", ms - 600);
  }

  await go(top("#room"), 1800);
  const ready = await until(() => $(".stage").classList.contains("ready"));
  say(ready >= 0, "room starts (pretend graphics card), ms:", ready);
  const spot = (i) => Math.round(shift($(`.spot[aria-label="${i}"]`)).m41);
  const note = () => $$(".beat").map((b, i) => [i, +w.getComputedStyle(b).opacity]).filter((x) => x[1] > 0.5).map((x) => x[0]).join("");
  const from = phone ? top(".beats") - H * 0.6 : top(".story-pin") - 56, len = phone ? $(".beats").offsetHeight : H * 3, seen = [];
  for (let i = 0; i <= 8; i++) {
    await go(from + (len * i) / 8, 1500);
    seen.push(spot("Bed") + (phone ? "" : "/" + note()));
    if (i === 4) say(null, "half way: stage top", Math.round(box(".stage").top), "| pinned:", !!$(".pin-spacer"));
  }
  say(still ? new Set(seen).size === 1 : new Set(seen).size > 5, `bed marker x${phone ? "" : "/note showing"} as you scroll:`, seen.join(" "));

  await go(top(".story > .chips") - H * 0.6);
  const took = [];
  for (const n of ["Bed", "Wardrobe", "Desk", "Shelves", "Noticeboard", "Bathroom", "Kitchen", "Window"]) {
    btn(n, ".story > .chips button").click();
    const inPlace = () => { const r = $(".sheet")?.getBoundingClientRect(); return r && txt(".sheet h3") && r.bottom <= H + 1 && r.top >= 0; };
    const ms = await until(inPlace);
    if (ms < 0) say(false, n, "sheet never settled"); else took.push(ms);
    await wait(300);
  }
  say(txt(".sheet h3") === "Window", "eight shopping sheets open, last:", txt(".sheet h3"), "| ms each:", took.join(" "));
  btn("Bed", ".story > .chips button").click(); await wait(900);
  say(null, "bed at Lupton:", txt(".sheet > p"), "| links", $$(".sheet a").length, "| sheet", Math.round(box(".sheet").top), "to", Math.round(box(".sheet").bottom), "| stage bottom", Math.round(box(".stage").bottom));
  $(".sheet-close").click();
  const shut = await until(() => !$(".sheet"));
  say(shut >= 0, "sheet closes, ms:", shut);
  btn("St Marks", "#room .seg button").click(); await wait(500);
  btn("Bed", ".story > .chips button").click(); await wait(700);
  say(/small double/.test(txt(".sheet > p")), "bed at St Marks:", txt(".sheet > p"));
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  const esc = await until(() => !$(".sheet"));
  say(esc >= 0, "Escape closes it, ms:", esc);

  const set = (el, v) => {
    const input = el.tagName === "INPUT";
    Object.getOwnPropertyDescriptor(input ? w.HTMLInputElement.prototype : w.HTMLSelectElement.prototype, "value").set.call(el, v);
    el.dispatchEvent(new w.Event(input ? "input" : "change", { bubbles: true }));
  };
  const out = () => txt(".fx-result .sr-only");
  const shown = () => $$(".fx-result .odo-row > span").map((s) => (s.className === "odo-sign" ? s.textContent : Math.round(-shift(s.firstChild).m42 / s.offsetHeight))).join("");
  await go(top("#converter"));
  say(/^S\$1[67]\.\d\d$/.test(out()) && shown() === out(), "£10 is", out(), "| digits show", shown(), "|", txt("#converter .lede"));
  set($("#fxAmount"), "1234567.89"); await wait(1500);
  const end = box(".fx-result .odo-row").right, next = box("#fxTo").left;
  say(shown() === out() && end <= next, "£1,234,567.89 is", out(), "| digits show", shown(), "| ends", Math.round(end), "before", Math.round(next));
  $(".fx-swap").click(); await wait(1300);
  say($("#fxFrom").value === "SGD" && $("#fxTo").value === "GBP" && shown() === out(), "swap:", $("#fxFrom").value, "to", $("#fxTo").value, out());
  set($("#fxAmount"), "abc"); await wait(200);
  say(out() === "–", "letters give", out());
  set($("#fxTo"), "SGD"); await wait(100);
  say($("#fxFrom").value === "GBP", "picking the same currency swaps sides");

  await go(top("#trains"), 1600);
  say($$(".bests dt").length === 2, $$(".bests div").map((x) => [x.querySelector("dt"), x.querySelector(".sr-only"), x.querySelector("small")].map((e) => e.textContent).join(" ")).join(" | "));
  say($$(".bests .odo-row").every((x) => x.getBoundingClientRect().right <= x.closest("div").getBoundingClientRect().right + 1), "prices fit their boxes");
  $$("#trains .more")[0].click(); await wait(400);
  say($$("tbody tr").length === 21, "all options", $$("tbody tr").length);
  btn("Train", "#trains .seg button").click(); await wait(300);
  say($$("tbody tr").length === 6, "trains only", $$("tbody tr").length);

  for (const y of [top("#trains"), top("#links"), top("#links") + H * 0.7, d.documentElement.scrollHeight]) await go(y, 1500);
  const hidden = $$("[data-rise]").filter((x) => +w.getComputedStyle(x).opacity < 0.99).length;
  say(hidden === 0, "nothing left hidden after scrolling:", hidden, "of", $$("[data-rise]").length);
  say($$("#links .link-group a").length === 13, "links", $$("#links .link-group a").length);
  const small = $$("button, select, .jump a, .btn").filter((x) => x.offsetWidth && !x.closest(".leaflet-container") && x.offsetHeight < 40).map((x) => x.textContent.trim().slice(0, 20) + " " + x.offsetHeight);
  say(small.length === 0, "touch targets under 40px:", small.join(", ") || "none");
  say(d.documentElement.scrollWidth <= W, "still no sideways scroll");
}
f.onload = async () => {
  hook();
  clearInterval(early);
  try { await run(); } catch (e) { say(false, "stopped:", e.stack); }
  say(errors.length === 0, "errors:", errors.join(" ; ") || "none");
  document.title = "Checks done";
};
f.src = (p.get("src") || (p.get("page") ? "../dist-page/index.html" : "../dist/index.html")) + Q;
