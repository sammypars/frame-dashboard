"use strict";
/* Night and sleep: the screen fades in the evening, goes off, and comes back in the morning (`night` in config.js).
   A tap at night brings it back for a while. The moon button turns it off at any time.
   The sun button sets how bright the page is. 100% is the frame's own brightness.
   Loads right after app.js, so a reload at night doesn't light up the room. */
const Night = (() => {
  const C = CONFIG.night, MIN = 6e4, at = (t) => +t.slice(0, 2) * 60 + +t.slice(3), dim = at(C.dim), off = at(C.off), on = at(C.on);
  /* by = "button" when the moon button turned it off, till = lit until then, hand = brightness picked this evening, day = the morning this belongs to */
  let st = store.get("night", {}), talking = false, dark = null, level = null, letGo, full = Math.min(1, Math.max(.1, store.get("bright", 1))), briTimer;
  /* On the frame, a small app (frame-light) turns the real light off behind the black page. It puts the light back
     if it stops hearing from here, so this repeats. Without the app nothing happens. */
  const onFrame = /Android 6/.test(navigator.userAgent);
  const light = () => { if (onFrame) fetch(`http://127.0.0.1:8737/light?on=${dark ? 0 : 1}&t=${Date.now()}`).catch(() => {}); };
  const now = () => mins(local()), late = (from, m = now()) => m >= from || m < on;
  const morning = () => local(Date.now() - on * MIN).slice(0, 10); /* changes when it's time to wake up */
  const save = (x) => { st = { ...x, day: morning() }; store.set("night", st); };
  /* how bright, 0 to 1, going by the clock, the taps and the slider only */
  function plan() {
    if (st.day !== morning()) st = {}; /* every morning starts fresh */
    const m = now(), fade = !late(dim, m) ? 1 : late(off, m) ? 0 : 1 - (1 - C.lowest) * (m - dim) / (off - dim);
    const lit = st.till > Date.now(); if (!lit && (st.by === "button" || !fade)) return 0;
    if (st.hand && late(dim, m)) return st.hand;
    return full * (lit ? Math.max(fade, C.tapped) : fade);
  }
  /* Mogul's file loads later. If it couldn't load, the screen still has to go dark */
  const ringing = () => { try { return Timer.ringing; } catch (e) { return false; } }, mogul = () => { try { return Mogul; } catch (e) { return null; } };
  function look() {
    /* an answer or a ringing timer lights it too, only for as long as it's up */
    const p = plan(), v = p || (talking || ringing() ? full * C.tapped : 0);
    if (v !== level) { level = v; $("night").style.opacity = 1 - v; if (v) showBri(v); }
    if (!v === dark) return; dark = S.dark = !v; document.body.classList.toggle("dark", dark); light(); clearTimeout(letGo);
    /* the tap that wakes it must not press what's underneath */
    if (dark) $("night").style.pointerEvents = "auto"; else letGo = setTimeout(() => { $("night").style.pointerEvents = "none"; }, 500);
    cams.forEach((c) => c.sync()); if (mogul()) mogul().sync();
  }
  function touch() {
    const lit = st.till > Date.now(); /* more taps keep it on longer */
    if (lit || !plan()) { if (st.by === "button" && !late(dim)) save({}); else save({ by: st.by, hand: lit ? st.hand : 0, till: Date.now() + (st.by === "button" ? C.sleepTapMinutes : C.tapMinutes) * MIN }); }
    look();
  }
  addEventListener("pointerdown", touch, true);
  $("sleep").onclick = () => ask("off");
  /* the slider. In the evening it only counts until the screen goes off, so a dim night doesn't mean a dim morning */
  const bri = $("bri"), slide = bri.querySelector("input");
  function showBri(v) { const n = Math.round(v * 100); slide.value = n; slide.style.setProperty("--v", (n - 10) / .9 + "%"); }
  function briOpen(yes) { clearTimeout(briTimer); bri.classList.toggle("open", yes); if (yes) briTimer = setTimeout(() => briOpen(false), 6000); }
  bri.querySelector("button").onclick = () => briOpen(!bri.classList.contains("open"));
  slide.oninput = () => {
    const v = slide.value / 100; briOpen(true);
    if (late(dim)) save({ ...st, hand: v }); else { full = v; store.set("bright", v); }
    look(); showBri(v);
  };
  setInterval(look, 1000); look(); setInterval(light, 15000);
  /* told to by voice. Off waits until he has finished saying goodnight */
  const ask = (what) => { if (what === "off") { save({ by: "button" }); look(); } else touch(); };
  /* a file that didn't arrive leaves half a page, so try once more. Not more than every 10 minutes */
  addEventListener("load", () => setTimeout(() => {
    if ((mogul() && typeof vTake === "function") || !navigator.onLine || Date.now() - store.get("again", 0) < 10 * MIN) return;
    store.set("again", Date.now()); location.reload();
  }, 20000));
  return { look, touch, ask, talk(yes) { talking = yes; look(); } };
})();
