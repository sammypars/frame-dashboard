"use strict";
/* Mogul, the little assistant who lives on the screen.
   He is on every page: he walks, climbs and naps, answers short questions in a bubble (called from voice.js), and has moods. */

/* ---------- what he looks like: poses, seasons and moods are classes in mogul.css ---------- */
const DAISY = '<g transform="translate(80 45)"><g fill="#fff"><circle cy="-6" r="4.500"/><circle cx="5.700" cy="-1.900" r="4.500"/><circle cx="3.500" cy="4.900" r="4.500"/><circle cx="-3.500" cy="4.900" r="4.500"/><circle cx="-5.700" cy="-1.900" r="4.500"/></g><circle r="3.500" fill="#FFD36E"/></g>';
const MOGUL = `<svg viewBox="0 0 120 140" aria-hidden="true">
<g class="lL"><path d="M46 112V126" stroke="var(--lg)" stroke-width="13" stroke-linecap="round"/><path d="M37 136c0-8 4-12 10-12s9 4 9 12z" fill="var(--bo)"/></g>
<g class="lR"><path d="M74 112V126" stroke="var(--lg)" stroke-width="13" stroke-linecap="round"/><path d="M65 136c0-8 4-12 10-12s9 4 9 12z" fill="var(--bo)"/></g>
<g class="bd"><path d="M16 104C16 66 32 40 60 40s44 26 44 64c0 14-10 19-44 19S16 118 16 104z" fill="var(--b)"/><path d="M16 104c0 14 10 19 44 19s44-5 44-19c0-7-.6-13-1.600-19-3 17-16 25-42 25S21 103 17.600 90C16.500 95 16 99 16 104z" fill="var(--bs)"/>
<g class="hat h-fall"><path d="M19 103q41 12 82-2v11q-41 13-83 2z" fill="#A33B2A"/><path d="M80 108l13-3 3 24-12 2z" fill="#8C3022"/></g>
<g class="fc"><g class="ey"><g class="open"><ellipse cx="47" cy="78" rx="5" ry="6.500" fill="#0A1014"/><ellipse cx="73" cy="78" rx="5" ry="6.500" fill="#0A1014"/><circle cx="49" cy="75.500" r="1.700" fill="#fff"/><circle cx="75" cy="75.500" r="1.700" fill="#fff"/></g><path class="shut" d="M41 79q6 5 12 0M67 79q6 5 12 0" fill="none" stroke="#0A1014" stroke-width="3" stroke-linecap="round"/></g>
<g class="lids"><path d="M40 69h14v8H40zM66 69h14v8H66z" fill="var(--b)"/><path d="M41 77h12M67 77h12" stroke="#0A1014" stroke-width="2.500" stroke-linecap="round"/></g><path class="brow" d="M39 67l14 6M81 67l-14 6" stroke="#0A1014" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="37" cy="89" rx="6" ry="3.500" fill="#FF9A7A" opacity=".6"/><ellipse cx="83" cy="89" rx="6" ry="3.500" fill="#FF9A7A" opacity=".6"/>
<g fill="none" stroke="#0A1014" stroke-width="3" stroke-linecap="round"><path class="smile" d="M53 91q7 7 14 0"/><path class="frown" d="M53 97q7-7 14 0"/><path class="flat" d="M53 94h14"/></g><ellipse class="oh" cx="60" cy="94" rx="4.500" ry="5" fill="#0A1014"/>
<g class="talk"><path d="M51 90h18c0 8-4 12-9 12s-9-4-9-12z" fill="#0A1014"/><path d="M55 99q5-3 10 0q-2 3-5 3t-5-3z" fill="#D9793F"/></g>
<g class="shd"><rect x="35" y="70" width="23" height="16" rx="6" fill="#0A1014"/><rect x="62" y="70" width="23" height="16" rx="6" fill="#0A1014"/><path d="M56 75h8M35 74l-9-3M85 74l9-3" stroke="#0A1014" stroke-width="3.500"/><path d="M40 75l6-2M67 75l6-2" stroke="#8FD6F2" stroke-width="2.500" stroke-linecap="round"/></g></g>
<g class="hat h-knit"><path d="M29 58C29 34 42 21 60 21s31 13 31 37z" fill="var(--ha)"/><path d="M60 21c-5 9-7 20-7 34M60 21c5 9 7 20 7 34M45 26c-5 8-7 18-7 29M75 26c5 8 7 18 7 29" fill="none" stroke="var(--hl)" stroke-width="2.500"/><rect x="24" y="50" width="72" height="15" rx="7.500" fill="var(--hb)"/></g>
<g class="hat h-winter"><circle cx="60" cy="17" r="10" fill="#EAF2F5"/><path d="M51 21a10 10 0 0 0 18 0q-9 5-18 0z" fill="#C3D8E2"/></g>
<g class="hat h-fall"><path d="M60 24V14" stroke="#7A3220" stroke-width="3" stroke-linecap="round"/><path d="M60 16c-9 0-13-6-12-13 5 0 8 1 10 4 0-4 2-7 5-9 3 3 4 6 3 9 3-2 6-2 9-1 0 7-6 11-15 10z" fill="#F2A33A"/></g>
<g class="hat h-spring"><path d="M60 24q0-8 1-13" stroke="#6FA653" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M61 12c-9 1-13-4-13-9 8-1 13 3 13 9zM61 12c0-7 5-11 13-10 0 7-5 11-13 10z" fill="#7DBB5E"/><path d="M34 54C35 33 45 23 60 23s25 10 26 31z" fill="var(--ha)"/><path d="M33 46h54l9 13q2 6-5 6H29q-7 0-5-6z" fill="var(--hb)"/>${DAISY}</g>
<g class="hat h-summer"><ellipse cx="60" cy="58" rx="57" ry="9" fill="var(--hl)"/><ellipse cx="60" cy="56" rx="57" ry="8" fill="var(--ha)"/><path d="M34 55C34 34 43 22 60 22s26 12 26 33q-26 7-52 0z" fill="var(--ha)"/><path d="M34 47q26 8 52 0v8q-26 8-52 0z" fill="var(--hb)"/></g>
<g class="gog"><path d="M22 53h76v11H22z" fill="#22303A"/><rect x="33" y="44" width="54" height="25" rx="11" fill="#22303A"/><rect x="37" y="48" width="46" height="17" rx="8" fill="#8FD6F2"/><path d="M44 61l8-10M52 61l8-10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g></g>
<g class="aL"><path d="M25 84L13 101" stroke="var(--ar)" stroke-width="12" stroke-linecap="round"/><circle cx="11" cy="104" r="8.500" fill="var(--gl)"/></g>
<g class="umb" transform="translate(-16 -4)"><path d="M118 72V-18" stroke="#7A8F9B" stroke-width="4" stroke-linecap="round"/><path d="M54-12C58-44 84-56 118-56s60 12 64 44q-11-9-21 0q-11-9-22 0q-10-9-21 0q-11-9-22 0q-10-9-21 0q-11-9-21 0z" fill="#8FD6F2"/><path d="M96-12C97-36 106-52 118-56c12 4 21 20 22 44q-11-9-22 0q-11-9-22 0z" fill="#5FB4D6"/></g>
<g class="aR"><path d="M95 84L107 101" stroke="var(--ar)" stroke-width="12" stroke-linecap="round"/><circle cx="109" cy="104" r="8.500" fill="var(--gl)"/></g>
<g class="strm"><path d="M98 102Q124 94 132 138" fill="none" stroke="#FFD84A" stroke-width="6" stroke-linecap="round"/><path d="M100 101Q121 96 129 126" fill="none" stroke="#FFF2B0" stroke-width="2" stroke-linecap="round"/></g><g class="spl" fill="#FFD84A"><circle cx="126" cy="134" r="3"/><circle cx="138" cy="134" r="3.500"/><circle cx="132" cy="130" r="2.500"/></g><g class="sweat" fill="#8FD6F2"><path d="M20 62q-7 10 0 12t0-12z"/><path d="M100 58q-7 10 0 12t0-12z"/></g>
<g class="pen"><path d="M112 98L126 62" stroke="#FFD36E" stroke-width="7"/><path d="M112 98l-2.500 9 6.500-6.500z" fill="#EAF2F5"/><path d="M126 62l2-5" stroke="#E88A4C" stroke-width="7"/></g>
<g class="dots" fill="#8FD6F2"><circle cx="100" cy="22" r="4"/><circle cx="112" cy="14" r="5"/><circle cx="126" cy="5" r="6"/></g>
<g class="zz" fill="#8FD6F2" font-family="Geist,sans-serif" font-weight="600"><text x="98" y="36" font-size="16">z</text><text x="108" y="24" font-size="21">z</text><text x="120" y="10" font-size="27">z</text></g></svg>`;

