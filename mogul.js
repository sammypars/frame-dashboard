"use strict";
/* Mogul, the little assistant who lives on the screen.
   He is on every page and always busy: he walks, climbs and naps, and the rest is in antics.js. He answers short
   questions in a bubble that follows him (called from voice.js), without stopping what he's doing, and he has moods. */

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
<g class="chair"><path d="M60-86V24M60 24Q18 26 16 60V112" fill="none" stroke="#7A8F9B" stroke-width="5" stroke-linecap="round"/><path d="M46-88h28" stroke="#9DB2BF" stroke-width="8" stroke-linecap="round"/><path d="M8 118h104" stroke="#D9793F" stroke-width="9" stroke-linecap="round"/><path d="M10 74v40" stroke="#D9793F" stroke-width="7" stroke-linecap="round"/></g>
<g class="umb" transform="translate(-16 -4)"><path d="M118 72V-18" stroke="#7A8F9B" stroke-width="4" stroke-linecap="round"/><path d="M54-12C58-44 84-56 118-56s60 12 64 44q-11-9-21 0q-11-9-22 0q-10-9-21 0q-11-9-22 0q-10-9-21 0q-11-9-21 0z" fill="#8FD6F2"/><path d="M96-12C97-36 106-52 118-56c12 4 21 20 22 44q-11-9-22 0q-11-9-22 0z" fill="#5FB4D6"/></g>
<g class="aR"><path d="M95 84L107 101" stroke="var(--ar)" stroke-width="12" stroke-linecap="round"/><circle cx="109" cy="104" r="8.500" fill="var(--gl)"/></g>
<g class="strm"><path d="M98 102Q124 94 132 138" fill="none" stroke="#FFD84A" stroke-width="6" stroke-linecap="round"/><path d="M100 101Q121 96 129 126" fill="none" stroke="#FFF2B0" stroke-width="2" stroke-linecap="round"/></g><g class="spl" fill="#FFD84A"><circle cx="126" cy="134" r="3"/><circle cx="138" cy="134" r="3.500"/><circle cx="132" cy="130" r="2.500"/></g><g class="sweat" fill="#8FD6F2"><path d="M20 62q-7 10 0 12t0-12z"/><path d="M100 58q-7 10 0 12t0-12z"/></g>
<g class="shov"><path d="M84 76L134 122" stroke="#A97B4F" stroke-width="6" stroke-linecap="round"/><path d="M128 108l22 26q-16 8-28 2l-6-14z" fill="#D9793F"/></g>
<g class="rak"><path d="M84 72L132 122" stroke="#A97B4F" stroke-width="6" stroke-linecap="round"/><path d="M118 130L142 108M118 130v9M126 123l3 14M134 116l7 14M142 108l9 13" stroke="#7A8F9B" stroke-width="4" stroke-linecap="round" fill="none"/></g>
<g class="mop"><path d="M96 48L126 124" stroke="#A97B4F" stroke-width="6" stroke-linecap="round"/><path d="M112 122h28l5 16h-38z" fill="#DCE9EF"/><path d="M118 124v13M126 124v13M134 124v13" stroke="#9DB2BF" stroke-width="2.500"/></g>
<g class="bag"><path d="M102 104q8-8 16 0l5 18q-13 10-26 0z" fill="#2F6F4E"/><path d="M104 104l6-9 6 9" fill="none" stroke="#2F6F4E" stroke-width="4"/></g>
<g class="can"><path d="M104 96h22v22h-22z" fill="#35B3B0"/><path d="M126 112l16-16M104 100q-10 6 0 14" stroke="#35B3B0" stroke-width="5" fill="none" stroke-linecap="round"/><g class="spl" fill="#8FD6F2"><circle cx="144" cy="104" r="3"/><circle cx="150" cy="112" r="3"/><circle cx="146" cy="120" r="3"/></g></g>
<g class="skis"><path d="M-6 134H112q12-1 17-12" stroke="#A8532B" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-12 140H108q13-1 18-13" stroke="#FFB27A" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M36 134h22M66 134h22" stroke="#22303A" stroke-width="6" stroke-linecap="round"/><g class="pl"><path d="M11 104L-14 132" stroke="#9DB2BF" stroke-width="4" stroke-linecap="round"/><path d="M-17 124l10 9" stroke="#22303A" stroke-width="3"/></g><g class="pr"><path d="M109 104L88 134" stroke="#9DB2BF" stroke-width="4" stroke-linecap="round"/><path d="M84 126l10 8" stroke="#22303A" stroke-width="3"/></g></g>
<g class="spray" fill="#EAF2F5"><circle cx="-14" cy="132" r="7"/><circle cx="-24" cy="126" r="5"/><circle cx="-18" cy="138" r="6"/><circle cx="-34" cy="134" r="4"/><circle cx="-28" cy="140" r="5"/></g>
<g class="brd" transform="translate(0 -8)"><path d="M0 136q60 14 124-8-10 16-62 18T0 136z" fill="#FFD36E"/><path d="M20 140q50 4 90-8" stroke="#35B3B0" stroke-width="4" fill="none"/></g>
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
  const el = $("mogul"), bub = $("mbub"), ans = $("mans"), arc = el.firstElementChild; arc.innerHTML = figure("idle"); const mg = arc.firstElementChild;
  /* open = he is answering. talk = yap or hmm, on top of whatever he's doing. free = between things. tied = up on something that belongs to this page */
  const M = { x: 150, y: FLOOR, spot: "floor", edge: 1240, pose: "idle", prop: "", mood: "", open: false, talk: "", free: true, tied: false, scene: "", n: 0 };
  let timer, blinks, chores;
  const pick = (a) => a[Math.floor(Math.random() * a.length)], isOn = () => CONFIG.mogul && store.get("mogul", true);
  const late = () => { const h = +local().slice(11, 13); return h >= CONFIG.mogulSleeps[0] || h < CONFIG.mogulSleeps[1]; };
  const alive = () => isOn() && !document.hidden, seen = () => alive() && !M.scene;

  /* what the weather calls for */
  function prop() {
    if (M.prop) return M.prop;
    const w = S.wx[CONFIG.homeCity]; if (!w || /^(climb|float|blast|pee|ride|lift|carve|tuck)/.test(M.pose)) return "";
    const k = kind(w.current.weather_code)[0];
    return k === "rain" && (M.pose === "idle" || M.pose === "sit") ? "umbrella" : k === "snow" && season() === "winter" ? "goggles" : k === "sun" && w.current.is_day && season() === "summer" ? "shades" : "";
  }
  const onMenu = (x) => x > 390 && x < 895; /* the page buttons are in the middle of the floor */
  function pose(p, face) {
    M.pose = p; if (face) M.face = face;
    mg.className = look(p, prop(), M.mood || moodNow()) + " " + M.talk; mg.style.transform = M.face === -1 ? "scaleX(-1)" : "";
    el.style.pointerEvents = /^(walk|climb|hop|float|blast|ride|plow|lift|carve|tuck)/.test(p) || (M.y > 700 && onMenu(M.x)) ? "none" : ""; /* never in the way of the page buttons */
  }
  function put(x, y, ms) {
    el.style.transition = ms ? `transform ${ms}ms linear` : "none"; el.style.transform = `translate(${x}px,${y}px)`; M.x = x; M.y = y; if (M.open) follow(ms);
    arc.style.animation = "none"; if (M.pose === "hop" && ms) { void arc.offsetWidth; arc.style.setProperty("--arc", y < 200 ? "-30px" : "-60px"); arc.style.animation = `scHop ${ms}ms ease-out`; }
  }
  /* a step is where he goes, how long it takes (ms, or pace = ms for each pixel), how long he stays, and what he does or says */
  function run(steps, then, tied = false) {
    clearTimeout(timer); hush(); M.free = false; M.tied = tied; $("mmess").querySelectorAll(".jet,.cable,.track:not(.off)").forEach((j) => j.remove()); /* left over if he was interrupted */
    const next = (i) => {
      if (i === steps.length) { M.prop = ""; if (then) then(); return; }
      const s = steps[i], x = s.x ?? M.x, y = s.y ?? M.y, ms = s.pace ? Math.max(300, Math.abs(x - M.x) * s.pace) : s.ms || 0; hush(); if (s.spot) { M.spot = s.spot; M.edge = s.edge || 1240; }
      M.prop = s.prop || ""; if (s.do) s.do(ms); pose(s.pose, s.face || (x > M.x ? 1 : x < M.x ? -1 : 0)); if (x !== M.x || y !== M.y) put(x, y, ms);
      if (s.say) say(s.say, "sm"); timer = setTimeout(() => next(i + 1), ms + (s.stay || 0));
    };
    next(0);
  }

  /* ---------- places to stand, measured from what is on the screen ---------- */
  const box = (e) => { const a = e.getBoundingClientRect(), b = $(SCREENS[S.screen]).getBoundingClientRect(); return { l: (a.left - b.left) / scale, t: (a.top - b.top) / scale, w: a.width / scale }; }; /* from the page, not the screen, which may still be sliding */
  /* the first is where he lands after a climb. edge = how far right a bubble can go. The calendar has none, since he would cover it */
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
  /* small talk. Not while he is answering, since that bubble is up */
  function say(text, cls) {
    if (M.open) return;
    const b = bub, up = M.spot === "clock"; b.hidden = false; b.className = cls || ""; b.textContent = text; b.style.maxWidth = "360px";
    const left = M.x + (up ? 62 : 46), w = b.offsetWidth, at = left + w <= M.edge ? left : up ? left : Math.max(20, M.x - 46 - w); b.style.maxWidth = Math.min(360, up ? M.edge - left : 1240) + "px";
    b.style.left = at + "px"; b.style.bottom = (up ? Math.max(20, 800 - M.y - 40) : 800 - M.y + (M.y > 700 ? 74 : 8) /* above the page buttons */) + "px";
    b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  }
  const hush = () => { bub.hidden = true; };
  const room = () => M.edge - M.x - 62 > 230;
  /* the answer's bubble goes where he goes, on whichever side has room */
  function follow(ms) {
    const w = ans.offsetWidth, h = ans.offsetHeight, right = M.x + 46 + w <= 1262, x = right ? M.x + 46 : Math.max(18, M.x - 46 - w), y = Math.max(12, (M.y > 700 ? 726 : M.y - 8) - h);
    ans.style.transition = ms ? `transform ${ms}ms linear` : "none"; ans.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; ans.classList.toggle("flip", !right);
  }

  /* ---------- keeping busy ---------- */
  const step = (x, y, pose, more) => ({ x, y, pose, ...more }), walk = (x) => step(Math.round(x), FLOOR, "walk", { pace: 9, spot: "floor" });
  function rest(s = CONFIG.mogulRests * (.5 + Math.random())) { clearTimeout(timer); M.free = true; if (alive()) timer = setTimeout(wander, s * 1000); }
  function settle() { hush(); M.free = true; pose(M.open ? (M.talk === "hmm" ? "think" : M.talk ? "talk" : "idle") : M.spot === "floor" ? "still" : "sit"); rest(); }
  function chat() {
    if (!room() || Math.random() > .5) return [];
    const m = moodNow(), news = m ? [] : newsLine(), l = m ? LINES[m] : LINES[season()];
    return [{ pose: "talk", face: 1, stay: 4200, say: news.length && Math.random() < .6 ? pick(news) : l[M.n++ % l.length] }];
  }
  /* decided when he gets there, because where he stands sets how much room a bubble has */
  const later = (fn) => { const s = { get pose() { this.now = this.now || fn()[0] || { pose: "idle", stay: 600 }; return this.now.pose; }, get say() { return this.now.say; }, get stay() { return this.now.stay; }, get face() { return this.now.face; } }; return [s]; };
  const down = () => ({ x: M.x, y: FLOOR, ms: Math.max(600, (FLOOR - M.y) * 4.6), pose: "float", spot: "floor" });
  /* off the thing he's on, and then clear of the page buttons */
  const drop = () => [...(M.y < FLOOR - 4 ? [down()] : []), ...(onMenu(M.x) ? [walk(M.x < 640 ? 340 : 930)] : [])];

  /* what he leaves behind. Messes (pee and poop) fade after 1 to 5 minutes, or when he cleans up */
  function item(cls, x, w, svg, minutes) {
    const d = document.createElement("div"); d.className = "it " + cls; d.style.left = x - w / 2 + "px"; d.style.width = w + "px"; d.innerHTML = svg; $("mmess").appendChild(d);
    if (minutes) setTimeout(() => { d.classList.add("gone"); setTimeout(() => d.remove(), 2000); }, minutes * 6e4); return d;
  }
  const A = ANTICS({ FLOOR, M, pick, item, leave: (kindOf, x, w = 80, svg = A.mess(kindOf)) => item(`mess ${kindOf} ${w > 80 ? "wide" : ""}`, x, w, svg, 1 + Math.random() * 4) });
  let went = Date.now(), last = [];
  const due = () => CONFIG.mogulBreaks > 0 && Date.now() - went > CONFIG.mogulBreaks * 6e4 && $("mmess").querySelectorAll(".mess").length < 3;
  /* he drops what he's doing and does this. Asked by voice, or by tapping him */
  function act(name, how) { if (/^p(ee|oop)$/.test(name)) went = Date.now(); last = [name, ...last].slice(0, 2); const first = drop(); run([...first, ...A.DO[name](how)], settle); }

  function wander() {
    if (!alive()) return;
    const m = moodNow(), corner = Math.random() < .5 ? 140 + Math.random() * 240 : 900 + Math.random() * 60;
    if (late() && !M.open) { if (M.pose === "sleep") rest(600); else run([...drop(), walk(940), { pose: "sleep", stay: 100 }], () => rest(600)); return; }
    if (due() && Math.random() < .5) { act(pick(["pee", "poop"])); return; }
    if (M.spot !== "floor") {
      const other = perches().find((q) => q.spot !== M.spot);
      if (other && Math.random() < .4) run([{ ...other, ms: 750, pose: "hop" }, ...later(chat)], settle, true); else run(drop(), settle); return;
    }
    if (m === "mad" && Math.random() < .4) { run([walk(corner), { pose: "sulk", stay: 15000 }], settle); return; } /* turns his back on you */
    if (A.deep()) { act(season() === "winter" && Math.random() < .6 ? "snowman" : "shovel"); return; }
    const ideas = ["climb", "stroll", "climb", ...A.ideas()].filter((q) => !last.includes(q) && (q !== "climb" || perches().length)), idea = pick(ideas);
    if (A.DO[idea]) { act(idea); return; }
    last = [idea, ...last].slice(0, 2);
    if (idea === "climb") {
      const to = perches()[0], wall = S.screen === 1 ? 1236 : 760, y = S.screen === 0 ? 200 : to.y; /* up the edge of the webcam, or of the screen */
      run([walk(wall), { x: wall, y, ms: Math.round((FLOOR - y) * 8.7), pose: "climb", spot: "wall" }, { pose: "climb-hold", stay: 1500 }, { ...to, ms: 900, pose: "hop" }, ...later(chat)], settle, true);
    } else run([walk(corner), ...later(chat)], settle);
  }

  /* ---------- answering. voice.js calls these. Whatever he is doing carries on ---------- */
  const busy = () => ["set", "pair", "msg"].some((id) => !$(id).hidden);
  function tell(text, cls, talk) {
    M.open = true; M.talk = talk; hush(); sync(); ans.hidden = !text; ans.className = cls; ans.textContent = text || "";
    /* mid-step he isn't where M says yet, so the bubble starts where he is and catches up with him */
    const t = new DOMMatrix(getComputedStyle(el).transform), to = { x: M.x, y: M.y }, ms = Math.hypot(to.x - t.m41, to.y - t.m42) > 4 ? 600 : 0;
    if (ms) { M.x = t.m41; M.y = t.m42; follow(0); M.x = to.x; M.y = to.y; void ans.offsetWidth; } follow(ms);
    if (M.free) pose(talk === "hmm" ? "think" : "talk", 1); else pose(M.pose);
  }
  /* true when he takes it. Otherwise voice.js uses the big page, as before */
  function think(mood) {
    if (!isOn() || busy()) return false;
    if (Timer.ringing) Timer.stop(); M.mood = mood; shut(); $("ans").hidden = true;
    tell("", "", "hmm"); return true; /* only the dots: what was asked is not put on the screen */
  }
  function answer(m) {
    if (!isOn() || busy()) return false;
    M.mood = m.mood || "";
    const html = m.scene && SCENES[m.scene.name] && SCENES[m.scene.name](m.scene.arg, m);
    if (html) { M.open = true; M.talk = ""; ans.hidden = true; hush(); show(m.scene.name, html); return true; }
    if (m.text.length > 240) { leave(); return false; }
    shut(); tell(m.text, m.text.length > 130 ? "long" : "", "yap"); if (Object.hasOwn(A.DO, m.go || "")) act(m.go); return true;
  }
  function doneTalking() { if (!M.open || M.scene) return; M.talk = ""; pose(M.free ? "idle" : M.pose); }
  function leave() { M.open = false; M.talk = ""; M.mood = ""; ans.hidden = true; shut(); sync(); if (M.free) { if (alive()) settle(); } else pose(M.pose); }
  function close() { if (M.open) leave(); }

  /* ---------- full-screen answers ---------- */
  function show(name, html) { shut(); const s = $("scene"); M.scene = name; s.innerHTML = html + `<button type="button" class="done">Done</button>`; s.hidden = false; sync(); if (SCENES[name].start) SCENES[name].start(s); }
  function shut() { if (!M.scene) return; if (SCENES[M.scene].stop) SCENES[M.scene].stop(); M.scene = ""; const s = $("scene"); s.hidden = true; s.innerHTML = ""; }
  $("scene").onclick = (e) => { if (!e.target.closest(".done")) return; if (Timer.ringing) Timer.stop(); vClose(); if (M.scene) leave(); };

  /* ---------- showing and hiding him ---------- */
  function sync() {
    const v = seen(), a = alive(); el.hidden = !v; $("mfall").hidden = !v; if (!v) { hush(); ans.hidden = true; } clearInterval(blinks);
    if (v) blinks = setInterval(() => { if (M.pose === "sleep") return; mg.classList.add("blink"); setTimeout(() => mg.classList.remove("blink"), 150); }, 5200);
    if (!isOn()) { $("mmess").innerHTML = ""; A.clear(); }
    if (a && !M.alive) { put(150, FLOOR, 0); M.spot = "floor"; M.prop = ""; pose("still"); rest(4); clearInterval(chores); chores = setInterval(weather, 60000); setTimeout(weather, 6000); }
    if (!a && M.alive) { clearTimeout(timer); clearInterval(chores); put(M.x, M.y, 0); }
    M.alive = a;
  }
  /* on every page: snow all day in winter, leaves two minutes out of every four in fall */
  let dry = 9, was2 = season();
  function weather() {
    if (season() !== was2) { was2 = season(); A.clear(); } if (late() || !A.wet() || M.scene) return;
    if (++dry >= (season() === "fall" ? 4 : 2)) { dry = 0; A.shower(); }
  }
  let taps = [];
  el.onclick = () => {
    if (M.open) return; taps = [...taps.filter((t) => Date.now() - t < 3000), Date.now()]; if (taps.length === 3) { taps = []; act(pick(["pee", "poop"])); return; } /* three quick taps and he has to go */
    if (M.free) run([{ pose: "talk", face: 1, stay: 3500, say: pick(moodNow() === "mad" ? LINES.pokemad : LINES.poke) }], settle, M.tied); else say(pick(LINES.poke), "sm");
  };
  ans.onclick = () => { if (M.open) vClose(); };
  /* the page changed under him: if he was up on something he floats down. Otherwise he carries on */
  const page = () => [S.screen, camView, S.mtn].join(); let was = page();
  addEventListener("screen", () => {
    const now = page(); if (now === was) return; was = now; sync(); if (!M.alive || !M.tied) return;
    const t = new DOMMatrix(getComputedStyle(el).transform); put(Math.round(t.m41), Math.round(t.m42), 0); /* where he really is, mid-step */
    const fall = drop(); M.spot = "floor"; M.edge = 1240; run(fall, settle);
  });
  document.addEventListener("visibilitychange", sync);
  put(M.x, M.y, 0); sync();
  return { think, answer, doneTalking, close, leave, show, sync, get open() { return M.open; }, get scene() { return M.scene; }, wander, act, A, M };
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
