"use strict";
/* The real weather behind every page: sun, moon and stars, clouds, fog, rain, snow and lightning. It follows the same
   forecast as the words on Home (CONFIG.homeCity), so the two always agree. The scene is drawn once and holds still, which
   costs the frame nothing. Only raindrops and snowflakes move, a few at a time, and never over a webcam. */
const Sky = (() => {
  const back = $("sky"), fall = $("skyfall"), HOUR = 36e5;
  const ask = DEMO ? new URLSearchParams(location.search) : new Map(); /* to see one: ?demo&sky=61, and &skynight for after dark */
  const rnd = (i, k) => { const v = Math.sin((i + 1) * k) * 9999; return v - Math.floor(v); };
  /* he can be told to get rid of the snow. Then it stays gone for the rest of the day, even if it is still snowing outside */
  const cleared = () => store.get("noSnow", "") === today(), dry = (w) => (cleared() && (w.kind === "snow" || w.lying) ? { ...w, kind: w.kind === "snow" ? "cloud" : w.kind, lying: false } : w);
  let now = { kind: "", day: true, heavy: 1, storm: false, lying: false }, still = false, drawn = "", falling = "";

  /* ---------- what it is doing outside ---------- */
  function read() {
    const w = S.wx[CONFIG.homeCity], none = { kind: "", day: true, heavy: 1, storm: false, lying: false };
    if (ask.get("sky")) { const c = +ask.get("sky"); return { ...sort(c), day: !ask.has("skynight"), lying: kind(c)[0] === "snow" }; }
    if (!CONFIG.sky || !w) return none;
    /* if the internet has been out for a while, the forecast for this hour is a better guess than the last report */
    const h = w.hourly, i = h.time.findIndex((t) => t.startsWith(local().slice(0, 13))), old = Date.now() - w.at > 1.5 * HOUR; if (i < 0) return none;
    const d = Math.max(0, w.daily.time.indexOf(today())), t = local(), code = old ? h.weather_code[i] : w.current.weather_code; if (code == null) return none;
    /* snow stays on the ground for some hours after it stops, while it's cold enough */
    const lately = h.weather_code.slice(Math.max(0, i - 8), i).some((c) => kind(c)[0] === "snow"), cold = (old ? h.temperature_2m[i] : w.current.temperature_2m) <= 35;
    return { ...sort(code), day: old ? t >= w.daily.sunrise[d] && t < w.daily.sunset[d] : !!w.current.is_day, lying: kind(code)[0] === "snow" || (lately && cold) };
  }
  const sort = (c) => ({ kind: kind(c)[0], storm: c >= 95, heavy: [51, 53, 56, 61, 66, 71, 77, 80, 85].includes(c) ? .6 : [65, 67, 75, 82, 86, 95, 96, 99].includes(c) ? 1.25 : 1 });

  /* ---------- the scene ---------- */
  const cloud = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M50 160a50 50 0 0 1 4-100a84 84 0 0 1 156-14a62 62 0 0 1 98 44a36 36 0 0 1-4 70z" fill="${fill}"/>`;
  const ring = (x, y, a, b, w) => `<g stroke="#FFB27A" stroke-width="${w}" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const c = Math.cos(i * Math.PI / 6), s = Math.sin(i * Math.PI / 6), e = i % 2 ? b - (b - a) * .45 : b; return `<path d="M${(x + a * c).toFixed(1)} ${(y + a * s).toFixed(1)}L${(x + e * c).toFixed(1)} ${(y + e * s).toFixed(1)}"/>`; }).join("")}</g>`;
  const glow = (x, y, r, c, o) => `<radialGradient id="skg" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#skg)"/>`;
  /* clear of the small words, where a star looks like a period */
  const stars = (main, small) => Array.from({ length: main ? 34 : 16 }, (_, i) => `<circle cx="${Math.round(rnd(i, 7.3) * (main ? 785 : 1280))}" cy="${Math.round(rnd(i, 3.9) * (main ? 325 : 28))}" r="${(.8 + rnd(i, 5.1) * 1.3).toFixed(1)}" opacity="${(.25 + rnd(i, 2.7) * .5).toFixed(2)}"/>`).filter((_, i) => !(small && rnd(i, 7.3) * 785 > 480 && rnd(i, 3.9) * 325 > 90)).join("");
  const streaks = (n) => `<path d="${Array.from({ length: n }, (_, i) => { const x = Math.round(rnd(i, 7.7) * 1300), y = Math.round(150 + rnd(i, 4.3) * 560), l = 16 + Math.round(rnd(i, 2.3) * 16); return `M${x} ${y}l${(-l / 14).toFixed(1)} ${l}`; }).join("")}" stroke="#8FD6F2" stroke-width="2" stroke-linecap="round" opacity=".17"/>`;
  const specks = () => `<g fill="#EAF2F5" opacity=".3">${Array.from({ length: 40 }, (_, i) => `<circle cx="${Math.round(rnd(i, 7.7) * 1280)}" cy="${Math.round(150 + rnd(i, 4.3) * 600)}" r="${(1.5 + rnd(i, 2.3) * 2.5).toFixed(1)}"/>`).join("")}</g>`;
  const puddle = (x, w) => `<ellipse cx="${x}" cy="791" rx="${w}" ry="7" fill="#24475A"/><ellipse cx="${x - w * .2}" cy="789" rx="${w * .5}" ry="2.500" fill="#4F8199"/>`;
  const TOP = { sun: "#16303F", part: "#152B39", cloud: "#121D26", fog: "#141E26", rain: "#0F1C28", snow: "#15222D" };
  /* main = Home, which has room for it beside the clock. Other pages are full of words, so there it is faint and up in the corner */
  function scene(main, small) {
    const { kind: k, day, heavy, storm } = now, grey = k !== "sun" && k !== "part", C = day ? ["#172631", "#1D303D", "#4A6679"] : ["#121D26", "#17252F", "#31475A"];
    const [x, y, s] = main ? [646, k === "part" ? 112 : 140, 1] : [1190, 8, 1.9];
    const light = grey ? "" : day ? glow(x, y, 330 * s, "#FFB27A", .2) + `<g${main ? "" : ' opacity=".3"'}><circle cx="${x}" cy="${y}" r="${52 * s}" fill="#FFCF8F"/>${ring(x, y, 70 * s, 92 * s, 7 * s)}</g>`
      : `<g fill="#EAF2F5">${stars(main, small)}</g>` + glow(x, y, 240 * s, "#8FD6F2", .12) + `<path${main ? "" : ' opacity=".3"'} transform="translate(${x} ${y}) scale(${s})" d="M12-56a57 57 0 1 0 46 76a48 48 0 0 1-46-76z" fill="#EAF2F5"/>`;
    const far = grey ? cloud(-70, -50, 1.25, C[0]) + cloud(250, -70, 1.5, C[0]) + cloud(860, -60, 1.35, C[0]) + cloud(90, -74, .9, C[1]) + cloud(1040, -70, .9, C[1]) : "";
    const near = k === "fog" && main ? cloud(540, 14, .62, C[2]) : k === "part" ? (main ? cloud(590, 100, .56, C[2]) : cloud(1010, 20, .8, C[1])) : grey && k !== "fog" ? (main ? cloud(520, 34, .74, C[2]) + cloud(664, 8, .4, C[1]) : cloud(520, -50, .9, C[1])) : "";
    const mist = k === "fog" ? `<g stroke="#9DB2BF" stroke-linecap="round" stroke-width="16">${Array.from({ length: 4 }, (_, i) => `<path opacity="${main ? .42 : .1}" d="M${[566, 590, 552, 604][i]} ${146 + i * 32}H${[742, 766, 716, 752][i]}"/>`).join("")}</g>` : "", fog = k === "fog" ? `<g stroke="#9DB2BF" stroke-linecap="round" stroke-width="16">${Array.from({ length: 9 }, (_, i) => `<path opacity=".07" stroke-width="30" d="M${-40 + rnd(i, 5.3) * 420} ${70 + i * 82}h${420 + rnd(i, 6.1) * 620}"/>`).join("")}</g>` : "";
    const bolt = storm ? `<path id="skybolt" d="${main ? "M664 146l-38 62h30l-22 58 66-76h-32l24-44z" : "M1130 60l-38 62h30l-22 58 66-76h-32l24-44z"}" fill="#FFD36E" opacity="${main ? .9 : .25}"/>` : "";
    /* the podium takes the spot beside the clock, so there the scene is half the size, above it */
    const art = (x) => (small && x ? `<g transform="translate(650 44) scale(.5) translate(-646 -140)">${x}</g>` : x);
    return `<svg width="1280" height="800" viewBox="0 0 1280 800" fill="none" aria-hidden="true"><linearGradient id="skt" x2="0" y2="1"><stop stop-color="${day ? TOP[k] : "#0C1620"}"/><stop offset="1" stop-color="#0A1014"/></linearGradient><path fill="url(#skt)" d="M0 0h1280v800H0z"/>${art(light)}${far}${art(bolt + near)}${art(mist)}${fog}${k === "rain" ? streaks(Math.round(70 * heavy)) + puddle(196, 92) + puddle(1040, 78) : k === "snow" ? specks() : ""}</svg>`;
  }

  /* ---------- what falls. It moves 20 times a second, all at the same moment, which the frame can handle (see antics.js) ---------- */
  function drops() {
    const k = now.kind, cam = S.screen === 0 || S.screen === 3, wide = cam ? 770 : 1270; /* a webcam is on the right of these two pages */
    const n = still || (S.screen === 3 && /one|all/.test(camView)) ? 0 : Math.min(12, Math.round((k === "rain" ? CONFIG.raindrops : k === "snow" ? CONFIG.snowflakes : 0) * now.heavy * (cam ? .8 : 1)));
    const key = [k, n, wide].join(); if (key === falling) return; falling = key;
    fall.innerHTML = Array.from({ length: n }, (_, i) => {
      const rain = k === "rain", t = rain ? 1 + (i * 7 % 5) / 10 : 8 + (i * 37 % 10) / 2, w = rain ? 3 : 6 + i * 5 % 6, dx = rain ? -40 : Math.round(rnd(i, 4.4) * 80 - 40);
      const x = Math.max(44, Math.min(wide - 40, Math.round((i + .2 + rnd(i, 7.3) * .6) * wide / n)));
      return `<i class="${k}" style="left:${x}px;width:${w}px;height:${rain ? 30 : w}px;--dx:${dx}px;animation-duration:${t}s;animation-timing-function:steps(${Math.round(t * 20)});animation-delay:-${(Math.round(rnd(i, 5.7) * t * 20) / 20).toFixed(2)}s"></i>`;
    }).join("");
  }
  /* now and then the lightning flickers. Only the bolt, never the whole screen */
  setInterval(() => { const b = $("skybolt"); if (!b || still || Math.random() > .5) return; b.style.visibility = "hidden"; setTimeout(() => { b.style.visibility = ""; }, 180); }, 9000);

  function draw() {
    const main = S.screen === 0, small = main && !$("hmeters").hidden, key = now.kind ? [main, small, ...Object.values(now)].join() : ""; if (key !== drawn) { drawn = key; back.innerHTML = key ? scene(main, small) : ""; }
    drops();
  }
  function look() { const was = now.lying; now = dry(read()); safe(draw); if (was !== now.lying) dispatchEvent(new Event("ground")); }
  addEventListener("weather", look); addEventListener("podium", () => safe(draw)); addEventListener("screen", () => safe(draw)); setInterval(look, 60000);
  now = dry(read()); safe(draw);
  return {
    /* true when there is snow on the ground outside */
    get snowy() { return now.lying; }, get wet() { return now.kind === "rain"; }, get now() { return now; },
    /* true = no snow for the rest of today, false = let it be */
    clear(yes) { store.set("noSnow", yes ? today() : ""); look(); },
    /* hold everything still while the screen is off or something covers it */
    hold(yes) { if (yes === still) return; still = yes; safe(draw); }
  };
})();
