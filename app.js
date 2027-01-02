"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("frame." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("frame." + k, JSON.stringify(v)); } catch (e) {} }
};
/* choices made on the phone page (remote.js) win over config.js */
const HIDE = new Set();
function applyChoices(c) {
  if (CONFIG.cities[c.homeCity]) CONFIG.homeCity = c.homeCity;
  if (CONFIG.mountains[c.homeCam]) CONFIG.homeCam = c.homeCam;
  if (CONFIG.cities[c.homePanel] || c.homePanel === "bachelor" || c.homePanel === "calendar") CONFIG.homePanel = c.homePanel;
  if (typeof c.volume === "number" && c.volume >= 0 && c.volume <= 100) CONFIG.volume = c.volume;
  if (c.camSeconds >= 5) CONFIG.camSeconds = c.camSeconds;
  if (c.homeAfterMinutes >= 1) CONFIG.homeAfterMinutes = c.homeAfterMinutes;
  HIDE.clear(); (Array.isArray(c.hide) ? c.hide : []).forEach((p) => { if (p !== "home") HIDE.add(p); });
}
/* The spot under the webcam on Home went back to the calendar on 2027-01-02, so an older phone pick for it stops counting once. remote.js saves the new one */
const MOVED = "2027-01-02", moving = () => store.get("moved", "") !== MOVED;
if (moving()) { const c = store.get("choices", {}) || {}; delete c.homePanel; store.set("choices", c); }
applyChoices(store.get("choices", {}) || {});
const DEMO = new URLSearchParams(location.search).has("demo");
if (DEMO) new URLSearchParams(location.search).forEach((v, k) => { if (typeof CONFIG[k] === "number") CONFIG[k] = +v; }); /* to try numbers from config.js: ?demo&mogulRests=0 */

