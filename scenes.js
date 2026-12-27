"use strict";
/* The full-screen answers. Each one draws from the same data as the pages, and returns "" when it has nothing to show,
   so the answer falls back to words. m = { question, text } from the voice assistant. */
const SCENES = (() => {
  const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"], count = (n) => NUM[n] || String(n);
  const at = (css, body, cls = "") => `<div class="ab ${cls}" style="${css}">${body}</div>`;
  const guy = (x, y, w, pose, prop = "", more = "") => at(`left:${x}px;top:${y}px;width:${w}px;height:${Math.round(w * 7 / 6)}px;${more}`, figure(pose, prop), "drop");
  const top = (m) => (m.question ? `<div class="q ell">${esc(m.question)}</div>` : "");
  const cap = (m, or = "") => esc(m.text || or);
  const rnd = (i, k) => { const v = Math.sin((i + 1) * k) * 9999; return v - Math.floor(v); };
  function falling(kindOf) {
    let o = "";
    for (let i = 0; i < CONFIG.flakes; i++) {
      const rain = kindOf === "rain", w = rain ? 3 : 6 + Math.round(rnd(i, 2.9) * 8), t = rain ? .9 + rnd(i, 3.1) * .5 : 7 + rnd(i, 3.1) * 6;
      o += `<div class="fl" style="left:${Math.round(560 + rnd(i, 7.3) * 720)}px;width:${w}px;height:${rain ? 26 : w}px;background:${rain ? "#8FD6F2" : "#EAF2F5"};--dx:${rain ? -20 : Math.round(-60 + rnd(i, 4.4) * 90)}px;animation:scFall ${t.toFixed(2)}s linear -${(rnd(i, 5.7) * t).toFixed(2)}s infinite"></div>`;
    }
    return o;
  }

  const strip = (list) => list.map(([a, b, c]) => `<div><div style="font-size:20px;line-height:26px;color:#C2D0D8">${esc(a)}</div><div style="font-size:40px;line-height:48px;font-weight:300">${b}</div><div style="font-size:18px;line-height:24px;color:#A6E0F7">${c}</div></div>`).join("");
  function weather(city, m) {
    const c = CONFIG.cities[city] ? city : CONFIG.homeCity, w = S.wx[c]; if (!w) return "";
    const i0 = nowIndex(w), { lo, hi } = hiLo(w.hourly, today());
    const hours = Array.from({ length: 6 }, (_, n) => i0 + n * 2).filter((i) => w.hourly.time[i]).map((i, n) => [n ? hour(w.hourly.time[i]) : "Now", r(n ? w.hourly.temperature_2m[i] : w.current.temperature_2m) + "°", r(w.hourly.precipitation_probability[i]) + "%"]);
    return sky(w.current, headline(w, i0), CONFIG.cities[c].name, hours, m, hi ? `High ${r(hi.v)}°, low ${r(lo.v)}°.` : "");
  }
  /* weather at a ski area: the middle of the mountain is the big number, then the top, the base and the next days at the top */
  function peak(mtn, m) {
    const M = CONFIG.mountains[mtn], w = S.ski[mtn]?.wx, at = (i) => w?.[i]?.current; if (!M || !at(0) || !at(1) || !at(2)) return "";
    const d = w[0].daily, i0 = Math.max(0, d.time.indexOf(today())), spot = (i) => [M.elev[i][0], r(at(i).temperature_2m) + "°", `Gusts ${r(at(i).wind_gusts_10m)}`];
    const days = d.time.slice(i0, i0 + 4).map((t, n) => [n ? dfmt(t, { weekday: "short" }) : "Today", r(d.temperature_2m_max[i0 + n]) + "°", `${inch(d.snowfall_sum[i0 + n])} snow`]);
    return sky(at(1), kind(at(1).weather_code)[1], `${M.name}, ${M.elev[1][0]}`, [spot(0), spot(2), ...days], m, "");
  }
  /* cur = the weather now, cols = the row along the bottom */
  function sky(cur, title, place, cols, m, or) {
    const k = kind(cur.weather_code)[0], day = !!cur.is_day;
    const wet = k === "rain" || k === "snow", grey = wet || k === "cloud" || k === "fog";
    const L = !day ? ["#0D1722", "#182836", "#9DB2BF", "#1D303D"] : k === "rain" ? ["#121D27", "#1D2E3C", "#2B4152", "#233A3F"] : k === "sun" || k === "part" ? ["#1D3A50", "#30536C", "#EAF2F5", "#2D5360"] : ["#142430", "#22394A", "#DCE9EF", "#2B4557"];
    const svg = (inner) => `<svg class="ab" style="left:0;top:0" width="1280" height="800" viewBox="0 0 1280 800" aria-hidden="true">${inner}</svg>`;
    const light = grey ? "" : day ? '<circle cx="980" cy="230" r="74" fill="#FFCF8F"/><g stroke="#FFB27A" stroke-width="8" stroke-linecap="round"><path d="M980 132V108M1078 230h24M1049 161l17-17M1049 299l17 17M911 161l-17-17"/></g>' : '<path d="M1010 140a80 80 0 1 0 74 112a66 66 0 0 1-74-112z" fill="#DCE9EF"/><g fill="#A9BBC5"><circle cx="720" cy="130" r="3"/><circle cx="830" cy="90" r="2.500"/><circle cx="1150" cy="150" r="3"/><circle cx="1200" cy="300" r="2.500"/><circle cx="660" cy="240" r="2.500"/></g>';
    const clouds = grey || k === "part" ? `<g transform="translate(640 112)"><path d="M70 150a50 50 0 0 1 4-100a84 84 0 0 1 156-14a62 62 0 0 1 98 44a36 36 0 0 1-4 70z" fill="${day ? "#3A5468" : "#2A3D4C"}"/>${grey ? `<path d="M370 170a38 38 0 0 1 2-76a66 66 0 0 1 124-10a46 46 0 0 1 74 34a27 27 0 0 1-4 52z" fill="${day ? "#324A5C" : "#243542"}"/>` : ""}</g>` : "";
    const on = k === "rain" ? "umbrella" : k === "sun" && day ? "shades" : k === "snow" && season() === "winter" ? "goggles" : "";
    return `<div class="ab" style="inset:0;background:${L[0]}"></div>`
      + svg(`${light}<path d="M420 640L700 380L800 250Q850 200 905 252L1010 385L1280 600V800H420z" fill="${L[1]}"/><path d="M728 344L800 250Q850 200 905 252L978 344L930 322L895 356L852 318L806 352L772 326z" fill="${L[2]}"/>${clouds}`)
      + (wet ? falling(k) : "") + svg(`<path d="M0 640C220 560 420 640 640 600S1010 500 1280 590V800H0z" fill="${L[3]}"/>`) + top(m)
      + at("left:64px;top:104px;width:600px", `<div style="margin-left:-8px;font-size:184px;line-height:168px;font-weight:200;letter-spacing:-8px">${r(cur.temperature_2m)}°</div><h1 style="margin-top:14px;font-size:42px;line-height:50px;font-weight:400;letter-spacing:-.6px">${esc(title)} <span class="mut" style="font-size:26px;letter-spacing:0">${esc(place)}</span></h1><p class="cap" style="margin-top:8px">${cap(m, or)}</p>`, "in")
      + guy(890, 352, 180, on === "umbrella" ? "idle" : "wave", on)
      + at("left:64px;right:64px;bottom:26px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));text-align:center", strip(cols), "in");
  }

  /* the day as a line of blocks, with Mogul hopping along to what's next */
  let steps = [], walkT;
  function day(d, m) {
    if (!S.cal) return ""; const now = local(), t = /^\d{4}-\d\d-\d\d$/.test(d || "") ? d : today(), isToday = t === today(); if (!inCal(t)) return "";
    const all = dayEvents(t).filter((e) => !e.h), long = all.filter((e) => e.a || e.s.slice(0, 10) < t), timed = all.filter((e) => !long.includes(e));
    const done = (e) => isToday && e.e <= now, left = timed.filter((e) => !done(e)).length;
    let show = timed; while (show.length > 5) show = done(show[0]) ? show.slice(1) : show.slice(0, -1); /* keep what's still ahead */
    const hidden = timed.length - show.length, name = isToday ? "today" : t === addDays(today(), 1) ? "tomorrow" : dfmt(t, { weekday: "long" }).replace(/^/, "on "), n = isToday ? left : timed.length;
    const title = n ? `${count(n)} thing${n === 1 ? "" : "s"}${isToday && left < timed.length ? " left" : ""} ${name}` : timed.length ? "Nothing left today" : `Nothing planned ${name}`;
    const W = 208, G = 24, x0 = Math.round((1280 - show.length * W - (show.length - 1) * G) / 2), past = show.filter(done).length, mid = (i) => x0 + i * (W + G) + W / 2, nowX = Math.max(40, x0 + past * (W + G) - G / 2);
    const blocks = show.map((e, i) => { const [b, f] = tint(e); return at(`left:${x0 + i * (W + G)}px;top:430px;width:${W}px;height:170px;padding:16px;border-radius:20px 20px 0 0;background:${b};color:${f};${done(e) ? "opacity:.5;" : ""}animation-delay:${(.15 + i * .12).toFixed(2)}s`, `<div style="font-size:24px;line-height:29px;font-weight:500;height:87px;overflow:hidden">${esc(e.t)}</div><div style="margin-top:8px;font-size:21px;line-height:28px">${clock(e.s)}</div>`, "drop"); }).join("");
    const next = Math.min(past, show.length - 1); steps = [];
    if (show.length) { steps.push({ x: isToday ? nowX : 40, y: 600, ms: 1800, p: "walk" }); if (!isToday || left) steps.push({ x: mid(next), y: 430, ms: 650, p: "hop" }); steps.push({ p: "talk", ms: 3500 }, { p: "wave", ms: 1500 }, { p: "idle", ms: 0 }); }
    return `<div class="ab" style="inset:0;background:#0F1A21"></div><div class="ab" style="left:0;right:0;top:600px;bottom:0;background:#1B2D38"></div>` + top(m)
      + at("left:64px;top:96px;width:1000px", `<h1>${title}</h1><p class="cap" style="margin-top:12px;-webkit-line-clamp:3">${cap(m)}</p>`, "in") + blocks
      + (isToday && show.length ? at(`left:${nowX - 1}px;top:600px;width:3px;height:44px;background:#EAF2F5`, "") + at(`left:${nowX - 100}px;top:650px;width:200px;text-align:center;font-size:21px;line-height:28px;font-weight:500`, `Now, ${clock(now, false)}`) : "")
      + at("left:64px;right:64px;top:716px;text-align:center;font-size:22px;line-height:30px;color:#C2D0D8", esc([long.length ? "All day: " + long.map((e) => e.t).join(", ") : "", hidden ? `${hidden} more on the calendar` : ""].filter(Boolean).join(" · ")), "ell")
      + (show.length ? at("left:-60px;top:-140px;width:120px;height:140px;transform:translate(-80px,600px)", `<div id="daymg">${figure("walk")}</div>`) : guy(560, 390, 180, "sleep"));
  }
  function dayStart(s) {
    const box = s.querySelector("#daymg"); if (!box) return; const el = box.parentElement;
    const go = (i) => {
      const q = steps[i]; if (!q) return; box.firstElementChild.className = look(q.p, "", "");
      if (q.x != null) { el.style.transition = `transform ${q.ms}ms linear`; el.style.transform = `translate(${q.x}px,${q.y}px)`; }
      box.style.animation = q.p === "hop" ? `scHop ${q.ms}ms ease-out` : ""; if (q.ms) walkT = setTimeout(() => go(i + 1), q.ms);
    };
    walkT = setTimeout(() => go(0), 700);
  }

  /* everything due in the next week, as a stack of books */
  function homework(_, m) {
    if (!S.cal) return ""; const t = today(), seen = new Set(), list = [];
    for (let i = 0; i < 7; i++) dayEvents(addDays(t, i)).forEach((e) => { const id = e.t + e.s; if (e.h && !seen.has(id)) { seen.add(id); list.push({ ...e, d: addDays(t, i) }); } });
    const due = list.filter((e) => e.d === t).length, n = due || list.length, title = n ? `${count(n)} thing${n === 1 ? "" : "s"} due ${due ? "today" : "this week"}` : "Nothing due this week";
    const show = list.slice(0, 4), C = ["#8FD6F2", "#FFB27A", "#9FD9B4", "#D9B8F0"], when = (d) => (d === t ? "Today" : d === addDays(t, 1) ? "Tomorrow" : dfmt(d, { weekday: "long" }));
    const rows = show.map((e, i) => `<div class="in" style="display:flex;align-items:center;gap:20px;height:78px;border-top:1px solid #2C3E4A;animation-delay:${.3 + i * .2}s"><span style="flex:none;width:28px;height:28px;border-radius:9px;border:3px solid ${C[i]}"></span><span class="ell" style="flex:1;font-size:30px;line-height:40px">${esc(e.t)}</span><span style="flex:none;font-size:22px;color:#C2D0D8">${when(e.d)}</span></div>`).join("");
    const books = show.map((e, i) => { const k = show.length - 1 - i, w = [310, 290, 330, 300][i]; return at(`left:${[788, 826, 800, 816][i]}px;top:${580 - k * 70}px;width:${w}px;height:70px;border-radius:10px;background:${C[i]};color:#0A1014;border-left:14px solid rgba(10,16,20,.28);padding:0 24px;font-size:25px;line-height:70px;font-weight:500;animation-delay:${.3 + k * .22}s`, esc(e.k || "Homework"), "drop ell"); }).join("");
    return `<div class="ab" style="inset:0;background:#101A20"></div><div class="ab" style="left:0;right:0;top:650px;bottom:0;background:#1D2B34"></div>` + top(m)
      + at("left:64px;top:96px;width:640px", `<h1 class="in" style="font-size:60px;line-height:68px">${title}</h1><p class="cap in" style="margin:12px 0 22px;font-size:25px;line-height:34px;-webkit-line-clamp:3">${cap(m)}</p>${rows}`)
      + (list.length > 4 ? at("left:64px;top:690px;font-size:22px;line-height:30px;color:#C2D0D8", `${list.length - 4} more on the calendar`) : "")
      + books + guy(852, 650 - show.length * 70 - 200, 180, show.length ? "sit" : "wave", show.length ? "pencil" : "", `animation-delay:${.5 + show.length * .22}s;`);
  }

  /* the snow is as deep on the ruler as it is on the mountain, and Mogul is standing in it */
  function snow(mtn, m) {
    const k = CONFIG.mountains[mtn] ? mtn : "bachelor", s = S.ski[k] || {}, rep = s.rep?.snow_report, h24 = rep?.computed?.["24_hour"]; if (h24 == null) return "";
    const h = Math.max(0, Math.min(13, h24)), right = 640 - h * 32, left = 640 - h * 10, at870 = left * .06 + right * .94, feet = Math.round(at870 + Math.min(h * 14, 45));
    const lifts = (s.rep.lifts || []).filter((l) => l.season !== "summer" && !/carpet/i.test((l.type || "") + (l.name || ""))), open = lifts.filter((l) => /^open/i.test(l.status || "")).length, temp = skiTemps(CONFIG.mountains[k], s, SHAPE[k])[1];
    let marks = ""; for (let i = 0; i < 14; i++) { const y = 435 - i * 32; marks += `<path d="M${i % 2 ? 76 : 60} ${y}H96" stroke="#0A1014" stroke-width="4"/>${i % 2 ? "" : `<text x="12" y="${y + 9}">${i}</text>`}`; }
    const stats = [[inch(rep.base_depth), "at the base"], [temp?.t == null ? "–" : r(temp.t) + "°", "at " + (temp?.name || "")], lifts.length ? [`${open} of ${lifts.length}`, "lifts open"] : null].filter(Boolean);
    const svg = (cls, d, c) => `<svg class="ab ${cls}" style="left:0;top:0" width="1280" height="1100" viewBox="0 0 1280 1100" aria-hidden="true"><path d="${d}" fill="${c}"/></svg>`;
    return `<div class="ab" style="inset:0;background:#10202B"></div>` + svg("", "M500 700L760 420L880 270Q930 214 985 272L1090 410L1280 580V800H500z", "#1A3140") + (/snow/i.test(kind(s.wx?.[0]?.current?.weather_code)[1]) ? falling("snow") : "") + top(m)
      + at("left:1010px;top:205px;width:96px;height:470px", `<svg width="96" height="470" viewBox="0 0 96 470" aria-hidden="true"><rect width="96" height="490" rx="10" fill="#FFD36E"/><g font-family="Geist,sans-serif" font-size="26" font-weight="600" fill="#0A1014">${marks}</g></svg>`)
      + guy(764, feet - 245, 210, "wave", season() === "summer" ? "" : "goggles")
      + `<div class="ab" style="left:0;top:0;animation:scRise 2.4s cubic-bezier(.2,.7,.3,1) .3s backwards">${svg("", `M0 ${left}C500 ${left} 700 ${right} 1000 ${right}L1280 ${right}V1100H0z`, "#DCE9EF")}</div>` + svg("", "M0 648C260 628 460 660 720 642S1080 636 1280 644V1100H0z", "#C3D8E2")
      + at("left:64px;top:92px;width:640px", `<div style="margin-left:-8px;font-size:184px;line-height:170px;font-weight:200;letter-spacing:-6px">${inch(h24)}</div><h1 style="margin-top:8px;font-size:36px;line-height:44px;font-weight:400;letter-spacing:-.4px">new in 24 hours at ${esc(CONFIG.mountains[k].name)}</h1><p class="cap" style="margin-top:8px;-webkit-line-clamp:4">${cap(m)}</p>`, "in")
      + at("left:64px;top:674px;width:700px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;color:#0A1014", stats.map(([a, b]) => `<div><div style="font-size:44px;line-height:50px">${a}</div><div style="font-size:20px;line-height:28px;color:#2B3C47">${esc(b)}</div></div>`).join(""));
  }

  /* he rolls a snowball to the flag. It gets there when the time is up */
  function timer(_, m) {
    if (!Timer.t) return ""; const over = !Timer.left();
    return `<div class="ab" style="inset:0;background:#101B22"></div>` + top(m)
      + at("left:0;right:0;top:112px;text-align:center", `<div style="font-size:30px;line-height:38px;color:#C2D0D8">${esc(Timer.t.label)}</div><div id="tmclock" style="font-size:210px;line-height:206px;font-weight:200;letter-spacing:-9px">${over ? "Done!" : Timer.text()}</div>`)
      + `<div class="ab" style="left:0;right:0;top:660px;bottom:0;background:#DCE9EF"></div><svg class="ab" style="left:1190px;top:512px" width="60" height="150" viewBox="0 0 60 150" aria-hidden="true"><path d="M8 4V150" stroke="#7A8F9B" stroke-width="6" stroke-linecap="round"/><path d="M11 8L56 26L11 46z" fill="#FFB27A"/></svg>`
      + at("left:0;top:520px;width:120px;height:140px", figure(over ? "wave" : "push") + `<div id="tmball" class="ab" style="left:112px;top:-20px;width:160px;height:160px;transform-origin:0 100%"><svg width="160" height="160" viewBox="0 0 160 160" aria-hidden="true" ${over ? "" : 'style="animation:scSpin 3s linear infinite"'}><circle cx="80" cy="80" r="80" fill="#EAF2F5"/><path d="M30 52q20-28 48-26M120 40q18 22 12 50M46 128q-18-12-20-34M92 134q22-4 32-20" fill="none" stroke="#B5CEDA" stroke-width="7" stroke-linecap="round"/></svg></div>`).replace("<div", '<div id="tmguy"')
      + at("left:140px;right:140px;top:696px;text-align:center;font-size:26px;line-height:34px;color:#1B2932", over ? `Time’s up. I rolled that the whole way, for the record.` : cap(m, "When the snowball reaches the flag, time’s up."));
  }
  function timerStart() {
    const g = $("tmguy"), b = $("tmball"), t = Timer.t, p = Math.min(1, (Date.now() - t.from) / (t.to - t.from)), put = (k, ms) => { g.style.transition = b.style.transition = ms ? `transform ${ms}ms linear` : "none"; g.style.transform = `translateX(${40 + k * 870}px)`; b.style.transform = `scale(${.35 + k * .65})`; };
    put(p, 0); void g.offsetWidth; if (p < 1) put(1, t.to - Date.now());
  }
  weather.start = null; day.start = dayStart; day.stop = () => clearTimeout(walkT); timer.start = timerStart;
  return { weather, peak, day, homework, snow, timer };
})();