/* ---------- season and mood ---------- */
const season = () => (["winter", "spring", "summer", "fall"].includes(CONFIG.season) ? CONFIG.season : ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "fall", "fall", "fall", "winter"][+today().slice(5, 7) - 1]);
/* The same rules are in voice-backend/src/mood.js, which sets how he words an answer. Change both. */
const MOOD = { many: 6, within: 15 * 6e4, alone: 24 * 36e5 };
function moodNow(asks = store.get("asks", []), now = Date.now()) {
  if (asks.filter((t) => now - t < MOOD.within).length >= MOOD.many) return "annoyed";
  return now - (asks[asks.length - 1] || now) > MOOD.alone ? "mad" : "";
}
const figure = (pose, prop = "", mood = "") => `<div class="${look(pose, prop, mood)}">${MOGUL}</div>`;
const look = (pose, prop, mood) => `mg ${pose === "talk" ? "talk-on" : pose} ${season()} ${prop ? "p-" + prop : ""} ${mood}`;

/* ---------- things he says when nobody asked ---------- */
const LINES = {
  winter: ["Excellent view. No stairs, though.", "All systems frosty.", "I do my own stunts.", "I’m at my best below 32."],
  spring: ["I’ve started sprouting. It’s fine.", "Mud season. My least dignified season.", "Everything’s blooming. Including me."],
  summer: ["I’m a sand dune now. Long story.", "The hat stays on.", "Ski season is only months away. I’m calm."],
  fall: ["I’ve been raked twice.", "Sweater weather. I’m mostly scarf.", "Leaves are falling. I’m staying put."],
  annoyed: ["Taking five. Union rules.", "I answered that. In spirit.", "My inbox is full. I don’t have one."],
  mad: ["Oh, you’re home. I hadn’t noticed.", "A whole day. Not one question.", "I’m fine. Ask anyone. Oh wait."],
  pee: ["Yellow snow. Classic.", "Watering the plants.", "Nobody saw that."],
  name: ["Signed and dated.", "My best cursive yet.", "Limited edition. One of one."],
  dance: ["That was a lot of cocoa.", "I made a lake.", "Nobody ski through that."],
  blast: ["One small leak for mogulkind.", "Houston, I’m empty.", "Too much cocoa. Noted."],
  poop: ["That one’s a keeper.", "I’d give it ten minutes.", "Modern art.", "Don’t name it."],
  poke: ["Careful. I’m load-bearing.", "Yes? I was mid-pose.", "That tickles, professionally."],
  pokemad: ["Now you want to talk.", "Poking isn’t an apology."]
};
/* sometimes he mentions something real instead */
function newsLine() {
  const now = local(), out = [], list = dayEvents(today()), next = list.find((e) => !e.a && e.s > now), due = list.filter((e) => e.h).length;
  if (next && next.s.slice(0, 10) === today()) { const m = mins(next.s) - mins(now); if (m <= 60) out.push(`${next.t} in ${m} minute${m === 1 ? "" : "s"}. No pressure.`); }
  if (due && now.slice(11) > "15:00") out.push(due === 1 ? "One thing due today. I’m just saying." : `${due} things due today. I’m just saying.`);
  const h24 = S.ski.bachelor?.rep?.snow_report?.computed?.["24_hour"]; if (h24 >= 3) out.push(`${r(h24)} new inches at Bachelor. I have relatives there now.`);
  return out.filter((t) => t.length < 60);
}