/* ---------- time: everything is a local "YYYY-MM-DDTHH:MM" string in one time zone ---------- */
const partsFmt = new Intl.DateTimeFormat("en-US", { timeZone: CONFIG.tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
function local(ms = Date.now()) { const p = {}; for (const x of partsFmt.formatToParts(ms)) p[x.type] = x.value; return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; }
const today = () => local().slice(0, 10);
const D = (day) => new Date(day + "T12:00:00Z");
const addDays = (day, n) => { const d = D(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dfmt = (day, o) => D(day).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
const mins = (t) => +t.slice(11, 13) * 60 + +t.slice(14, 16);
const hour = (t, short) => { const h = +t.slice(11, 13); return (h % 12 || 12) + (short ? "" : h < 12 ? " AM" : " PM"); };
const clock = (t, ampm = true) => `${+t.slice(11, 13) % 12 || 12}:${t.slice(14, 16)}${ampm ? (+t.slice(11, 13) < 12 ? " AM" : " PM") : ""}`;
const r = (v) => (v == null || isNaN(v) ? "–" : Math.round(v));
const inch = (v) => (v == null || isNaN(v) ? "–" : (v < 0.05 ? "0" : v < 10 ? String(+v.toFixed(1)) : String(Math.round(v))) + '"');
const compass = (d) => (d == null ? "" : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(d / 45) % 8]);

/* ---------- weather words and icons ---------- */
function kind(c) {
  if (c == null) return ["cloud", "–"];
  if (c === 0) return ["sun", "Clear"]; if (c === 1) return ["sun", "Mostly clear"]; if (c === 2) return ["part", "Partly cloudy"]; if (c === 3) return ["cloud", "Cloudy"];
  if (c === 45 || c === 48) return ["fog", "Fog"]; if (c >= 51 && c <= 57) return ["rain", "Drizzle"]; if (c === 66 || c === 67) return ["rain", "Freezing rain"];
  if (c >= 61 && c <= 65) return ["rain", "Rain"]; if (c >= 71 && c <= 77) return ["snow", "Snow"]; if (c >= 80 && c <= 82) return ["rain", "Showers"];
  if (c === 85 || c === 86) return ["snow", "Snow showers"]; if (c >= 95) return ["rain", "Thunderstorms"]; return ["cloud", "Cloudy"];
}
const PATHS = {
  rain: '<path d="M14 30a8 8 0 0 1 .6-16A11 11 0 0 1 36 16a7 7 0 0 1-1 14z"/><path d="M16 36l-2 5M24 36l-2 5M32 36l-2 5"/>',
  cloud: '<path d="M14 35a8 8 0 0 1 .6-16A11 11 0 0 1 36 21a7 7 0 0 1-1 14z"/>',
  fog: '<path d="M14 28a8 8 0 0 1 .6-16A11 11 0 0 1 36 14a7 7 0 0 1-1 14z"/><path d="M10 34h28M15 40h18"/>',
  sun: '<circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>',
  moon: '<path d="M29 8a16 16 0 1 0 11 22A13 13 0 0 1 29 8z"/>',
  snow: '<path d="M24 7v34M9 15l30 18M39 15L9 33M20 10l4 4 4-4M20 38l4-4 4 4"/>',
  part: '<path d="M18 10V6M8 20H4M10 12L7 9M26 12l3-3"/><path d="M11 22a8 8 0 0 1 14-7"/><path d="M18 38a7 7 0 0 1 .5-14A9 9 0 0 1 36 26a6 6 0 0 1-1 12z"/>'
};
const icon = (k, s, c = "var(--ice)") => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="${s > 50 ? 2 : 2.6}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${PATHS[k]}</svg>`;

/* ---------- state ---------- */
const S = {
  screen: 0, city: CONFIG.homeCity, mtn: store.get("mtn", "bachelor"), calView: store.get("calView", "week"), calOff: 0,
  wx: store.get("wx", {}), ski: store.get("ski", {}), cal: store.get("cal", null), calErr: "", live: store.get("live", true), ok: Date.now()
};
if (S.wx.newport && S.wx.newport.longitude > -120) delete S.wx.newport; /* saved when this was Newport Beach, California */
if (!CONFIG.mountains[S.mtn]) S.mtn = "bachelor";
async function getJSON(u, wait = 25000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), wait);
  try { const res = await fetch(u, { signal: c.signal }); if (!res.ok) throw new Error("HTTP " + res.status); return await res.json(); } finally { clearTimeout(t); }
}
/* a drawing error on one screen must never blank the others */
const safe = (fn) => { try { fn(); } catch (e) { console.error(e); } };

/* ---------- weather ---------- */
const OM = "https://api.open-meteo.com/v1/forecast?temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=" + encodeURIComponent(CONFIG.tz);
async function loadWeather() {
  await Promise.allSettled(Object.entries(CONFIG.cities).map(async ([k, c]) => {
    const j = await getJSON(`${OM}&latitude=${c.lat}&longitude=${c.lon}&forecast_days=8&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&daily=weather_code,precipitation_probability_max,sunrise,sunset`);
    S.wx[k] = { at: Date.now(), ...j }; S.ok = Date.now();
  }));
  store.set("wx", S.wx); drawWeather();
}
function hiLo(h, day) {
  let lo = null, hi = null;
  h.time.forEach((t, i) => { const v = h.temperature_2m[i]; if (!t.startsWith(day) || v == null) return; if (!lo || v < lo.v) lo = { v, t }; if (!hi || v > hi.v) hi = { v, t }; });
  return { lo, hi };
}
const wetAt = (h, i) => (h.precipitation_probability[i] ?? 0) >= 45 && (h.precipitation[i] ?? 0) >= 0.005;
function headline(w, i0) {
  const h = w.hourly, word = (i) => (kind(h.weather_code[i])[0] === "snow" ? "Snow" : "Rain"), end = Math.min(i0 + 18, h.time.length - 1);
  const wetNow = ["rain", "snow"].includes(kind(w.current.weather_code)[0]) || wetAt(h, i0);
  if (wetNow) { const wd = kind(w.current.weather_code)[0] === "snow" ? "Snow" : ["rain"].includes(kind(w.current.weather_code)[0]) ? "Rain" : word(i0); for (let i = i0 + 1; i < end; i++) if (!wetAt(h, i) && !wetAt(h, i + 1)) return `${wd} until about ${hour(h.time[i])}`; return `${wd} through the day`; }
  for (let i = i0 + 1; i <= Math.min(i0 + 12, end); i++) if (wetAt(h, i)) return `${kind(w.current.weather_code)[1]}, ${word(i).toLowerCase()} around ${hour(h.time[i])}`;
  return kind(w.current.weather_code)[1];
}
const setCity = (k) => { S.city = k; safe(drawWx); };
function drawWeather() { safe(drawHomeWx); safe(drawToday); safe(drawWx); safe(drawStale); dispatchEvent(new Event("weather")); }
function nowIndex(w) { const n = local().slice(0, 13); return Math.max(0, w.hourly.time.findIndex((t) => t.startsWith(n))); }
function drawHomeWx() {
  const w = S.wx[CONFIG.homeCity], name = CONFIG.cities[CONFIG.homeCity].name;
  if (!w) { $("hnow").innerHTML = `<div class="mut" style="font-size:22px">Loading weather for ${esc(name)}</div>`; $("hhours").innerHTML = ""; return; }
  const i0 = nowIndex(w), { lo, hi } = hiLo(w.hourly, today()); let k = kind(w.current.weather_code)[0]; if (k === "sun" && !w.current.is_day) k = "moon";
  $("hnow").innerHTML = `${icon(k, 88)}<div class="t">${r(w.current.temperature_2m)}°</div><div><div style="font-size:26px;line-height:32px;font-weight:500">${esc(headline(w, i0))}</div><div style="margin-top:6px;font-size:20px;line-height:28px" class="mut">${esc(name)}${hi ? ` · <span class="warm">High ${r(hi.v)}° at ${hour(hi.t)}</span> · <span class="ice">Low ${r(lo.v)}° at ${hour(lo.t)}</span>` : ""}</div></div>`;
  const T = w.hourly.temperature_2m.slice(i0, i0 + 12); T[0] = w.current.temperature_2m; const a = Math.min(...T), b = Math.max(...T), span = Math.max(6, b - a), x = (i) => 29 + i * 58.33, y = (v) => +(92 - (v - a) / span * 64).toFixed(1), top = T.indexOf(b);
  $("hhours").innerHTML = `<svg aria-hidden="true" width="700" height="108" viewBox="0 0 700 108" style="display:block"><path d="M${T.map((v, i) => x(i).toFixed(1) + " " + y(v)).join("L")}" fill="none" stroke="#8FD6F2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${top ? `<circle cx="${x(top)}" cy="${y(b)}" r="6" fill="#FFB27A"/>` : ""}<circle cx="29" cy="${y(T[0])}" r="7" fill="#EAF2F5"/></svg><div class="hours">${T.map((v, i) => { const t = w.hourly.time[i0 + i], h = +t.slice(11, 13); return `<div><b>${r(v)}°</b><i>${r(w.hourly.precipitation_probability[i0 + i])}%</i><span>${i === 0 ? "Now" : hour(t, h % 12 !== 0 && i !== 1)}</span></div>`; }).join("")}</div>`;
}
/* the next five parts of the day, starting with the one happening now */
const PARTS = [["Morning", 6, 11, 9], ["Midday", 11, 14, 12], ["Afternoon", 14, 18, 15], ["Evening", 18, 22, 19], ["Night", 22, 30, 25]];
function dayParts(h) {
  const n = local(), nowH = +n.slice(11, 13), out = [];
  for (let d = -1; d < 3 && out.length < 5; d++) for (const [name, a, b, mid] of PARTS) {
    if (out.length === 5 || d * 24 + b <= nowH) continue;
    const at = (x) => h.time.indexOf(`${addDays(today(), d + Math.floor(x / 24))}T${String(x % 24).padStart(2, "0")}:00`), hrs = [];
    for (let x = a; x < b; x++) { const i = at(x); if (i >= 0 && d * 24 + x >= nowH) hrs.push(i); }
    if (!hrs.length) continue;
    const m = at(mid), i = hrs.includes(m) ? m : hrs[0], wet = hrs.filter((x) => wetAt(h, x));
    let k = wet.length * 2 >= hrs.length ? (kind(h.weather_code[wet[0]])[0] === "snow" ? "snow" : "rain") : kind(h.weather_code[i])[0]; if (k === "rain" && !wet.length) k = "cloud"; if (k === "sun" && (name === "Night" || (name === "Evening"))) k = "moon";
    out.push({ name, k, t: h.temperature_2m[i] });
  }
  return out;
}
const tone = (k) => (k === "rain" || k === "snow" ? "var(--ice)" : k === "sun" ? "var(--warm)" : "var(--ink)");
function drawWx() {
  const w = S.wx[S.city], seg = `<div class="seg" role="group" aria-label="City">${Object.entries(CONFIG.cities).map(([k, c]) => `<button type="button" data-city="${k}" aria-pressed="${k === S.city}">${esc(c.name)}</button>`).join("")}</div>`;
  if (!w) { $("weather").innerHTML = `<div class="wtop"><h1 class="title">Loading weather</h1>${seg}</div>`; return; }
  const h = w.hourly, c = w.current, day = today(), i0 = nowIndex(w), { lo, hi } = hiLo(h, day); let k = kind(c.weather_code)[0]; if (k === "sun" && !c.is_day) k = "moon";
  const days = w.daily.time.map((d, i) => ({ d, i, ...hiLo(h, d) })).filter((x) => x.d >= day && x.hi).slice(0, 7);
  $("weather").innerHTML = `<div class="wtop"><div style="display:flex;align-items:center;gap:28px">${icon(k, 104)}<div class="wt">${r(c.temperature_2m)}°</div><div style="max-width:410px"><h1 style="font-size:30px;line-height:38px;font-weight:500">${esc(headline(w, i0))}</h1><div class="mut" style="margin-top:4px;font-size:21px;line-height:30px">${hi ? `High ${r(hi.v)}° at ${hour(hi.t)}<br>Low ${r(lo.v)}° at ${hour(lo.t)}` : ""}</div></div></div>${seg}</div>
<div class="parts">${dayParts(h).map((p) => `<div><span>${p.name}</span>${icon(p.k, 46, tone(p.k))}<b>${r(p.t)}°</b></div>`).join("")}</div>
<div class="days">${days.map((x) => { const kd = kind(w.daily.weather_code[x.i])[0], p = w.daily.precipitation_probability_max[x.i] ?? 0, wet = kd === "rain" || kd === "snow"; return `<div><span>${x.d === day ? "Today" : dfmt(x.d, { weekday: "short" })}</span>${icon(kd, 42, tone(kd))}<b>${r(x.hi.v)}°</b><i>${r(x.lo.v)}°</i><small>${wet || p >= 30 ? `${r(p)}% ${kd === "snow" ? "snow" : "rain"}` : "Dry"}</small></div>`; }).join("")}</div>`;
}

/* ---------- ski ---------- */
async function loadSki() {
  await Promise.allSettled(Object.entries(CONFIG.mountains).flatMap(([k, m]) => {
    const s = (S.ski[k] = S.ski[k] || {}), n = m.elev.length, rep = (v) => Array(n).fill(v).join(",");
    return [
      getJSON(`${OM}&latitude=${rep(m.lat)}&longitude=${rep(m.lon)}&elevation=${m.elev.map((e) => Math.round(e[1] / 3.28084)).join(",")}&forecast_days=7&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,is_day&hourly=freezing_level_height&daily=snowfall_sum,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max`).then((j) => { s.wx = Array.isArray(j) ? j : [j]; S.ok = Date.now(); }),
      getJSON(`${CONFIG.skiData}${m.file}?t=${Math.floor(Date.now() / 3e5)}`).then((j) => { s.rep = { at: j.fetched_at, snow_report: j.snow_report, lifts: j.lifts, webcams: j.webcams, trails: j.trails, stations: j.stations }; sawLifts(s, j.lifts, j.fetched_at); freshen(); })
    ];
  }));
  store.set("ski", S.ski); safe(drawSki); safe(drawToday); cams.forEach((c) => c.sync());
}
/* The ski weather site can be hours behind, so Bachelor's stations and lifts also come through the frame's own backend */
async function loadStations() {
  if (!CONFIG.voiceUrl) return;
  try { const j = await getJSON(CONFIG.voiceUrl + "/bachelor"); if (!j.stations) return; (S.ski.bachelor = S.ski.bachelor || {}).now = j; } catch (e) { return; }
  freshen(); store.set("ski", S.ski); safe(drawSki); safe(drawToday);
}
function freshen() {
  const b = S.ski.bachelor, n = b?.now; if (!n || !(n.at > Date.parse(b.rep?.at || 0))) return;
  sawLifts(b, n.lifts, n.at); b.rep = { ...b.rep, stations: n.stations, ...(n.lifts?.length ? { lifts: n.lifts } : {}) };
}
/* A resort marks the lifts it plans to run "expected" each morning, and everything "closed" at night.
   So remember which lifts were expected, open or on hold today: a closed lift that wasn't one of them isn't running today */
const running = (l) => /^open|hold|expect|sched/i.test(l.status || ""), realLifts = (l) => (l || []).filter((x) => x.season !== "summer" && !/carpet/i.test((x.type || "") + (x.name || "")));
function sawLifts(s, lifts, at) {
  const day = today(); if (!at || local(new Date(at)).slice(0, 10) !== day) return;
  if (s.seen?.day !== day) s.seen = { day, names: [] };
  for (const l of lifts || []) if (running(l) && !s.seen.names.includes(l.name)) s.seen.names.push(l.name);
}
/* a lift's day: open, due (will open), hold, off (not today) or closed, and the words for it */
function liftDay(s, l) {
  const st = l?.status || "", t = (l?.hours || "").match(/(\d+)(?::(\d+))?\s*([ap])[^\d]*(\d+)(?::(\d+))?\s*([ap])/i), at = (h, m, ap) => (h % 12 + (/p/i.test(ap) ? 12 : 0)) * 60 + +(m || 0), now = +local().slice(11, 13) * 60 + +local().slice(14, 16);
  if (/^open/i.test(st)) return { is: "open", word: "open" };
  if (/hold/i.test(st)) return { is: "hold", word: "on hold" };
  if (running(l || {})) return { is: "due", word: !t ? "scheduled" : now < at(t[1], t[2], t[3]) ? `opens ${t[1]}${+t[2] ? ":" + t[2] : ""} ${/p/i.test(t[3]) ? "PM" : "AM"}` : "not open yet" };
  if (l && (s.rep?.lifts || []).some(running) && s.seen?.day === today() && !s.seen.names.includes(l.name) && now < (t ? at(t[4], t[5], t[6]) : 960)) return { is: "off", word: "not today" };
  return { is: "closed", word: st.toLowerCase() };
}
function liftLine(s) {
  const l = realLifts(s.rep?.lifts), is = l.map((x) => liftDay(s, x).is), n = (k) => is.filter((x) => x === k).length;
  return !l.length ? "" : n("open") ? `${n("open")} of ${l.length} lifts open` : n("due") ? `${n("due")} lifts scheduled` : n("hold") ? `${n("hold")} of ${l.length} lifts on hold` : "Lifts closed";
}
const setMtn = (k) => { S.mtn = k; store.set("mtn", k); safe(drawSki); skiCam.use(k); if (camView) showCams(camView === "more" ? "more" : "all"); dispatchEvent(new Event("screen")); };
/* lift map, placed from the resorts' trail maps. lifts: [name in the feed, label, top x, y, bottom x, y, label x, y, side]
   spots: a reading at x, y. feed = weather station, elev = place in the mountain's elev list (its forecast fills in for a station), lift = also names that lift,
   dot = spot on the mountain, to = line to that spot. turn: added to a wind direction so arrows blow the right way on a map with south (0) or north (180) at the top */
const SHAPE = {
  bachelor: {
    ridge: "M0 172L70 142L150 112L226 66L290 36L344 14L392 46L446 92L520 132L610 196L704 262V424H0z", face: "M344 14L392 46L446 92L520 132L610 196L704 262V424H470L436 300L404 180z",
    lifts: [
      [/^cloudchaser/i, "Cloudchaser", 234, 80, 18, 200], [/^sunrise/i, "Sunrise", 211, 188, 144, 279, 144, 302, "middle"],
      [/^summit/i, "Summit", 311, 48, 231, 181, 238, 128, "end"], [/^skyliner/i, "Skyliner", 309, 192, 228, 356, 216, 362, "end"],
      [/^pine marten/i, "Pine Marten", 372, 192, 353, 356, 341, 366, "end"], [/^red/i, "Red Chair", 410, 238, 392, 356, 418, 300, "start"],
      [/^outback/i, "Outback", 398, 184, 585, 313, 571, 334, "end"], [/^northwest/i, "Northwest", 442, 106, 688, 284, 702, 308, "end"]
    ],
    turn: 0, spots: [
      { feed: "summit", elev: 0, x: 410, y: 22 }, { feed: "northwest", name: "Top of Northwest", x: 562, y: 92, to: [554, 104, 450, 106] }, { feed: "pine", elev: 1, x: 280, y: 126 },
      { feed: "cloudChaser", name: "Cloudchaser", lift: /^cloudchaser/i, x: 8, y: 224 },
      { feed: "snowplot", elev: 2, name: "West Village", x: 406, y: 377, dot: [390, 389] }
    ]
  },
  willamette: {
    ridge: "M0 330L90 270L170 205L240 158L300 92L356 26L404 84L446 132L520 76L580 138L640 206L704 258V424H0z", face: "M356 26L404 84L446 132L520 76L580 138L640 206L704 258V424H480L420 220z",
    lifts: [
      [/^twilight/i, "Twilight", 212, 208, 170, 352, 170, 376, "middle"], [/^midway/i, "Midway", 268, 214, 250, 352, 250, 376, "middle"],
      [/^eagle peak/i, "Eagle Peak", 354, 50, 335, 352, 335, 376, "middle"], [/^sleepy hollow/i, "Sleepy Hollow", 448, 316, 434, 352, 442, 376, "middle"],
      [/^peak 2/i, "Peak 2", 520, 98, 620, 250, 620, 274, "middle"]
    ],
    turn: 180, spots: [{ elev: 0, x: 130, y: 22 }, { elev: 1, x: 368, y: 196 }, { elev: 2, x: 506, y: 374 }]
  }
};
/* the latest reading at each spot: the resort's weather station when it is fresh, else the forecast, else nothing */
function readings(m, s, sh) {
  return sh.spots.map((p) => {
    const e = m.elev[p.elev], v = { ...p, name: p.name || e[0], ft: e?.[1] }, l = s.rep?.stations?.[p.feed], x = l?.[l.length - 1], c = s.wx?.[p.elev]?.current;
    if (x && Date.parse(local() + "Z") - Date.parse(x.t) < 3 * 36e5) return { ...v, at: x.t, t: x.temp_f, depth: x.depth, ...(okWind(x) ? { wind: x.wind_avg_mph, gust: x.wind_max_mph, dir: x.wind_dir } : {}) };
    return c ? { ...v, t: c.temperature_2m, ...(p.feed === "snowplot" ? {} : { wind: c.wind_speed_10m, gust: c.wind_gusts_10m, dir: c.wind_direction_10m }) } : v;
  });
}
function liftMap(m, s, sh, lifts) {
  const say = (x, y, t, o = "") => `<text x="${x}" y="${y}" ${o}>${t}</text>`;
  const mut = 'font-weight="400" fill="#93A7B3"', state = (re) => liftDay(s, lifts.find((l) => re.test(l.name || "")));
  /* open: solid. due today: blue dashes. on hold: orange dashes. closed: grey dashes. not running today: a faint line with no ends */
  const LOOK = { open: ["#8FD6F2", 4, "", "#EAF2F5"], due: ["#8FD6F2", 2.5, "9 8", "#EAF2F5", "#8FD6F2"], hold: ["#FFB27A", 2.5, "9 8", "#EAF2F5", "#FFB27A"], closed: ["#7A8F9B", 2.5, "3 8", "#93A7B3"], off: ["#465965", 2, "", "#93A7B3"] };
  const lines = sh.lifts.map(([re, label, x1, y1, x2, y2, lx, ly, side]) => {
    const { is, word } = state(re), [c, w, dash, ink, tone] = LOOK[is];
    const dot = (x, y) => is === "off" ? "" : `<circle cx="${x}" cy="${y}" r="5" fill="${is === "open" ? c : "#0A1014"}" stroke="${c}" stroke-width="2"/>`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>${dot(x1, y1)}${dot(x2, y2)}`
      + (lx == null ? "" : `<g text-anchor="${side}" fill="${ink}">${say(lx, ly, label)}${is !== "open" && word ? say(lx, ly + 18, esc(word), `font-weight="400"${tone ? ` fill="${tone}"` : ""}`) : ""}</g>`);
  }).join("");
  const got = readings(m, s, sh), at = got.map((v) => v.at || "").sort().pop();
  const spots = got.map((v) => {
    const { x, y } = v, l = v.lift && state(v.lift), some = v.t != null || v.wind != null, side = v.t == null ? x : x + 66;
    const wind = v.wind != null ? `<path transform="translate(${side + 7} ${y + 16}) rotate(${Math.round(v.dir || 0) + sh.turn})" d="M0 8V-7M-5 -2L0 -8L5 -2" fill="none" stroke="#8FD6F2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${say(side + 20, y + 21, `${r(v.wind)} ${compass(v.dir)}`)}${say(side, y + 40, `Gusts ${r(v.gust)}`, mut)}`
      : v.depth != null ? say(side, y + 21, inch(v.depth)) + say(side, y + 40, "deep", mut) : "";
    return `${v.dot ? `<circle cx="${v.dot[0]}" cy="${v.dot[1]}" r="5" fill="#EAF2F5"/>` : ""}${v.to && some ? `<path d="M${v.to[0]} ${v.to[1]}L${v.to[2]} ${v.to[3]}" stroke="#5C707C"/>` : ""}`
      + (v.to && !some ? "" : `<g fill="#EAF2F5">${say(x, y, `${esc(v.name)} <tspan ${mut}>${v.ft ? v.ft.toLocaleString() + " ft" : ""}</tspan>`)}${l && l.is !== "open" ? say(x, some ? y + 60 : y + 18, esc(l.word), LOOK[l.is][4] ? `font-weight="400" fill="${LOOK[l.is][4]}"` : mut) : ""}${some || !v.lift ? say(x - 2, y + 38, v.t != null ? r(v.t) + "°" : some ? "" : "–", 'font-size="38" font-weight="300"') + wind : ""}</g>`);
  }).join("");
  const note = got.some((v) => v.t != null) ? `<g text-anchor="end">${say(702, 396, !at ? "From the forecast" : got.some((v) => v.t != null && !v.at) ? hour(at) + " readings and forecast" : "Measured at " + hour(at), mut)}${say(702, 414, "Wind in mph at lift tops", mut)}</g>` : "";
  return `<svg role="img" aria-label="Lift map with temperature and wind" width="704" height="424" viewBox="0 0 704 424" style="display:block;margin-top:6px"><g font-family="Geist,sans-serif" font-size="16" font-weight="500"><path d="${sh.ridge}" fill="#15232C"/><path d="${sh.face}" fill="#1D313D"/>${lines}${spots}${S.mtn === "willamette" ? "" : note}</g></svg>`;
}
function drawSki() {
  const m = CONFIG.mountains[S.mtn], s = S.ski[S.mtn] || {}, sh = SHAPE[S.mtn], rep = s.rep?.snow_report, notes = [];
  $("skname").textContent = m.name;
  $("skseg").innerHTML = Object.entries(CONFIG.mountains).map(([k, x]) => `<button type="button" data-mtn="${k}" aria-pressed="${k === S.mtn}">${esc(x.name)}</button>`).join("");
  const lifts = realLifts(s.rep?.lifts);
  if (lifts.length) notes.push(liftLine(s));
  const tr = s.rep?.trails; if (tr?.winter_total && tr.winter_open != null) notes.push(`${tr.winter_open} of ${tr.winter_total} runs open`);
  if (s.wx) { const w = s.wx[0], i = Math.max(0, w.hourly.time.findIndex((t) => t.startsWith(local().slice(0, 13)))), v = w.hourly.freezing_level_height[i]; if (v != null) { const fl = /ft/.test(w.hourly_units?.freezing_level_height || "") ? v : v * 3.28084; notes.push(`Freezing level ${Math.max(0, Math.round(fl / 100) * 100).toLocaleString()} ft`); } }
  $("sknote").textContent = camView === "all" ? `Photos update every ${CONFIG.photoMinutes} minutes. Tap one to see it bigger.` : notes.join(" · ");
  if (camView === "more") safe(drawMore);
  const d = s.wx?.[0]?.daily, max = d ? Math.max(4, ...d.snowfall_sum.map((v) => v || 0)) : 4;
  const bars = d ? d.time.map((t, i) => { const v = d.snowfall_sum[i] || 0; return `<div><b>${inch(v)}</b><i style="height:${v < .05 ? 3 : Math.max(5, Math.round(v / max * 60))}px;${v < .05 ? "background:var(--line)" : ""}"></i>${t === today() ? "Today" : dfmt(t, { weekday: "short" })}</div>`; }).join("") : "";
  $("skleft").innerHTML = `${liftMap(m, s, sh, lifts)}<h2 class="sh">New snow forecast at the summit</h2><div class="bars">${bars}</div>`;
  const c = rep?.computed || {}, h24 = c["24_hour"], h48 = c["48_hour"] == null ? h24 : Math.max(c["48_hour"], h24 || 0);
  let when = ""; if (rep?.date) { const t = rep.date.replace(" ", "T"), dd = t.slice(0, 10); when = ` · reported ${dd === today() ? "today" : dfmt(dd, { weekday: "long" })} at ${clock(t)}`; }
  $("sktot").innerHTML = `<h2 class="sh">Snow so far<span style="font-weight:400">${when}</span></h2><div class="tot">${[["24 hours", h24], ["48 hours", h48], ["7 days", c["7_day"]], ["Base depth", rep?.base_depth]].map(([a, b]) => `<div>${a}<b>${inch(b)}</b></div>`).join("")}</div>`;
}

/* ---------- webcams: live video when it works, a fresh photo when it doesn't ---------- */
/* places to get a still photo of a camera, best first */
function photosOf(c, small) {
  const t = Math.floor(Date.now() / (CONFIG.photoMinutes * 6e4)), l = [];
  if (c.mtn) l.push(`https://api.mtbachelor.com/api/v1/cams/mtn/${c.mtn}?t=${t}`);
  if (c.yt && small) l.push(`https://i.ytimg.com/vi/${c.yt}/mqdefault_live.jpg?t=${t}`);
  if (c.yt) l.push(`https://i.ytimg.com/vi/${c.yt}/maxresdefault_live.jpg?t=${t}`, `https://i.ytimg.com/vi/${c.yt}/hqdefault_live.jpg?t=${t}`);
  if (c.img) l.push(`${c.img}?rand=${t}`);
  return l;
}
/* the newest good photo of each camera, kept ready so a swipe shows it at once */
const snaps = {};
function snapOf(c, ok, no, small) {
  const srcs = photosOf(c, small), next = () => {
    const u = srcs.shift(); if (!u) return no && no();
    const im = new Image(); im.onerror = next;
    im.onload = () => { if (im.naturalWidth <= 120) return next(); const s = { u, im, at: local() }; if (!small || !snaps[stateKey(c)]?.big) snaps[stateKey(c)] = { ...s, big: !small }; if (ok) ok(s); };
    im.src = u;
  };
  next();
}
class Camera {
  constructor(el, mtn, screen, first = 0, all = false) {
    this.all = all;
    this.mtn = mtn; this.screen = screen; this.i = 0; this.paused = false; this.bad = {}; this.photoAt = null;
    el.innerHTML = `<div class="cam"><div class="off">Loading camera</div><img alt="" hidden></div><div class="capt"><div><b></b><span></span></div><div class="dots"></div></div>`;
    this.box = el.querySelector(".cam"); this.off = el.querySelector(".off"); this.img = el.querySelector("img"); this.cap = el.querySelector(".capt b"); this.sub = el.querySelector(".capt span"); this.dots = el.querySelector(".dots");
    this.dots.onclick = (e) => { const b = e.target.closest("button"); if (b) this.show(+b.dataset.i); };
    swipe(this.box, (d) => this.show((this.i + d + this.list().length) % this.list().length), true, true);
    this.show(first);
  }
  list() {
    const feed = S.ski[this.mtn]?.rep?.webcams, has = Array.isArray(feed) && feed.length;
    return CONFIG.mountains[this.mtn].cams.filter((c) => this.all || !c.more).map((c) => { if (!c.feed || !has) return c; const f = feed.find((x) => (x.name || "").toLowerCase() === c.feed); return f ? { ...c, yt: f.id } : null; }).filter(Boolean);
  }
  get cam() { const l = this.list(); return l[Math.min(this.i, l.length - 1)]; }
  use(m) { this.mtn = m; this.show(0); }
  show(i) {
    this.stop(true); this.i = i; const c = this.cam, s = snaps[stateKey(c)];
    this.photoAt = null; this.off.textContent = "Loading camera"; if (s) this.put(c, s); else this.img.hidden = true;
    this.dots.innerHTML = this.list().map((c, n) => `<button type="button" data-i="${n}" aria-label="Show ${esc(c.name)}" ${n === i ? 'aria-current="true"' : ""}><i></i></button>`).join("");
    /* On Home and Ski, the sharp photo and the live video wait until the swiping stops: starting a video is the slow part */
    clearTimeout(this.still); this.moving = !this.all;
    if (this.moving) this.still = setTimeout(() => { this.moving = false; if (s) this.photo(); this.sync(); }, 800);
    if (!s || this.all) this.photo();
    this.sync(); if (this.onShow) this.onShow();
  }
  put(c, s) { this.img.style.objectFit = c.fit || ""; this.img.alt = c.name + " webcam"; if (this.img.src !== s.u) this.img.src = s.u; this.img.hidden = false; this.photoAt = s.at; this.label(); }
  photo() {
    const c = this.cam, k = stateKey(c), here = () => stateKey(this.cam) === k;
    snapOf(c, (s) => { if (here()) this.put(c, s); }, () => { if (here() && !this.photoAt) { this.img.hidden = true; this.off.textContent = "Camera offline"; this.label(); } });
  }
  /* small photos of the other cameras in this tile, so the next swipe has something to show */
  ready() {
    const t = Math.floor(Date.now() / (CONFIG.photoMinutes * 6e4)) + this.mtn; if (this.all || this.paused || this.moving || this.got === t || S.screen !== this.screen || document.hidden || S.dark) return;
    this.got = t; this.list().forEach((c) => { if (c !== this.cam && stateKey(c) !== stateKey(this.cam)) { delete (snaps[stateKey(c)] || {}).big; snapOf(c, null, null, true); } });
  }
  label() { const c = this.cam; this.cap.textContent = c.name; this.sub.textContent = (this.playing ? "Live" : this.photoAt ? "Photo from " + clock(this.photoAt) : CONFIG.mountains[this.mtn].name) + (this.playing || !this.photoAt ? " · " + c.where : ""); }
  /* play only the camera someone can see */
  sync() {
    const c = this.cam, want = S.live && !this.paused && !this.moving && c.yt && S.screen === this.screen && !document.hidden && !S.dark && !(this.bad[c.yt] > Date.now()) && (this.fr || !Camera.held) && location.protocol !== "file:";
    if (want && !this.fr) this.start(c.yt); else if (!want && this.fr) this.stop(); this.label(); this.ready();
  }
  start(id) {
    const f = document.createElement("iframe"); f.title = this.cam.name + " live video"; f.allow = "autoplay; encrypted-media"; f.tabIndex = -1; f.referrerPolicy = "strict-origin-when-cross-origin";
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    f.onload = () => { this.ping = setInterval(() => { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "https://www.youtube-nocookie.com"); } catch (e) {} }, 1000); };
    this.fr = f; this.vid = id; this.box.appendChild(f); this.patience(30);
  }
  patience(s) { clearTimeout(this.wait); this.wait = setTimeout(() => this.fail(), s * 1000); }
  fail() { if (!this.fr) return; this.bad[this.vid] = Date.now() + 15 * 6e4; this.stop(); this.photo(); if (this.onFail) this.onFail(); }
  /* soft = hide the video now and take it down a moment later, so the next photo is on screen first */
  stop(soft) { clearTimeout(this.wait); clearInterval(this.ping); if (this.fr) { const f = this.fr; this.fr = null; if (soft) { f.style.opacity = 0; setTimeout(() => f.remove(), 100); } else f.remove(); } this.playing = false; this.seen = false; if (this.cap) this.label(); }
  /* The live video takes about half of the frame's processor, which the voice needs. So while Mogul answers,
     it pauses and the latest photo shows instead */
  static hold(on) { if (!!Camera.held === on) return; Camera.held = on; cams.forEach((c) => c.rest(on)); }
  rest(on) {
    if (on && this.fr && !this.playing) this.stop();
    if (!this.fr) { this.sync(); return; }
    this.fr.classList.remove("on"); clearTimeout(this.wait); this.wait = null;
    try { this.fr.contentWindow.postMessage(JSON.stringify({ event: "command", func: on ? "pauseVideo" : "playVideo", args: [] }), "https://www.youtube-nocookie.com"); } catch (e) {}
    if (!on) { const f = this.fr; this.patience(30); setTimeout(() => { if (f === this.fr && !Camera.held && !this.wait) { f.classList.add("on"); if (!this.seen) { this.seen = true; if (this.onLive) this.onLive(); } } }, 5000); }
  }
  message(d) {
    if (d.event === "onError") return this.fail();
    const st = d.event === "onStateChange" ? d.info : d.info?.playerState; if (st == null || (Camera.held && st !== 0)) return;
    clearInterval(this.ping);
    if (st === 1) { clearTimeout(this.wait); this.wait = null; if (!this.playing) { this.playing = true; this.label(); /* YouTube shows its buttons for a few seconds first */ const f = this.fr; setTimeout(() => { if (Camera.held) return; f.classList.add("on"); if (f === this.fr) { this.seen = true; if (this.onLive) this.onLive(); } }, 5000); } }
    else if (st === 0) this.fail(); else if (this.playing && !this.wait) this.patience(30);
  }
}
addEventListener("message", (e) => {
  if (e.origin !== "https://www.youtube-nocookie.com") return;
  const c = cams.find((x) => x.fr && x.fr.contentWindow === e.source); if (!c) return;
  try { c.message(typeof e.data === "string" ? JSON.parse(e.data) : e.data); } catch (err) {}
});

