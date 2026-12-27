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

async function runRoom() {
  await wait(4500);
  const w = f.contentWindow, d = w.document, $ = (s) => d.querySelector(s), $$ = (s) => [...d.querySelectorAll(s)];
  const go = async (y, ms = 700) => { w.scrollTo({ top: y, behavior: "instant" }); await wait(ms); };
  const box = (s) => $(s).getBoundingClientRect(), top = (s) => box(s).top + w.scrollY, txt = (s) => $(s)?.textContent.trim();
  const btn = (t, r) => $$(r).find((b) => b.textContent.trim() === t), bar = box(".bar").height;
  const settled = async () => { let a = NaN, n = 0; while (n < 6) { await wait(100); const y = w.scrollY; n = y === a ? n + 1 : 0; a = y; } };
  say(null, `${W}x${H} ${Q}`, "page", d.documentElement.scrollHeight);
  const start = top(".stage") - H * 0.5; await go(start, 2500);
  say(!!$(".stage.ready"), "room loaded, markers", $$(".spot").length);
  say(!$(".pin-spacer"), "no pin");
  const y0 = w.scrollY, s0 = box(".stage").top, mk = $(".spot").style.transform, off = [];
  for (let i = 1; i <= 8; i++) { await go(y0 + i * H * 0.2, 250); off.push(Math.round(box(".stage").top - (s0 - (w.scrollY - y0)))); }
  say(off.every((x) => Math.abs(x) <= 1), "room moves exactly with the page, drift px:", off.join(" "));
  say(box(".stage").bottom < bar, "room is off screen after", Math.round(w.scrollY - y0), "px; section height", Math.round(box("#room").height));
  await go(start, 900);
  say($(".spot").style.transform === mk, "scrolling leaves the room's angle alone");
  const names = ["Bed", "Wardrobe", "Desk", "Shelves", "Noticeboard", "Bathroom", "Kitchen", "Window"];
  for (const hall of ["Lupton", "St Marks"]) {
    btn(hall, "#room .seg button").click(); await wait(500);
    const bad = [];
    for (const n of names) {
      await go(top(".story > .chips") - H * 0.6, 300);
      btn(n, ".story > .chips button").click();
      const ms = await until(() => { const r = $(".sheet")?.getBoundingClientRect(); return r && r.bottom <= H + 1 && r.top >= 0; });
      await settled();
      const s = box(".stage"), p = $(".sheet") ? box(".sheet") : { top: -1, bottom: -1 };
      const clear = W > 820 ? s.bottom > bar + 100 : s.top >= bar - 2 && s.bottom <= p.top + 4;
      if (ms < 0 || !clear) bad.push(`${n} ms${ms} stage ${Math.round(s.top)}-${Math.round(s.bottom)} sheet ${Math.round(p.top)}-${Math.round(p.bottom)}`);
      $(".sheet-close")?.click(); await until(() => !$(".sheet"));
    }
    say(!bad.length, hall, "8 pop-ups open and close, room in view", bad.join("; "));
  }
  /* From the notes, from a marker, and by scrolling away. */
  await go(top(".beats")); const b = $$(".beat .btn");
  b[0].click(); await until(() => $(".sheet")); await settled();
  say(b.length === 3 && !!$(".sheet"), "note button:", txt(".sheet h3"), "stage", Math.round(box(".stage").top), "to", Math.round(box(".stage").bottom));
  await go(top("#trains"), 500); const ms = await until(() => !$(".sheet"));
  say(ms >= 0, "pop-up closes when you scroll away, ms", ms);
  await go(start); const sp = $$(".spot").find((x) => !x.classList.contains("off")); sp.click(); await until(() => $(".sheet")); await settled();
  say(!!$(".sheet"), "marker opens", txt(".sheet h3"), "stage", Math.round(box(".stage").top), "to", Math.round(box(".stage").bottom));
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); say((await until(() => !$(".sheet"))) >= 0, "Escape closes it");
  await wait(1500); let m0 = $(".spot").style.transform;
  $$(".turns button")[1].click(); await wait(1500); say($(".spot").style.transform !== m0, "arrow turns the room");
  m0 = $(".spot").style.transform; const c = $(".stage canvas"), r = box(".stage canvas");
  const ev = (t, x) => c.dispatchEvent(new w.PointerEvent(t, { pointerId: 1, isPrimary: true, bubbles: true, pointerType: "touch", clientX: x, clientY: r.top + 100 }));
  c.setPointerCapture = () => {}; ev("pointerdown", 100); ev("pointermove", 130); ev("pointermove", 190); ev("pointerup", 190); await wait(1500);
  say($(".spot").style.transform !== m0 && !$(".sheet"), "sideways swipe turns the room, opens nothing");
  say(w.getComputedStyle(c).touchAction === "pan-y pinch-zoom", "up and down swipes belong to the page:", w.getComputedStyle(c).touchAction);
  say(d.documentElement.scrollWidth <= W, "no sideways scroll");
  say(!errors.length, "errors:", errors.slice(0, 4).join(" | ") || "none");
  await go(top(".stage") - bar - 30); document.title = "Checks done";
}
f.src = "../../index.html" + Q;
runRoom().catch((e) => { say(false, "stopped:", e.stack); document.title = "Checks done"; });