const Mogul = (() => {
  const FLOOR = 796;
  const el = $("mogul"), bub = $("mbub"), arc = el.firstElementChild; arc.innerHTML = figure("idle"); const mg = arc.firstElementChild;
  const M = { x: 150, y: FLOOR, spot: "floor", edge: 1240, pose: "idle", mood: "", open: false, scene: "", n: 0 };
  let timer, blinks;
  const pick = (a) => a[Math.floor(Math.random() * a.length)], isOn = () => CONFIG.mogul && store.get("mogul", true);
  const late = () => { const h = +local().slice(11, 13); return h >= CONFIG.mogulSleeps[0] || h < CONFIG.mogulSleeps[1]; };
  const seen = () => isOn() && !document.hidden && !M.scene;

  /* what the weather calls for */
  function prop() {
    const w = S.wx[CONFIG.homeCity]; if (!w || M.pose === "climb" || M.pose === "float") return "";
    const k = kind(w.current.weather_code)[0];
    return k === "rain" && (M.pose === "idle" || M.pose === "sit") ? "umbrella" : k === "snow" && season() === "winter" ? "goggles" : k === "sun" && w.current.is_day && season() === "summer" ? "shades" : "";
  }
  function pose(p, face) {
    M.pose = p; if (face) M.face = face;
    mg.className = look(p, prop(), M.mood || moodNow()); mg.style.transform = M.face === -1 ? "scaleX(-1)" : "";
    el.style.pointerEvents = /^(walk|climb|hop|float|blast)/.test(p) || (M.y > 700 && onMenu(M.x)) ? "none" : ""; /* never in the way of the page buttons */
  }
  function put(x, y, ms) {
    el.style.transition = ms ? `transform ${ms}ms linear` : "none"; el.style.transform = `translate(${x}px,${y}px)`; M.x = x; M.y = y;
    arc.style.animation = "none"; if (M.pose === "hop" && ms) { void arc.offsetWidth; arc.style.setProperty("--arc", y < 200 ? "-30px" : "-60px"); arc.style.animation = `scHop ${ms}ms ease-out`; }
  }
  /* a step is where he goes, how long it takes, how long he stays, and what he does or says */
  function run(steps, then) {
    clearTimeout(timer); hush(); const j = $("mmess").querySelector(".jet"); if (j) j.remove();
    const next = (i) => {
      if (i === steps.length) { if (then) then(); return; }
      const s = steps[i], x = s.x ?? M.x, y = s.y ?? M.y, ms = s.ms || 0; hush(); if (s.spot) { M.spot = s.spot; M.edge = s.edge || 1240; }
      if (s.do) s.do(); pose(s.pose, s.face || (x > M.x ? 1 : x < M.x ? -1 : 0)); if (x !== M.x || y !== M.y) put(x, y, ms);
      if (s.say) say(s.say, "sm"); timer = setTimeout(() => next(i + 1), ms + (s.stay || 0));
    };
    next(0);
  }

  /* ---------- places to stand, measured from what is on the screen ---------- */
  const box = (e) => { const a = e.getBoundingClientRect(), b = $(SCREENS[S.screen]).getBoundingClientRect(); return { l: (a.left - b.left) / scale, t: (a.top - b.top) / scale, w: a.width / scale }; }; /* from the page, not the screen, which may still be sliding */
  const FLOORED = { x: 140, y: FLOOR, spot: "floor" };
  /* the first is where he lands after a climb, the last is where he answers. edge = how far right a bubble can go.
     The calendar has none, since he would cover it */
  function perches() {
    const spot = (name, x, y, edge) => ({ spot: name, x: Math.round(x), y: Math.round(y), edge });
    if (S.screen === 0) {
      const c = box($("clock")), t = document.querySelector("#hnow .t"), b = t && box(t);
      return [spot("clock", c.l + c.w - 48, c.t + 18, 780), ...(b ? [spot("temp", b.l + 44, b.t + 12, 770)] : [])];
    }
    if (S.screen === 1) { const t = document.querySelector("#weather .parts"); if (!t) return []; const b = box(t); return [spot("parts1", b.l + b.w - 270, b.t + 2), spot("parts2", b.l + b.w * .55, b.t + 2)]; }
    const map = S.screen === 3 && !camView && document.querySelector("#skleft svg"); if (!map) return [];
    /* on the mountain's outline: a shoulder on the right, and the summit */
    const b = box(map), line = SHAPE[S.mtn].ridge.match(/\d+ \d+/g).map((q) => q.split(" ").map(Number)).slice(0, -1), top = line.reduce((a, q) => (q[1] < a[1] ? q : a));
    const n = line.findIndex((q) => q[0] >= 600), [x1, y1] = line[n - 1], [x2, y2] = line[n], y = y1 + (y2 - y1) * (600 - x1) / (x2 - x1);
    return [spot("shoulder", b.l + 600, b.t + y + 6), spot("summit", b.l + top[0], b.t + top[1] + 6)];
  }
  const home = () => perches().pop() || FLOORED;
  function say(text, cls) {
    const b = bub, up = M.spot === "clock"; b.hidden = false; b.className = cls || ""; b.textContent = text;
    const left = M.x + (up ? 62 : 46), room = M.edge - left;
    b.style.left = left + "px"; b.style.maxWidth = Math.min(520, room) + "px"; b.style.bottom = (up ? Math.max(20, 800 - M.y - 40) : 800 - M.y + (M.spot === "floor" ? 74 : 8) /* above the page buttons */) + "px";
    b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  }
  const hush = () => { bub.hidden = true; };
  const room = () => M.edge - M.x - 62 > 230;

  /* ---------- wandering ---------- */
  function rest(s = CONFIG.mogulRests * (.6 + Math.random() * .8)) { clearTimeout(timer); if (seen() && !M.open) timer = setTimeout(wander, s * 1000); }
  function settle() { hush(); pose(M.spot === "floor" ? "still" : "sit"); rest(); }
  function chat() {
    if (!room() || Math.random() > .5) return [];
    const m = moodNow(), news = m ? [] : newsLine(), l = m ? LINES[m] : LINES[season()];
    return [{ pose: "talk", face: 1, stay: 4200, say: news.length && Math.random() < .6 ? pick(news) : l[M.n++ % l.length] }];
  }
  const walk = (x) => ({ x, y: FLOOR, ms: Math.max(300, Math.abs(x - M.x) * 9), pose: "walk", spot: "floor" });
  function wander() {
    if (!seen() || M.open) return;
    const m = moodNow(), corner = Math.random() < .5 ? 140 + Math.random() * 240 : 900 + Math.random() * 60;
    if (late()) {
      if (M.pose === "sleep") { rest(600); return; }
      run([...(M.spot === "floor" ? [] : drop()), { ...walk(940) }, { pose: "sleep", stay: 100 }], () => rest(600)); return;
    }
    if (due() && Math.random() < .5) { breakTime(); return; }
    if (M.spot !== "floor") {
      const other = perches().find((q) => q.spot !== M.spot);
      if (other && Math.random() < .55) run([{ ...other, ms: 750, pose: "hop" }, ...later(chat)], settle); else run(drop(), settle);
    } else if (m === "mad" && Math.random() < .5) run([walk(Math.round(corner)), { pose: "sulk", stay: 20000 }], settle); /* turns his back on you */
    else if (Math.random() < .55 && perches().length) {
      const to = perches()[0], wall = S.screen === 1 ? 1236 : 760, y = S.screen === 0 ? 200 : to.y; /* up the edge of the webcam, or of the screen */
      run([walk(wall), { x: wall, y, ms: Math.round((FLOOR - y) * 8.7), pose: "climb", spot: "wall" }, { pose: "climb-hold", stay: 2500 }, { ...to, ms: 900, pose: "hop" }, ...later(chat)], settle);
    } else run([walk(Math.round(corner)), ...later(chat)], settle);
  }
  /* decided when he gets there, because where he stands sets how much room a bubble has */
  const later = (fn) => { const s = { get pose() { this.now = this.now || fn()[0] || { pose: "idle", stay: 600 }; return this.now.pose; }, get say() { return this.now.say; }, get stay() { return this.now.stay; }, get face() { return this.now.face; } }; return [s]; };
  /* off the thing he's on, and then clear of the page buttons, which are in the middle of the floor */
  const onMenu = (x) => x > 390 && x < 895;
  const drop = () => [...(M.y < FLOOR - 4 ? [down()] : []), ...(onMenu(M.x) ? [walk(M.x < 640 ? 340 : 930)] : [])];
  const down = () => ({ x: M.x, y: FLOOR, ms: Math.max(600, (FLOOR - M.y) * 4.6), pose: "float", spot: "floor" });

  /* ---------- bathroom breaks. What he leaves fades away after 1 to 5 minutes ---------- */
  const MESS = {
    pee: () => (season() === "winter" ? '<path d="M4 58C10 36 34 28 52 30s42 8 46 28z" fill="#EAF2F5"/><path d="M20 58c4-14 18-20 32-20s28 6 32 20z" fill="#FFE27A"/><path d="M34 58c3-8 10-11 18-11s15 3 18 11z" fill="#F5C93B"/>' : '<ellipse cx="50" cy="51" rx="46" ry="8" fill="#F5C93B"/><ellipse cx="40" cy="49" rx="20" ry="3" fill="#FFE88F"/>'),
    poop: () => '<g class="steam" fill="none" stroke="#C2D0D8" stroke-width="3" stroke-linecap="round"><path d="M34 12q-5-5 0-10"/><path d="M66 12q5-5 0-10"/></g><path d="M18 58a10 10 0 0 1 4-19a10 10 0 0 1 8-15c8-1 18-3 16-14c12 2 18 9 14 16a9 9 0 0 1 8 14a10 10 0 0 1 12 18z" fill="#8A5A34"/><path d="M27 41q20 6 40-2M35 27q12 4 24-1" fill="none" stroke="#6B4224" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="47" r="2.500" fill="#0A1014"/><circle cx="56" cy="47" r="2.500" fill="#0A1014"/><path d="M45 51q4 4 8 0" fill="none" stroke="#0A1014" stroke-width="2.200" stroke-linecap="round"/>'
  };
  const SNOWY = () => season() === "winter";
  const LAKE = () => `<svg viewBox="0 0 250 48" aria-hidden="true">${SNOWY() ? '<path d="M2 47q14-26 60-24q30-10 66-4q40-8 70 4q42 0 50 24z" fill="#EAF2F5"/>' : ""}<ellipse cx="125" cy="39" rx="108" ry="8.500" fill="#F5C93B"/><ellipse cx="100" cy="36" rx="52" ry="3" fill="#FFE88F"/></svg>`;
  const NAME = () => `<svg viewBox="0 0 210 48" aria-hidden="true">${SNOWY() ? '<path d="M0 48q4-40 40-43q70-6 130 0q36 4 40 43z" fill="#EAF2F5"/>' : ""}<g fill="none" stroke="#F2BE22" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${["M4 36L10 13L18 28L26 13L32 36", "M18 12a13 12 0 1 0 .1 0z", "M31 16Q16 6 8 20Q4 36 20 36Q31 36 31 26H21", "M6 12V26Q6 36 18 36T30 26V12", "M8 12V36H28"].map((d, n) => `<g transform="translate(${7 + n * 40} 1)"><path class="ltr" style="animation-delay:${n * .7}s" d="${d}"/></g>`).join("")}</g></svg>`;
  function leaveIt(kindOf, x, w = 80, svg = `<svg viewBox="0 0 100 60" aria-hidden="true">${MESS[kindOf]()}</svg>`) {
    const d = document.createElement("div"); d.className = `mess ${kindOf} ${w > 80 ? "wide" : ""}`; d.style.left = x - w / 2 + "px"; d.style.width = w + "px"; d.innerHTML = svg; $("mmess").appendChild(d);
    setTimeout(() => { d.classList.add("gone"); setTimeout(() => d.remove(), 2000); }, (1 + Math.random() * 4) * 6e4); return d;
  }
  /* the jet that lifts him. It grows as fast as he rises, and run() takes it away if he is interrupted */
  const LIFT = 330;
  function jet(x, up, ms) {
    let d = $("mmess").querySelector(".jet"); if (!d) { d = document.createElement("div"); d.className = "jet"; d.style.left = x - 13 + "px"; d.style.height = LIFT + "px"; d.innerHTML = "<i></i><i></i>"; $("mmess").appendChild(d); void d.offsetWidth; }
    d.style.transition = `transform ${ms}ms linear`; d.style.transform = `scaleY(${up ? 1 : 0})`;
  }
  /* four ways to pee. Each is a list of steps, starting where he stops */
  const GAGS = {
    classic: { at: () => (Math.random() < .5 ? 150 + Math.random() * 90 : 940 + Math.random() * 20), steps: (x) => [
      { pose: "pee", face: 1, stay: 1100, say: "Don’t look.", do: () => leaveIt("pee", x + 50) }, { pose: "pee", face: 1, stay: 3000, say: "♪ ♫ ♪" },
      { pose: "still", face: 1, stay: 900, say: "…done?" }, { pose: "pee", face: 1, stay: 700, say: "Nope." }, { pose: "still", face: 1, stay: 500 }, { pose: "pee", face: 1, stay: 450 },
      { pose: "shimmy", face: 1, stay: 800 }, { x: x - 40, y: FLOOR, ms: 500, pose: "hop", face: 1 }, { pose: "talk", face: 1, stay: 4000, say: pick(LINES.pee) }] },
    name: { at: () => 133, steps: (x) => [
      { pose: "still", face: 1, stay: 1300, say: "Watch this." }, { pose: "pee", face: 1, stay: 500, do: () => leaveIt("pee", x + 137, 210, NAME()) },
      { x: x + 160, y: FLOOR, ms: 2800, stay: 500, pose: "pee strut", face: 1 }, { pose: "shimmy", face: 1, stay: 700 },
      { x: 118, y: FLOOR, ms: 800, pose: "hop", face: -1 }, { pose: "talk", face: 1, stay: 4500, say: pick(LINES.name) }] },
    dance: { at: () => 250, steps: (x) => [
      { pose: "hold", face: 1, stay: 1500, say: "Uh oh." }, { x: x + 90, y: FLOOR, ms: 420, pose: "walk" }, { pose: "hold", face: 1, stay: 700, say: "Occupied?!" }, { x: x - 90, y: FLOOR, ms: 700, pose: "walk" }, { pose: "hold", face: -1, stay: 800, say: "Who puts a menu here?" },
      { x, y: FLOOR, ms: 420, pose: "walk" }, { pose: "hold", face: 1, stay: 700, say: "Too late." }, { pose: "relief", face: 1, stay: 4600, say: "Ahhhhhhhhh.", do: () => leaveIt("pee", x + 10, 250, LAKE()) },
      { pose: "shimmy", face: 1, stay: 700 }, { pose: "talk", face: 1, stay: 4000, say: pick(LINES.dance) }] },
    blast: { at: () => 950, steps: (x) => [
      { pose: "pee", face: 1, stay: 1300, say: "♪ ♫ ♪" }, { pose: "hold", face: 1, stay: 900, say: "Hm. That’s a lot." },
      { x, y: FLOOR - LIFT, ms: 650, pose: "blast", face: 1, do: () => jet(x, true, 650) }, { pose: "blast", face: 1, stay: 1500, say: "WHOA WHOA WHOA" }, { pose: "blast spin", face: 1, stay: 1500, say: "I CAN SEE BACHELOR" },
      { x, y: FLOOR, ms: 420, pose: "blast", do: () => jet(x, false, 420) }, { pose: "splat", face: 1, stay: 1300, do: () => leaveIt("pee", x + 10, 250, LAKE()) }, { pose: "talk", face: 1, stay: 4000, say: pick(LINES.blast) }] }
  };
  const order = Object.keys(GAGS).sort(() => Math.random() - .5); let turn = 0; /* a different one each time */
  let went = Date.now();
  const due = () => CONFIG.mogulBreaks > 0 && Date.now() - went > CONFIG.mogulBreaks * 6e4 && $("mmess").childElementCount < 3;
  function breakTime(kindOf = pick(["pee", "poop"]), gag = order[turn++ % order.length]) {
    went = Date.now(); const pee = kindOf === "pee", x = Math.round(pee ? GAGS[gag].at() : Math.random() < .5 ? 150 + Math.random() * 90 : 940 + Math.random() * 20);
    run([...(M.spot === "floor" ? [] : drop()), { ...walk(x), get ms() { return Math.max(300, Math.abs(x - M.x) * 9); } }, ...(pee ? GAGS[gag].steps(x) : [
      { pose: "squat", face: 1, stay: 900, say: "One moment." }, { pose: "squat", face: 1, stay: 3400, say: "Nnnngh." },
      { x: x + 90, y: FLOOR, ms: 550, pose: "hop", face: -1, do: () => leaveIt("poop", x) }, { pose: "talk", face: -1, stay: 4000, say: pick(LINES.poop) }])], settle);
  }

  /* ---------- answering. voice.js calls these ---------- */
  const busy = () => ["set", "pair", "msg"].some((id) => !$(id).hidden);
  const getTo = (p) => (M.x === p.x && M.y === p.y ? [] : [{ ...p, ms: M.shown ? 700 : 0, pose: "hop" }]);
  function open() { M.open = true; sync(); }
  /* kept in M.told, so he can pick it up again if the page changes */
  function tell(steps, p, text, cls) { M.told = { p, text, cls }; run([...steps, { pose: p, face: 1, stay: 1 }], () => { if (text) say(text, cls); }); }
  /* true when he takes it. Otherwise voice.js uses the big page, as before */
  function think(question, mood) {
    if (!isOn() || busy()) return false;
    if (Timer.ringing) Timer.stop(); M.mood = mood; M.go = ""; shut(); open(); $("ans").hidden = true;
    tell(getTo(home()), "think", question && question.length > 90 ? question.slice(0, 88) + "…" : question, "q"); return true;
  }
  function answer(m) {
    if (!isOn() || busy()) return false;
    M.mood = m.mood || ""; M.go = "";
    const html = m.scene && SCENES[m.scene.name] && SCENES[m.scene.name](m.scene.arg, m);
    if (html) { clearTimeout(timer); hush(); open(); show(m.scene.name, html); return true; }
    if (m.text.length > 240) { leave(); return false; }
    M.go = Object.hasOwn(MESS, m.go) ? m.go : ""; /* asked to take a bathroom break: he goes once he has said his line */
    shut(); open(); tell(getTo(home()), "talk", m.text, m.text.length > 130 ? "long" : ""); return true;
  }
  function doneTalking() { if (!M.open || M.scene) return; if (M.told) M.told.p = "idle"; pose("idle"); if (M.go) { const id = VO.id; setTimeout(() => { if (M.go && VO.id === id) vClose(); }, 1500); } }
  function leave() { const go = M.go; M.go = ""; M.open = false; M.mood = ""; shut(); hush(); clearTimeout(timer); sync(); if (seen()) { if (go) { breakTime(go); return; } pose("idle"); rest(8); } }
  function close() { if (M.open) leave(); }

  /* ---------- full-screen answers ---------- */
  function show(name, html) { shut(); const s = $("scene"); M.scene = name; s.innerHTML = html + `<button type="button" class="done">Done</button>`; s.hidden = false; sync(); if (SCENES[name].start) SCENES[name].start(s); }
  function shut() { if (!M.scene) return; if (SCENES[M.scene].stop) SCENES[M.scene].stop(); M.scene = ""; const s = $("scene"); s.hidden = true; s.innerHTML = ""; }
  $("scene").onclick = (e) => { if (!e.target.closest(".done")) return; if (Timer.ringing) Timer.stop(); vClose(); if (M.scene) leave(); };

  /* ---------- showing and hiding him ---------- */
  function sync() {
    const v = seen(); el.hidden = !v; if (!isOn()) $("mmess").innerHTML = ""; if (!v) hush(); clearInterval(blinks);
    if (v) { blinks = setInterval(() => { if (M.pose === "sleep") return; mg.classList.add("blink"); setTimeout(() => mg.classList.remove("blink"), 150); }, 5200); }
    if (v && !M.shown) { if (!M.open) { put(150, FLOOR, 0); M.spot = "floor"; pose("still"); rest(6); } }
    if (!v && M.shown) { if (!M.open || M.scene) clearTimeout(timer); put(M.x, M.y, 0); }
    M.shown = v;
  }
  let taps = [];
  el.onclick = () => { if (M.open) return; taps = [...taps.filter((t) => Date.now() - t < 3000), Date.now()]; if (taps.length === 3) { taps = []; breakTime(); return; } /* three quick taps and he has to go */
    run([{ pose: "talk", face: 1, stay: 3500, say: room() ? pick(moodNow() === "mad" ? LINES.pokemad : LINES.poke) : "" }], settle); };
  bub.onclick = () => { if (M.open) vClose(); };
  /* the page changed under him: if he was up on something he floats down, and he stays with you */
  const page = () => [S.screen, camView, S.mtn].join(); let was = page();
  addEventListener("screen", () => {
    const now = page(); if (now === was) return; was = now; sync(); if (!M.shown || M.pose === "sleep") return;
    const t = new DOMMatrix(getComputedStyle(el).transform); put(Math.round(t.m41), Math.round(t.m42), 0); /* where he really is, mid-step */
    const fall = drop(); M.spot = "floor"; M.edge = 1240;
    if (M.open && M.told) tell(fall, M.told.p, M.told.text, M.told.cls); else run(fall, settle);
  }); document.addEventListener("visibilitychange", sync);
  put(M.x, M.y, 0); sync();
  return { think, answer, doneTalking, close, leave, show, sync, get open() { return M.open; }, get scene() { return M.scene; }, wander, breakTime, M };
})();