/* ---------- calendar ---------- */
const TINT = [["#17445A", "#D6F1FC"], ["#1F5B4F", "#D8F5EC"], ["#3B3F66", "#E2E5FF"], ["#22303A", "#EAF2F5"], ["#5A2F45", "#FFDDEA"]], HW = ["#5A3A22", "#FFE3CB"];
function demoCal() {
  const d = today(), e = (n, a, b, t, c) => ({ t, s: `${addDays(d, n)}T${a}`, e: `${addDays(d, n)}T${b}`, c }), h = (n, t, k) => ({ t, s: addDays(d, n), e: addDays(d, n + 1), a: 1, c: "Homework", h: 1, k });
  return { demo: true, events: [e(0, "09:00", "10:30", "Erg workout", "Rowing"), e(0, "15:00", "17:00", "Work on the frame", "Me"), e(0, "18:30", "20:00", "Family dinner", "Family"), h(0, "Problem set", "Math"), h(0, "Reading response", "English"), h(0, "Lab write-up", "Science"), e(1, "09:00", "15:30", "Ski day", "Ski"), e(2, "09:00", "10:30", "Erg workout", "Rowing"), e(2, "10:00", "11:00", "Dentist", "Me"), h(3, "Essay draft", "English"), e(4, "16:00", "17:30", "Lift session", "Rowing"), h(5, "Vocab quiz", "Spanish"), h(5, "Problem set", "Math"), h(5, "Map project", "History")] };
}
async function getCal(u, from, to) {
  const url = new URL(u); url.searchParams.set("from", from); url.searchParams.set("to", to);
  const j = await getJSON(url.href, 120000); if (j.error) throw new Error(j.error); if (!Array.isArray(j.events)) throw new Error("No events in the reply");
  return j.events;
}
async function loadCal() {
  if (DEMO) { S.cal = demoCal(); drawCal(); return; }
  const u = store.get("calUrl", ""); if (!u) { S.cal = null; drawCal(); return; }
  try {
    const from = addDays(today().slice(0, 8) + "01", -7), to = addDays(today(), 45);
    S.cal = { events: await getCal(u, from, to), from, to }; S.calErr = ""; store.set("cal", S.cal);
  } catch (e) { S.calErr = String(e.message || e); console.warn("calendar: " + S.calErr); }
  drawCal();
}
/* months outside the usual range load when someone looks at them, one at a time */
const inCal = (day) => !S.cal?.from || (day >= S.cal.from && day < S.cal.to), far = {}; let farRun = Promise.resolve();
function needDays(days) {
  if (DEMO || !S.cal) return;
  [...new Set(days.filter((d) => !inCal(d)).map((d) => d.slice(0, 7)))].forEach((m) => {
    const f = (far[m] = far[m] || { at: 0 }); if (f.busy || Date.now() - f.at < (f.err ? 5e3 : 18e5)) return;
    f.busy = true; farRun = farRun.then(async () => {
      try { f.events = await getCal(store.get("calUrl", ""), m + "-01", addDays(m + "-01", 32).slice(0, 8) + "01"); f.err = ""; } catch (e) { f.err = String(e.message || e); console.warn("calendar: " + f.err); }
      f.busy = false; f.at = Date.now(); paintCalendar();
    });
  });
}
/* an event covers a day if it overlaps it; all-day events end on the morning after */
const on = (e, day) => { const a = e.s.slice(0, 10), b = e.e.slice(0, 10); if (e.a) return a <= day && (day < b || a === day); return a === day || (a < day && (day < b || (day === b && e.e.slice(11) > "00:00"))); };
const dayEvents = (day) => ((inCal(day) ? S.cal?.events : far[day.slice(0, 7)]?.events) || []).filter((e) => on(e, day)).sort((x, y) => (y.a || 0) - (x.a || 0) || (x.s < y.s ? -1 : 1));
function tint(e) { if (e.h) return HW; const names = [...new Set((S.cal?.events || []).filter((x) => !x.h).map((x) => x.c))].sort(); return TINT[Math.max(0, names.indexOf(e.c)) % TINT.length]; }
const colors = (e) => { const [b, f] = tint(e); return `background:${b};color:${f}`; };
function drawCal() { safe(drawToday); safe(drawCalendar); }
/* Mt. Bachelor at a glance, under the webcam on Home when homePanel in config.js is "bachelor" */
function drawSnap() {
  const m = CONFIG.mountains.bachelor, s = S.ski.bachelor || {}, rep = s.rep?.snow_report, c = rep?.computed || {}, d = s.wx?.[0]?.daily;
  const lifts = liftLine(s);
  const temps = m.elev.map(([n], i) => { const x = s.wx?.[i]?.current; return `<div>${esc(n)}<b>${x ? r(x.temperature_2m) + "°" : "–"}</b>${x ? `${compass(x.wind_direction_10m)} ${r(x.wind_speed_10m)}, gusts ${r(x.wind_gusts_10m)}` : "Loading"}</div>`; });
  const snow = [["Snow, 24 hours", c["24_hour"]], ["Snow, 7 days", c["7_day"]], ["Base depth", rep?.base_depth]].map(([a, b]) => `<div>${a}<b>${inch(b)}</b></div>`);
  const i0 = d ? Math.max(0, d.time.indexOf(today())) : 0, next = d ? d.time.slice(i0, i0 + 4).map((t, i) => { const v = d.snowfall_sum[i0 + i] || 0; return `<div>${i ? dfmt(t, { weekday: "short" }) : "Today"} <strong class="${v >= .05 ? "ice" : ""}">${inch(v)}</strong></div>`; }).join("") : "";
  $("today").innerHTML = `<button type="button" class="snap" data-go="3" aria-label="Open the ski page"><span class="snaph"><b>Mt. Bachelor</b>${lifts ? `<span>${lifts}</span>` : ""}</span><div class="snapg">${temps.join("")}</div><div class="snapg">${snow.join("")}</div>${next ? `<div class="snapn"><span>Snow forecast at the summit</span>${next}</div>` : ""}</button>`;
}
/* another city's weather in the same spot */
function drawCity(k) {
  const w = S.wx[k], head = (t) => `<span class="snaph"><b>${esc(CONFIG.cities[k].name)}</b><span>${esc(t)}</span></span>`, open = `<button type="button" class="snap" data-go="1" data-city="${k}">`;
  if (!w) { $("today").innerHTML = `${open}${head("Loading weather")}</button>`; return; }
  const c = w.current, { lo, hi } = hiLo(w.hourly, today()), i0 = Math.max(0, w.daily.time.indexOf(today())), dusk = w.daily.sunset[i0], up = local() > dusk, sun = up ? w.daily.sunrise[i0 + 1] : dusk;
  const cell = (a, b, t) => `<div>${a}<b>${b}</b>${t}</div>`, sm = (t) => `<small>${t}</small>`;
  const now = [cell("Now", r(c.temperature_2m) + "°", `Feels like ${r(c.apparent_temperature)}°`), cell("High", hi ? r(hi.v) + "°" : "–", hi ? `at ${hour(hi.t)}` : ""), cell("Low", lo ? r(lo.v) + "°" : "–", lo ? `at ${hour(lo.t)}` : "")];
  const more = [cell("Chance of rain", r(w.daily.precipitation_probability_max[i0]) + "%", ""), cell("Wind", r(c.wind_speed_10m) + sm(" mph"), ""), cell(up ? "Sunrise" : "Sunset", sun ? clock(sun, false) + sm(up ? " AM" : " PM") : "–", "")];
  const next = w.daily.time.slice(i0 + 1, i0 + 5).map((d) => { const x = hiLo(w.hourly, d); return x.hi ? `<div>${dfmt(d, { weekday: "short" })} <strong>${r(x.hi.v)}°</strong> ${r(x.lo.v)}°</div>` : ""; }).join("");
  $("today").innerHTML = `${open}${head(headline(w, nowIndex(w)))}<div class="snapg">${now.join("")}</div><div class="snapg">${more.join("")}</div><div class="snapn"><span>Next four days, high and low</span>${next}</div></button>`;
}
function drawToday() {
  if (CONFIG.cities[CONFIG.homePanel]) { drawCity(CONFIG.homePanel); return; }
  if (CONFIG.homePanel === "bachelor") { drawSnap(); return; }
  const box = $("today");
  if (!S.cal) { box.innerHTML = `<h2 class="lh ice">Today</h2><p class="mut" style="font-size:20px;line-height:28px;margin:6px 0 16px">${S.calErr ? "Couldn’t reach your calendar. It will keep trying." : "Your calendar isn’t connected yet."}</p><button type="button" class="btn" data-set>${S.calErr ? "Check the link" : "Connect calendar"}</button>`; return; }
  const day = today(), now = local(), all = dayEvents(day), ev = all.filter((e) => !e.h), hw = all.filter((e) => e.h), MAX = 7;
  let ne = ev.length, nh = hw.length; if (ne + nh > MAX) { ne = Math.min(ne, Math.max(4, MAX - nh)); nh = Math.min(nh, MAX - ne); }
  const cut = (a, n, f) => (a.length <= n ? a.map(f).join("") : a.slice(0, n - 1).map(f).join("") + `<button type="button" class="more" data-go="2">+${a.length - n + 1} more</button>`);
  box.innerHTML = `<h2 class="lh ice">Today</h2>${ev.length ? cut(ev, ne, (e) => `<div class="li ev${!e.a && e.e < now ? " past" : ""}"><span class="m">${e.a || e.s.slice(0, 10) < day ? "All day" : clock(e.s)}</span><span class="n ell">${esc(e.t)}</span></div>`) : `<div class="li mut">Nothing on your calendar</div>`}${hw.length ? `<h2 class="lh hwh warm">Homework due today</h2>${cut(hw, nh, (e) => `<div class="li hw"><span class="n ell">${esc(e.t)}</span><span class="m ell" style="max-width:150px">${esc(e.k || "")}</span></div>`)}` : ""}`;
}
const addMonths = (day, n) => { const d = D(day.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
/* the days on screen, off = weeks or months away from now */
function calDays(off) {
  if (S.calView === "day") return [addDays(today(), off)];
  if (S.calView === "week") { const a = addDays(today(), 7 * off); return Array.from({ length: 7 }, (_, i) => addDays(a, i)); }
  const a = addMonths(today(), off), n = Math.round((D(addMonths(a, 1)) - D(a)) / 864e5); return Array.from({ length: n }, (_, i) => addDays(a, i));
}
const calLim = () => (S.calView === "day" ? 366 : S.calView === "week" ? 104 : 48);
function calMove(n) { const L = calLim(); S.calOff = n === "0" ? 0 : Math.max(-L, Math.min(L, S.calOff + +n)); safe(drawCalendar); }
function setCalView(v) {
  if (v !== S.calView) { /* stay near the same dates */
    const days = calDays(S.calOff), t = today(), a = days.includes(t) ? t : days[0];
    S.calOff = !S.calOff ? 0 : v === "day" ? Math.round((D(a) - D(t)) / 864e5) : v === "month" ? (+a.slice(0, 4) - +t.slice(0, 4)) * 12 + +a.slice(5, 7) - +t.slice(5, 7) : Math.floor((D(a) - D(t)) / 6048e5);
  }
  S.calView = v; store.set("calView", v); const L = calLim(); S.calOff = Math.max(-L, Math.min(L, S.calOff)); safe(drawCalendar);
}
/* tap a day in week or month view to see just that day */
function openDay(day) { S.calView = "day"; store.set("calView", "day"); S.calOff = Math.max(-366, Math.min(366, Math.round((D(day) - D(today())) / 864e5))); safe(drawCalendar); }
function drawCalendar() {
  const days = calDays(S.calOff); needDays(days); if (S.calOff) needDays(calDays(S.calOff + Math.sign(S.calOff))); /* get the next one ready */
  paintCalendar();
}
function paintCalendar() {
  const wk = S.calView === "week", day = S.calView === "day", tod = today(), days = calDays(S.calOff), w = S.calView, md = (d) => dfmt(d, { month: "short", day: "numeric" });
  const wait = days.filter((d) => !inCal(d)).map((d) => far[d.slice(0, 7)] || {}), note = !S.cal ? "" : wait.some((f) => f.busy && !f.events) ? "Loading" : wait.some((f) => f.err && !f.events) ? "Couldn’t load these days" : "";
  const arrow = (n, label, d) => `<button type="button" class="arr" data-cal="${n}" aria-label="${label}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></button>`;
  const nav = `<button type="button" class="tdy" data-cal="0" ${S.calOff ? "" : 'style="visibility:hidden"'}>Today</button>${arrow(-1, "Previous " + w, "M15 5l-7 7 7 7")}${arrow(1, "Next " + w, "M9 5l7 7-7 7")}`;
  const title = day ? dfmt(days[0], { weekday: "long", month: "long", day: "numeric" }) : wk ? `${md(days[0])} to ${md(days[6])}` : dfmt(days[0], { month: "long", year: "numeric" });
  const head = `<div class="row"><h1 class="title">${title}${note ? `<span class="mut" style="margin-left:18px;font-size:18px;letter-spacing:0;font-weight:400">${note}</span>` : ""}</h1><div class="row" style="gap:12px">${S.cal ? nav : ""}<div class="seg" style="margin-left:8px" role="group" aria-label="Calendar view"><button type="button" data-view="day" aria-pressed="${day}">Day</button><button type="button" data-view="week" aria-pressed="${wk}">Week</button><button type="button" data-view="month" aria-pressed="${S.calView === "month"}">Month</button></div></div></div>`;
  if (!S.cal) { $("calendar").innerHTML = head + `<div class="empty"><p class="mut">${S.calErr ? "Couldn’t reach your calendar. It will keep trying." : "Your calendar isn’t connected yet."}</p><button type="button" class="btn" data-set>${S.calErr ? "Check the link" : "Connect calendar"}</button></div>`; return; }
  $("calendar").innerHTML = head + (day ? dayView(days[0], tod) : wk ? week(days, tod) : month(days[0], tod));
}
function dayView(day, tod) {
  const all = dayEvents(day), isAll = (e) => e.a || (e.s.slice(0, 10) < day && e.e.slice(0, 10) > day);
  const allDay = all.filter(isAll), timed = all.filter((e) => !isAll(e));
  const strip = allDay.length
    ? `<div class="dstrip">${allDay.map((e) => `<div class="dchip ell" style="${colors(e)}">${e.h ? "Homework · " : ""}${esc(e.t)}${e.k ? ` <span style="opacity:.75">${esc(e.k)}</span>` : ""}</div>`).join("")}</div>`
    : all.length ? "" : `<p class="mut" style="margin:12px 0 0;font-size:20px">Nothing on your calendar this day.</p>`;
  const st = (e) => (e.s.slice(0, 10) < day ? 0 : mins(e.s)), en = (e) => (e.e.slice(0, 10) > day ? 1440 : Math.max(mins(e.e), st(e) + 15));
  let a = 7, b = 22; timed.forEach((e) => { a = Math.min(a, Math.floor(st(e) / 60)); b = Math.max(b, Math.min(24, Math.ceil(en(e) / 60))); });
  const H = 568 - (allDay.length ? 52 : 0), px = H / ((b - a) * 60), step = b - a > 15 ? 2 : 1;
  const items = timed.map((e) => ({ e, s: st(e), f: en(e) })).sort((x, y) => x.s - y.s || y.f - x.f);
  const lanes = []; let group = [], gEnd = -1; const done = (g) => { const n = Math.max(...g.map((x) => x.lane)) + 1; g.forEach((x) => (x.n = n)); };
  items.forEach((x) => { if (x.s >= gEnd && group.length) { done(group); group = []; lanes.length = 0; } let k = lanes.findIndex((z) => z <= x.s); if (k < 0) k = lanes.length; lanes[k] = x.f; x.lane = k; gEnd = Math.max(group.length ? gEnd : -1, x.f); group.push(x); }); if (group.length) done(group);
  let lines = ""; for (let hr = a; hr < b; hr += step) lines += `<div class="hr" style="top:${(hr - a) * 60 * px}px">${hr % 12 || 12} ${hr < 12 ? "AM" : "PM"}</div>`;
  const now = local().slice(0, 10) === day && mins(local()) >= a * 60 && mins(local()) < b * 60 ? `<div class="nowline" style="top:${(mins(local()) - a * 60) * px}px"></div>` : "";
  const blocks = items.map((x) => { const hgt = Math.max(30, (x.f - x.s) * px - 4), w = 100 / x.n; return `<div class="dayb" style="top:${(x.s - a * 60) * px + 2}px;height:${hgt}px;left:calc(${x.lane * w}% + 4px);width:calc(${w}% - 8px);${colors(x.e)}"><b class="ell">${esc(x.e.t)}</b>${hgt > 44 ? `<span>${clock(x.e.s)} – ${clock(x.e.e)}</span>` : ""}</div>`; }).join("");
  return `<div style="margin-top:14px">${strip}<div style="position:relative;height:${H}px;margin-top:10px"><div style="position:absolute;inset:0">${lines}${now}</div><div style="position:absolute;left:64px;right:0;top:0;bottom:0">${blocks}</div></div></div>`;
}
function week(days, tod) {
  const per = days.map(dayEvents), isAll = (e, d) => e.a || (e.s.slice(0, 10) < d && e.e.slice(0, 10) > d), alls = per.map((l, i) => l.filter((e) => isAll(e, days[i]))), timed = per.map((l, i) => l.filter((e) => !isAll(e, days[i])));
  const nAll = Math.min(3, Math.max(0, ...alls.map((l) => l.length))), H = 582 - nAll * 30 - (nAll ? 6 : 0);
  const st = (e, d) => (e.s.slice(0, 10) < d ? 0 : mins(e.s)), en = (e, d) => (e.e.slice(0, 10) > d ? 1440 : Math.max(mins(e.e), st(e, d) + 15));
  let a = 8, b = 21; timed.forEach((l, i) => l.forEach((e) => { a = Math.min(a, Math.floor(st(e, days[i]) / 60)); b = Math.max(b, Math.min(24, Math.ceil(en(e, days[i]) / 60))); }));
  const px = H / (b - a) / 60, step = b - a > 15 ? 2 : 1;
  const heads = days.map((d) => `<div class="wh${d === tod ? " td" : ""}" data-day="${d}" role="button" tabindex="0">${dfmt(d, { weekday: "short" })} <b>${+d.slice(8)}</b></div>`).join("");
  const ad = nAll ? `<div class="wk" style="height:${nAll * 30 + 6}px"><div></div>${alls.map((l) => `<div style="padding:0 5px;min-width:0">${(l.length > nAll ? l.slice(0, nAll - 1) : l).map((e) => `<div class="chip ell" style="${colors(e)}">${esc(e.t)}</div>`).join("")}${l.length > nAll ? `<div class="chip mut">+${l.length - nAll + 1} more</div>` : ""}</div>`).join("")}</div>` : "";
  let lines = ""; for (let h = a; h < b; h += step) lines += `<div class="hr" style="top:${(h - a) * 60 * px}px">${h % 12 || 12} ${h < 12 ? "AM" : "PM"}</div>`;
  const cols = timed.map((l, i) => {
    const d = days[i], lanes = [], items = l.map((e) => ({ e, s: st(e, d), f: en(e, d) })); let group = [], gEnd = -1; const done = (g) => { const n = Math.max(...g.map((x) => x.lane)) + 1; g.forEach((x) => (x.n = n)); };
    items.forEach((x) => { if (x.s >= gEnd && group.length) { done(group); group = []; lanes.length = 0; } let k = lanes.findIndex((z) => z <= x.s); if (k < 0) k = lanes.length; lanes[k] = x.f; x.lane = k; gEnd = Math.max(group.length ? gEnd : -1, x.f); group.push(x); }); if (group.length) done(group);
    return `<div class="col${d === tod ? " td" : ""}" data-day="${d}">${items.map((x) => { const hgt = Math.max(24, (x.f - x.s) * px - 4), w = 100 / x.n; return `<div class="evb" style="top:${(x.s - a * 60) * px + 2}px;height:${hgt}px;left:calc(${x.lane * w}% + 4px);width:calc(${w}% - 8px);${hgt < 34 ? "padding:2px 9px;white-space:nowrap;" : ""}${colors(x.e)}">${esc(x.e.t)}${hgt > 52 && x.n === 1 ? `<small>${clock(x.e.s, false)}</small>` : ""}</div>`; }).join("")}</div>`;
  }).join("");
  return `<div class="wk" style="margin-top:8px"><div></div>${heads}</div>${ad}<div style="position:relative;height:${H}px;overflow:hidden">${lines}<div class="wk" style="position:absolute;inset:0"><div></div>${cols}</div></div>`;
}
function month(first, tod) {
  const start = addDays(first, -D(first).getUTCDay()), last = addDays(addDays(first, 32).slice(0, 8) + "01", -1), n = Math.ceil((D(first).getUTCDay() + +last.slice(8)) / 7), h = Math.floor(592 / n), fit = Math.floor((h - 40) / 30);
  let c = ""; for (let i = 0; i < n * 7; i++) { const d = addDays(start, i), out = d.slice(0, 7) !== first.slice(0, 7), l = out ? [] : dayEvents(d), show = l.length > fit ? l.slice(0, fit - 1) : l; c += `<div class="cell${out ? " out" : ""}${d === tod ? " td" : ""}" style="height:${h}px" data-day="${d}"><span class="num">${+d.slice(8)}</span>${show.map((e) => `<div class="chip ell" style="${colors(e)}">${esc(e.t)}</div>`).join("")}${l.length > show.length ? `<div class="chip mut">+${l.length - show.length} more</div>` : ""}</div>`; }
  return `<div class="mo" style="margin-top:14px">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => `<div class="mut" style="height:28px;padding-left:12px;font-size:17px">${x}</div>`).join("")}${c}</div>`;
}

/* ---------- moving around ---------- */
const SCREENS = ["home", "weather", "calendar", "ski", "training"];
document.querySelector("nav").innerHTML = ["Home", "Weather", "Calendar", "Ski", "Training"].map((n, i) => `<button type="button" data-go="${i}">${n}</button>`).join("") + '<span id="stale"></span>';
const shown = (i) => i >= 0 && i < SCREENS.length && !HIDE.has(SCREENS[i]);
function drawNav() { document.querySelectorAll("nav button").forEach((b, n) => { b.hidden = !shown(n); }); }
drawNav();
/* the next screen that way, skipping any that are turned off */
function step(d) { let i = S.screen + d; while (i > 0 && i < SCREENS.length && !shown(i)) i += d; if (shown(i)) go(i); }
function go(i) {
  if (!shown(i)) return;
  if (camView && i !== 3) showCams("");
  S.screen = i; $("pager").style.transform = `translateX(${-1280 * S.screen}px)`;
  SCREENS.forEach((id, n) => { $(id).inert = n !== S.screen; }); document.querySelectorAll("nav button").forEach((b, n) => (n === S.screen ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  cams.forEach((c) => c.sync()); dispatchEvent(new Event("screen"));
}
let swiped = 0;
/* early = act as soon as the finger has gone far enough, without waiting for it to lift */
function swipe(el, fn, stop, early) {
  let x = null, y = 0, id = null, did = false;
  const check = (e) => { const dx = (e.clientX - x) / scale, dy = (e.clientY - y) / scale; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { x = null; did = true; swiped = Date.now(); fn(dx < 0 ? 1 : -1); } };
  el.addEventListener("pointerdown", (e) => { if (stop) e.stopPropagation(); if (!e.isPrimary) return; x = e.clientX; y = e.clientY; id = e.pointerId; did = false; });
  if (early) addEventListener("pointermove", (e) => { if (x != null && e.pointerId === id) check(e); });
  addEventListener("pointerup", (e) => { if (e.pointerId !== id) return; if (x != null) check(e); else if (did) swiped = Date.now(); /* so letting go isn't taken for a tap */ x = null; did = false; });
  addEventListener("pointercancel", () => { x = null; did = false; });
}
let scale = 1;
function fit() { scale = Math.min(innerWidth / 1280, innerHeight / 800) || 1; $("stage").style.transform = `translate(${(innerWidth - 1280 * scale) / 2}px,${(innerHeight - 800 * scale) / 2}px) scale(${scale})`; }
addEventListener("resize", fit); fit();
document.addEventListener("click", (e) => {
  if (Date.now() - swiped < 350) { e.preventDefault(); e.stopPropagation(); return; }
  const b = e.target.closest("[data-go],[data-city],[data-mtn],[data-view],[data-set],[data-cams],[data-cam],[data-cal],[data-day],[data-more],[data-rot],[data-train]");
  if (!b) { const c = cams.find((c) => !c.all && c.box.contains(e.target)); if (c) openGrid(c.mtn); return; } const d = b.dataset;
  if (d.go) { if (d.city) setCity(d.city); go(+d.go); } else if (d.train) { T.view = d.train; safe(drawTraining); } else if (d.city) setCity(d.city); else if (d.mtn) setMtn(d.mtn); else if (d.view) setCalView(d.view); else if (d.cal) calMove(d.cal); else if (d.day) openDay(d.day); else if ("rot" in d) setRotate(); else if ("more" in d) showCams(camView === "more" ? "" : "more"); else if ("set" in d) openSet(); else if ("cams" in d) showCams(camView === "all" ? "" : "all"); else if (d.cam) showCams("one", +d.cam);
}, true);
document.addEventListener("dragstart", (e) => e.preventDefault());

/* ---------- settings (hold the clock) ---------- */
let hold; const ck = $("clock");
ck.addEventListener("pointerdown", () => { hold = setTimeout(openSet, 900); });
["pointerup", "pointerleave", "pointercancel"].forEach((n) => ck.addEventListener(n, () => clearTimeout(hold)));
ck.addEventListener("keydown", (e) => { if (e.key === "Enter") openSet(); });
ck.addEventListener("contextmenu", (e) => e.preventDefault());
function openSet() { $("calurl").value = store.get("calUrl", ""); $("livev").checked = S.live; $("mogulv").checked = store.get("mogul", true); $("setmsg").textContent = S.calErr ? "Last try failed: " + S.calErr : ""; $("set").hidden = false; }
$("setx").onclick = () => { $("set").hidden = true; };
const goodLink = (u) => !u || /^https:\/\/script\.google\.com\/.+/.test(u);
$("set").firstElementChild.onsubmit = async (e) => {
  e.preventDefault(); const u = $("calurl").value.trim();
  if (!goodLink(u)) { $("setmsg").textContent = "That should start with https://script.google.com/"; return; }
  store.set("calUrl", u); S.live = $("livev").checked; store.set("live", S.live); store.set("mogul", $("mogulv").checked); Mogul.sync(); cams.forEach((c) => { c.bad = {}; c.sync(); });
  $("setmsg").textContent = u ? "Checking your calendar" : ""; S.calErr = ""; await loadCal();
  if (S.calErr) $("setmsg").textContent = "Couldn’t connect: " + S.calErr; else $("set").hidden = true;
};
/* the link can also arrive once after a #, which browsers never send to the website */
{ const m = location.hash.match(/^#cal=(.+)$/); if (m) { const u = decodeURIComponent(m[1]); if (goodLink(u)) store.set("calUrl", u); history.replaceState(null, "", location.pathname + location.search); } }

/* ---------- snow report details ---------- */
const STATIONS = [["summit", "Summit"], ["northwest", "Northwest"], ["cloudChaser", "Cloudchaser"], ["pine", "Pine Marten"], ["sunrise", "Sunrise"], ["snowplot", "Snow stake"]];
/* an iced-up sensor reads zero, then throws one huge gust when it breaks free: skip both */
const okWind = (x) => x.wind_max_mph > 0 && !(x.wind_max_mph > 70 && x.wind_max_mph > 4 * (x.wind_avg_mph || 0));
function drawMore() {
  const m = CONFIG.mountains[S.mtn], s = S.ski[S.mtn] || {}, rep = s.rep || {}, c = rep.snow_report?.computed || {}, st = rep.stations || {};
  const deg = (v) => (v == null ? "–" : r(v) + "°"), have = STATIONS.filter(([k]) => st[k]?.length);
  const table = (head, rows) => `<table class="tb"><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((x) => `<tr>${x.map((y, i) => (i ? `<td>${y}</td>` : `<th>${y}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
  let now;
  if (have.length) { /* real readings; the times in this file are already Pacific */
    const at = have.map(([k]) => st[k][st[k].length - 1].t).sort().pop().slice(0, 16), dd = at.slice(0, 10);
    const rows = have.map(([k, name]) => {
      const l = st[k], x = l[l.length - 1], t = l.map((y) => y.temp_f).filter((v) => v != null), g = l.filter(okWind).map((y) => y.wind_max_mph), wind = okWind(x);
      return [name, deg(x.temp_f), t.length ? `${deg(Math.min(...t))} to ${deg(Math.max(...t))}` : "–", wind ? `${compass(x.wind_dir)} ${r(x.wind_avg_mph)}` : "–", wind ? r(x.wind_max_mph) : "–", g.length ? r(Math.max(...g)) : "–"];
    });
    const dep = (st.snowplot || []).map((x) => x.depth).filter((v) => v != null), ch = dep.length > 1 ? dep[dep.length - 1] - dep[0] : null;
    now = `<h2 class="sh">Weather stations<span style="font-weight:400"> · measured ${dd === today() ? "today" : dfmt(dd, { weekday: "long" })} at ${clock(at)}</span></h2>${table(["", "Temp", "Last 24 hours", "Wind mph", "Gusts", "Top gust, 24 hours"], rows)}${ch == null ? "" : `<p class="mn">Snow depth sensor: <b>${inch(dep[dep.length - 1])}</b>, ${Math.abs(ch) < .5 ? "about the same as" : `${ch > 0 ? "up" : "down"} ${inch(Math.abs(ch))} from`} 24 hours ago</p>`}`;
  } else now = `<h2 class="sh">Right now by elevation<span style="font-weight:400"> · from the forecast</span></h2>${table(["", "Elevation", "Temp", "Wind mph", "Gusts"], m.elev.map(([n, ft], i) => { const x = s.wx?.[i]?.current; return [esc(n), ft.toLocaleString() + " ft", deg(x?.temperature_2m), x ? `${compass(x.wind_direction_10m)} ${r(x.wind_speed_10m)}` : "–", x ? r(x.wind_gusts_10m) : "–"]; }))}`;
  const w = s.wx?.[0], d = w?.daily; let week = "";
  if (d) {
    const ft = /ft/.test(w.hourly_units?.freezing_level_height || "") ? 1 : 3.28084, fz = d.time.map((t) => { const i = w.hourly.time.indexOf(t + "T12:00"), v = i < 0 ? null : w.hourly.freezing_level_height[i]; return v == null ? "–" : (Math.max(0, Math.round(v * ft / 100)) * 100).toLocaleString(); });
    week = `<h2 class="sh">Next 7 days at the summit</h2>${table(["", ...d.time.map((t) => (t === today() ? "Today" : dfmt(t, { weekday: "short" })))], [["High", ...d.time.map((t, i) => deg(d.temperature_2m_max?.[i]))], ["Low", ...d.time.map((t, i) => deg(d.temperature_2m_min?.[i]))], ["New snow", ...d.snowfall_sum.map((v) => (v >= .05 ? `<span class="ice">${inch(v)}</span>` : inch(v)))], ["Top gust, mph", ...d.time.map((t, i) => r(d.wind_gusts_10m_max?.[i]))], ["Freezing level, ft", ...fz]])}`;
  }
  const tot = [["Overnight", rep.snow_report?.overnight], ["24 hours", c["24_hour"]], ["48 hours", c["48_hour"]], ["72 hours", c["72_hour"]], ["7 days", c["7_day"]], ["30 days", c["30_day"]], ["Base depth", rep.snow_report?.base_depth]].filter((x) => x[1] != null);
  const lifts = realLifts(rep.lifts), open = (l) => /^open/i.test(l.status || ""), tr = rep.trails || {};
  const secs = (tr.sections || []).map((x) => { const n = (x.meta || "").match(/(\d+)\s*\/\s*(\d+)/); return n ? `${esc(x.name)} ${n[1]} of ${n[2]}` : ""; }).filter(Boolean);
  $("skmore").innerHTML = `<section>${now}${week}</section><section><h2 class="sh">New snow</h2><div class="tot4">${tot.map(([a, b]) => `<div>${a}<b>${inch(b)}</b></div>`).join("")}</div><h2 class="sh">Lifts<span style="font-weight:400"> · ${lifts.filter(open).length} of ${lifts.length} open</span></h2><div class="lifts">${lifts.map((l) => `<div class="${open(l) ? "op" : ""}"><i></i><span class="ell">${esc(l.name)}</span><small>${esc(((w) => (w ? w[0].toUpperCase() + w.slice(1) : "–"))(liftDay(s, l).word))}</small></div>`).join("")}</div>${tr.winter_total ? `<h2 class="sh">Trails</h2><p class="mn" style="margin-top:4px"><b>${tr.winter_open ?? "–"}</b> of ${tr.winter_total} open${tr.groomed != null ? `, <b>${tr.groomed}</b> groomed` : ""}${secs.length ? "<br>" + secs.join("<br>") : ""}</p>` : ""}</section>`;
}

/* ---------- all webcams (Ski page): photos of every camera, tap one to watch it ---------- */
let camView = "", bigCam = null; // "" = snow report, "more" = details, "all" = every camera, "one" = one big camera
const rot = { timer: null, n: 0, grid: false, on: store.get("rotate", true) }; // n = cameras shown so far, grid = the grid is up as part of the slideshow
function showCams(view, i, auto) {
  camView = view; rot.grid = view === "all" && !!auto; if (view !== "one" && !rot.grid) rot.n = 0;
  $("skig").hidden = view !== ""; $("camall").hidden = view !== "all"; $("camone").hidden = view !== "one"; $("skmore").hidden = view !== "more";
  $("morego").hidden = view === "all" || view === "one"; $("morego").textContent = view === "more" ? "Snow report" : "Details";
  $("camgo").textContent = view === "" || view === "more" ? "Webcams" : view === "all" ? "Snow report" : "All webcams";
  drawRotate(); if (view === "all" && !auto) drawCams();
  if (view === "one") { if (!bigCam) { bigCam = new Camera($("camone"), S.mtn, 3, i, true); bigCam.onShow = bigCam.onLive = armRotate; bigCam.onFail = nextCam; cams.push(bigCam); } else { bigCam.mtn = S.mtn; bigCam.show(i); } }
  skiCam.paused = view !== ""; if (bigCam) bigCam.paused = view !== "one"; armRotate(); cams.forEach((c) => c.sync()); safe(drawSki); dispatchEvent(new Event("screen"));
}
/* a tap on the webcam on Home or Ski: every camera of that mountain */
function openGrid(m) { if (!shown(3)) return; if (S.mtn !== m) setMtn(m); go(3); showCams("all"); }
function setRotate() { rot.on = !rot.on; store.set("rotate", rot.on); if (rot.grid) showCams("all"); else { drawRotate(); armRotate(); } }
function drawRotate() { const b = $("rotgo"); b.hidden = camView !== "one" && !rot.grid; b.textContent = rot.on ? "Stop rotating" : "Rotate"; }
/* slideshow: starts when a camera is opened. Live cameras get their time once the video is really showing. */
function armRotate() {
  clearTimeout(rot.timer); const s = CONFIG.camSeconds * 1000;
  if (rot.grid) { rot.timer = setTimeout(() => showCams("one", nextIndex()), s); return; }
  if (camView !== "one" || !bigCam || !rot.on) return;
  const c = bigCam.cam, live = S.live && c.yt && !(bigCam.bad[c.yt] > Date.now());
  rot.timer = setTimeout(nextCam, live && !bigCam.seen ? 35000 : s);
}
function nextIndex() { const l = bigCam.list(), n = l.length; for (let k = 1; k <= n; k++) { const i = (bigCam.i + k) % n; if (!dead(l[i])) return i; } return (bigCam.i + 1) % n; }
function nextCam() {
  if (!rot.on) return;
  if (camView !== "one" || document.hidden) { armRotate(); return; }
  if (++rot.n % CONFIG.gridEvery === 0) showCams("all", 0, true); else bigCam.show(nextIndex());
}
/* Is a camera black or offline? The camera sites don't let a page read their pictures, so a tiny
   public copy comes from the wsrv.nl image service. If that can't be reached, the camera counts as fine. */
const camState = {}, stateKey = (c) => c.yt || c.img || "mtn" + c.mtn, dead = (c) => camState[stateKey(c)] || "";
async function isBlank(u) {
  const im = new Image(); im.crossOrigin = "anonymous"; im.src = "https://wsrv.nl/?w=48&h=27&fit=fill&output=png&url=" + encodeURIComponent(u); await im.decode();
  const cv = document.createElement("canvas"); cv.width = 48; cv.height = 27; const x = cv.getContext("2d"); x.drawImage(im, 0, 0, 48, 27);
  const d = x.getImageData(0, 4, 38, 23).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]); /* skips the time and logo */
  const m = v.reduce((a, b) => a + b) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); v.sort((a, b) => a - b);
  return v[Math.floor(v.length * .95)] < 35 || sd < 2.5;
}
const allCams = () => Camera.prototype.list.call({ mtn: S.mtn, all: true });
function drawCams() {
  const l = allCams(); $("camall").className = l.length > 9 ? "many" : "";
  $("camall").innerHTML = l.map((c, i) => `<button type="button" data-cam="${i}" aria-label="Watch ${esc(c.name)}"><span class="ph"><span class="off">Loading camera</span><img alt="" hidden><em hidden></em></span><b>${esc(c.name)}</b><small>${esc(c.where)}</small></button>`).join(""); camPhotos();
}
function camPhotos() {
  const l = allCams(); document.querySelectorAll("#camall button").forEach((b, i) => {
    const c = l[i]; if (!c) return; const img = b.querySelector("img"), off = b.querySelector(".off"), em = b.querySelector("em"), srcs = photosOf(c, l.length > 9);
    const mark = (t) => { camState[stateKey(c)] = t; b.classList.toggle("dead", !!t); em.hidden = t !== "Too dark"; em.textContent = t; };
    const next = () => { const u = srcs.shift(); if (u) img.src = u; else { img.hidden = true; off.textContent = "Offline"; mark("Offline"); } };
    img.onload = () => { if (img.naturalWidth <= 120) return next(); img.hidden = false; isBlank(img.src).then((x) => mark(x ? "Too dark" : ""), () => mark("")); };
    img.onerror = next; next();
  });
}

/* ---------- keep it fresh ---------- */
function drawStale() { const m = Math.round((Date.now() - S.ok) / 6e4); $("stale").textContent = m >= 60 ? `Offline for ${m < 120 ? m + " minutes" : Math.floor(m / 60) + " hours"}` : ""; }
let last = "";
function tick() {
  const n = local(); if (n === last) return; const newHour = n.slice(0, 13) !== last.slice(0, 13); last = n;
  $("clock").textContent = clock(n, false); $("date").textContent = dfmt(n.slice(0, 10), { weekday: "long", month: "long", day: "numeric" });
  safe(drawToday); drawStale(); if (newHour) { drawWeather(); safe(drawSki); safe(drawCalendar); if (typeof drawTraining === "function") safe(drawTraining); /* its file loads after this one */ }
  if (n.endsWith("T04:00") && performance.now() > 36e5 && navigator.onLine) location.reload();
}
const cams = [], [homeEl, skiEl] = document.querySelectorAll("[data-camera]");
cams.push(new Camera(homeEl, CONFIG.homeCam, 0), new Camera(skiEl, S.mtn, 3)); const skiCam = cams[1];
swipe($("pager"), step);
go(0); tick(); setInterval(tick, 1000); drawWeather(); safe(drawSki);
loadWeather().then(() => cams.forEach((c) => c.sync())); loadSki(); loadStations(); loadCal();
const every = (m, f) => setInterval(f, m * 6e4);
every(CONFIG.weatherMinutes, () => { loadWeather(); loadSki(); }); every(CONFIG.stationMinutes, loadStations); every(CONFIG.calendarMinutes, loadCal);
every(CONFIG.photoMinutes, () => { cams.forEach((c) => { if (!c.playing && !c.paused) c.photo(); c.sync(); }); if (camView === "all" || camView === "one") camPhotos(); });
addEventListener("online", () => { loadWeather(); loadSki(); loadStations(); loadCal(); });
document.addEventListener("visibilitychange", () => cams.forEach((c) => c.sync()));
let idle;
function goHome() {
  if (!$("set").hidden) return;
  if (camView === "one" || camView === "all") return; /* webcams stay up until someone leaves them */
  if (camView) showCams(""); if (S.calOff) calMove("0"); go(0); setCity(CONFIG.homeCity);
}
const wake = () => { clearTimeout(idle); idle = setTimeout(goHome, CONFIG.homeAfterMinutes * 6e4); };
addEventListener("pointerdown", wake, true); wake();

/* ---------- after a reload, go back to the screen that was up ---------- */
const saveSpot = () => store.set("spot", { at: Date.now(), screen: S.screen, city: S.city, off: S.calOff, cam: rot.grid ? "one" : camView, i: bigCam ? bigCam.i : 0 });
{
  const p = store.get("spot", null);
  if (p && Date.now() - p.at < 10 * 6e4) { /* older than that means it was off, so start on Home */
    if (CONFIG.cities[p.city]) setCity(p.city);
    if (p.off) { S.calOff = p.off; safe(drawCalendar); }
    go(p.screen || 0);
    if (S.screen === 3 && p.cam) { if (p.cam === "one") { showCams("all"); showCams("one", Math.min(p.i || 0, allCams().length - 1)); } else showCams(p.cam); }
  }
  setInterval(saveSpot, 5000); addEventListener("pagehide", saveSpot);
}