/* ---------- a timer. It keeps going when the answer closes, and after a reload ---------- */
const Timer = {
  t: store.get("timer", null), ringing: false, every: 0,
  set(x) { this.stop(); this.t = x ? { from: Date.now(), to: Date.now() + x.seconds * 1000, label: x.label || "Timer" } : null; store.set("timer", this.t); this.tick(); },
  left() { return Math.max(0, Math.ceil((this.t.to - Date.now()) / 1000)); },
  text() { const s = this.left(), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ":" + String(m).padStart(2, "0") : m}:${String(s % 60).padStart(2, "0")}`; },
  tick() {
    clearInterval(this.every); const b = $("mtimer"); b.hidden = !this.t; if (!this.t) return;
    if (Date.now() - this.t.to > 10 * 6e4) { this.stop(); return; } /* it ended while the frame was off */
    const f = () => { b.innerHTML = `${esc(this.t.label)}<b>${this.text()}</b>`; const c = $("tmclock"); if (c) c.textContent = this.text(); if (!this.left()) this.ring(); };
    this.every = setInterval(f, 1000); f();
  },
  ring() {
    clearInterval(this.every); $("mtimer").hidden = true; this.ringing = true; vClose(); Mogul.leave(); wake();
    Mogul.show("timer", SCENES.timer("", { question: "" })); Mogul.sync(); let n = 0;
    const go = () => { if (n++ === 15) { this.stop(); return; } chime(); }; go(); this.every = setInterval(go, 4000); /* a minute, then it gives up */
  },
  stop() { clearInterval(this.every); const was = this.ringing; this.ringing = false; this.t = null; store.set("timer", null); $("mtimer").hidden = true; bell.pause(); if (was) Mogul.leave(); }
};
const bell = new Audio();
function chime() { bell.src = bell.src || tones([784, 988, 1319]); bell.volume = Math.max(.2, (CONFIG.volume / 100) ** 2); bell.currentTime = 0; bell.play().catch((e) => console.warn("timer: " + e.message)); }
$("mtimer").onclick = () => { if (Mogul.open) vClose(); Mogul.show("timer", SCENES.timer("", { question: "" })); };
