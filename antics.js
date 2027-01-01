"use strict";
/* What Mogul does all day. Each antic returns a list of steps for run() in mogul.js, starting from the floor.
   K = the tools he needs from mogul.js. Props are groups in his drawing, turned on by p-... classes. */
const ANTICS = (K) => {
  const L = {
    pee: ["Yellow snow. Classic.", "Watering the plants.", "Nobody saw that."],
    name: ["Signed and dated.", "My best cursive yet.", "Limited edition. One of one."],
    dance: ["That was a lot of cocoa.", "I made a lake.", "Nobody ski through that."],
    blast: ["One small leak for mogulkind.", "Houston, I’m empty.", "Too much cocoa. Noted."],
    poop: ["That one’s a keeper.", "I’d give it ten minutes.", "Modern art.", "Don’t name it."],
    clean: ["Spotless. You’re welcome.", "This never happened.", "I should bill for this."],
    shovel: ["That’s what the blade is for.", "I was built for this. Literally.", "Driveway’s clear. Sort of."],
    snowman: ["I’ve named him Gus.", "He’s no help with the plowing.", "Finally, someone shorter."],
    sandman: ["He tans beautifully.", "Nobody tell the ocean.", "Gritty fellow."],
    dirtman: ["He’s a little rough.", "Don’t let him on the carpet.", "Mud. It’s a lifestyle."],
    leavesman: ["Do not sneeze.", "He’s only here for the season.", "One breeze from retirement."],
    nosnow: ["All gone. I’m out of a job.", "Done. I feel naked.", "Not a flake. You monster."],
    ski: ["Nailed it.", "Ten out of ten. I judged.", "No lift ticket required."],
    angel: ["It’s more of a rectangle angel.", "Art.", "A snowcat angel. A first."],
    flower: ["Grow faster.", "I’m basically a farmer.", "For you. Don’t pick it."],
    castle: ["Move-in ready.", "Ocean view. Eventually.", "I’m the king of this."],
    surf: ["Cowabunga, technically.", "Gnarly. Is that right?"],
    leaves: ["Worth it.", "I raked for this.", "There’s one in my exhaust."],
    groom: ["Corduroy. Don’t you dare ski it yet.", "Smooth as my delivery.", "First tracks go to Sammy."],
    fun: ["Cardio. Horrible.", "I’ve still got it.", "Nobody clap. Okay, clap."]
  };
  const F = K.FLOOR, pick = K.pick, asked = { until: 0 };
  /* snow lies here when it lies outside, and for 10 minutes after he is asked to make it snow */
  const ground = () => (Sky.snowy ? "snow" : season() === "fall" ? "leaves" : Date.now() < asked.until ? "snow" : ""), SNOWY = () => ground() === "snow", leafy = () => ground() === "leaves";
  const side = () => (Math.random() < .5 || Timer.t ? "l" : "r"), go = (x, pose = "walk", pace = 9) => ({ x: Math.round(x), y: F, pace, pose, spot: "floor" });
  const end = (list, face = 1) => ({ pose: "talk", face, stay: 4000, say: pick(list) }), wait = (pose, stay, say, more) => ({ pose, stay, say, face: 1, ...more });

  /* ---------- bathroom breaks ---------- */
  const MESS = {
    pee: () => (SNOWY() ? '<path d="M4 58C10 36 34 28 52 30s42 8 46 28z" fill="#EAF2F5"/><path d="M20 58c4-14 18-20 32-20s28 6 32 20z" fill="#FFE27A"/><path d="M34 58c3-8 10-11 18-11s15 3 18 11z" fill="#F5C93B"/>' : '<ellipse cx="50" cy="51" rx="46" ry="8" fill="#F5C93B"/><ellipse cx="40" cy="49" rx="20" ry="3" fill="#FFE88F"/>'),
    poop: () => '<g class="steam" fill="none" stroke="#C2D0D8" stroke-width="3" stroke-linecap="round"><path d="M34 12q-5-5 0-10"/><path d="M66 12q5-5 0-10"/></g><path d="M18 58a10 10 0 0 1 4-19a10 10 0 0 1 8-15c8-1 18-3 16-14c12 2 18 9 14 16a9 9 0 0 1 8 14a10 10 0 0 1 12 18z" fill="#8A5A34"/><path d="M27 41q20 6 40-2M35 27q12 4 24-1" fill="none" stroke="#6B4224" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="47" r="2.500" fill="#0A1014"/><circle cx="56" cy="47" r="2.500" fill="#0A1014"/><path d="M45 51q4 4 8 0" fill="none" stroke="#0A1014" stroke-width="2.200" stroke-linecap="round"/>'
  };
  const LAKE = () => `<svg viewBox="0 0 250 48" aria-hidden="true">${SNOWY() ? '<path d="M2 47q14-26 60-24q30-10 66-4q40-8 70 4q42 0 50 24z" fill="#EAF2F5"/>' : ""}<ellipse cx="125" cy="39" rx="108" ry="8.500" fill="#F5C93B"/><ellipse cx="100" cy="36" rx="52" ry="3" fill="#FFE88F"/></svg>`;
  const NAME = () => `<svg viewBox="0 0 210 48" aria-hidden="true">${SNOWY() ? '<path d="M0 48q4-40 40-43q70-6 130 0q36 4 40 43z" fill="#EAF2F5"/>' : ""}<g fill="none" stroke="#F2BE22" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${["M4 36L10 13L18 28L26 13L32 36", "M18 12a13 12 0 1 0 .1 0z", "M31 16Q16 6 8 20Q4 36 20 36Q31 36 31 26H21", "M6 12V26Q6 36 18 36T30 26V12", "M8 12V36H28"].map((d, n) => `<g transform="translate(${7 + n * 40} 1)"><path class="ltr" style="animation-delay:${n * .7}s" d="${d}"/></g>`).join("")}</g></svg>`;
  /* the jet that lifts him. It grows as fast as he rises, and run() takes it away if he is interrupted */
  const LIFT = 330;
  function jet(x, up, ms) {
    let d = $("mmess").querySelector(".jet"); if (!d) { d = document.createElement("div"); d.className = "jet"; d.style.left = x - 13 + "px"; d.style.height = LIFT + "px"; d.innerHTML = "<i></i><i></i>"; $("mmess").appendChild(d); void d.offsetWidth; }
    d.style.transition = `transform ${ms}ms linear`; d.style.transform = `scaleY(${up ? 1 : 0})`;
  }
  /* four ways to pee. Each is a list of steps, starting where he stops */
  const GAGS = {
    classic: { at: () => (Math.random() < .5 ? 150 + Math.random() * 90 : 940 + Math.random() * 20), steps: (x) => [
      { pose: "pee", face: 1, stay: 1100, say: "Don’t look.", do: () => K.leave("pee", x + 50) }, { pose: "pee", face: 1, stay: 3000, say: "♪ ♫ ♪" },
      { pose: "still", face: 1, stay: 900, say: "…done?" }, { pose: "pee", face: 1, stay: 700, say: "Nope." }, { pose: "still", face: 1, stay: 500 }, { pose: "pee", face: 1, stay: 450 },
      { pose: "shimmy", face: 1, stay: 800 }, { x: x - 40, y: K.FLOOR, ms: 500, pose: "hop", face: 1 }, { pose: "talk", face: 1, stay: 4000, say: K.pick(L.pee) }] },
    name: { at: () => 133, steps: (x) => [
      { pose: "still", face: 1, stay: 1300, say: "Watch this." }, { pose: "pee", face: 1, stay: 500, do: () => K.leave("pee", x + 137, 210, NAME()) },
      { x: x + 160, y: K.FLOOR, ms: 2800, stay: 500, pose: "pee strut", face: 1 }, { pose: "shimmy", face: 1, stay: 700 },
      { x: 118, y: K.FLOOR, ms: 800, pose: "hop", face: -1 }, { pose: "talk", face: 1, stay: 4500, say: K.pick(L.name) }] },
    dance: { at: () => 250, steps: (x) => [
      { pose: "hold", face: 1, stay: 1500, say: "Uh oh." }, { x: x + 90, y: K.FLOOR, ms: 420, pose: "walk" }, { pose: "hold", face: 1, stay: 700, say: "Occupied?!" }, { x: x - 90, y: K.FLOOR, ms: 700, pose: "walk" }, { pose: "hold", face: -1, stay: 800, say: "Who puts a menu here?" },
      { x, y: K.FLOOR, ms: 420, pose: "walk" }, { pose: "hold", face: 1, stay: 700, say: "Too late." }, { pose: "relief", face: 1, stay: 4600, say: "Ahhhhhhhhh.", do: () => K.leave("pee", x + 10, 250, LAKE()) },
      { pose: "shimmy", face: 1, stay: 700 }, { pose: "talk", face: 1, stay: 4000, say: K.pick(L.dance) }] },
    blast: { at: () => 950, steps: (x) => [
      { pose: "pee", face: 1, stay: 1300, say: "♪ ♫ ♪" }, { pose: "hold", face: 1, stay: 900, say: "Hm. That’s a lot." },
      { x, y: K.FLOOR - LIFT, ms: 650, pose: "blast", face: 1, do: () => jet(x, true, 650) }, { pose: "blast", face: 1, stay: 1500, say: "WHOA WHOA WHOA" }, { pose: "blast spin", face: 1, stay: 1500, say: "I CAN SEE BACHELOR" },
      { x, y: K.FLOOR, ms: 420, pose: "blast", do: () => jet(x, false, 420) }, { pose: "splat", face: 1, stay: 1300, do: () => K.leave("pee", x + 45, 250, LAKE()) }, { pose: "talk", face: 1, stay: 4000, say: K.pick(L.blast) }] }
  };
  const order = Object.keys(GAGS).sort(() => Math.random() - .5); let turn = 0; /* a different one each time */
  function pee(gag = order[turn++ % order.length]) { const x = Math.round(GAGS[gag].at()); return [go(x), ...GAGS[gag].steps(x)]; }
  function poop() {
    const x = Math.round(Math.random() < .5 ? 150 + Math.random() * 90 : 940 + Math.random() * 20);
    return [go(x), wait("squat", 900, "One moment."), wait("squat", 3400, "Nnnngh."), { x: x + 90, y: F, ms: 550, pose: "hop", face: -1, do: () => K.leave("poop", x) }, end(L.poop, -1)];
  }
  /* he mops up pee and bags poop, one after another from where he is */
  function clean() {
    const list = [...$("mmess").querySelectorAll(".mess:not(.gone)")].map((d) => ({ d, x: d.offsetLeft + d.offsetWidth / 2, half: d.offsetWidth / 2, poop: d.classList.contains("poop") })).sort((a, b) => Math.abs(a.x - K.M.x) - Math.abs(b.x - K.M.x));
    if (!list.length) return [{ pose: "talk", face: 1, stay: 3500, say: "Already spotless. Suspicious, I know." }];
    const away = (d, how, ms) => { d.style.animation = "none"; d.style.transition = `transform ${ms}ms ease-in, opacity ${ms}ms ease-in`; void d.offsetWidth; d.style.transform = how; d.style.opacity = 0; setTimeout(() => d.remove(), ms); };
    return [...list.flatMap(({ d, x, half, poop }) => (poop ? [go(x - 62), wait("still", 900, "Ew. Mine, but ew."), wait("scoop", 1300, "", { prop: "bag", do: () => away(d, "translate(-14px,-34px) scale(.15)", 1100) }), wait("still", 700, "Got it.", { prop: "bag" })]
      : [go(x - half - 30), wait("scrub", half > 60 ? 1200 : 700, "♪ ♫ ♪", { prop: "mop" }), { x: x + half - 30, y: F, ms: half * 34, pose: "scrub strut", prop: "mop", face: 1, do: (ms) => away(d, "scaleY(.3)", ms) }])), end(L.clean)];
  }

  /* ---------- snow in winter and leaves in fall pile up on both sides of the page buttons. level 0 to 1 ---------- */
  const BANK = { l: { x: 84, w: 306, far: 130, near: 372 }, r: { x: 898, w: 340, far: 1176, near: 925 } }, level = { l: 0, r: 0 };
  const LEAF = ["#D9693A", "#F2A33A", "#A8432B", "#E0B04A"];
  const hills = (w) => (leafy() ? Array.from({ length: Math.round(w / 9) }, (_, i) => { const k = (i * 9 + 6) / w, h = 26 * Math.sin(Math.PI * k), x = i * 9 + 6; return [0, .5, 1].map((q, n) => `<ellipse cx="${x + n * 3}" cy="${(38 - h * q).toFixed(1)}" rx="8" ry="4.500" transform="rotate(${(i * 47 + n * 60) % 180} ${x + n * 3} ${(38 - h * q).toFixed(1)})" fill="${LEAF[(i + n) % 4]}"/>`).join(""); }).join("")
    : `<path d="M0 40Q${w * .12} 20 ${w * .28} 14T${w * .55} 9T${w * .8} 15T${w} 40z" fill="#DCE9EF"/><path d="M0 40Q${w * .2} 28 ${w * .4} 25T${w * .75} 27T${w} 40z" fill="#C3D8E2"/>`);
  function bank(k) { let d = $("mbank").querySelector("." + k); if (!d) { d = document.createElement("div"); d.className = "bank " + k; d.style.left = BANK[k].x + "px"; d.style.width = BANK[k].w + "px"; d.innerHTML = `<svg width="${BANK[k].w}" height="40" viewBox="0 0 ${BANK[k].w} 40" aria-hidden="true">${hills(BANK[k].w)}</svg>`; $("mbank").appendChild(d); void d.offsetWidth; } return d; }
  function pile(k, to, ms) { level[k] = Math.min(1, to); const d = bank(k); d.style.transition = `transform ${ms}ms linear`; d.style.transform = `scaleY(${level[k]})`; }
  /* The snow is just there, without falling, since falling snow slowed the frame down. A side he has cleared fills in again within two minutes */
  const DEEP = .8, cleared = { l: 0, r: 0 };
  function settle() { if (SNOWY()) Ledges.set(1); ["l", "r"].forEach((k) => { if (!level[k] && Date.now() - cleared[k] > 45000) pile(k, DEEP, cleared[k] ? 1500 : 0); }); }
  let stop;
  /* flakes or leaves, only when he is asked to make it snow. They move 20 times a second, all at the same moment (so times are in
     whole twentieths). On the frame that takes 14% of the processor, and 36% when they move smoothly */
  function shower(ms) {
    if (CONFIG.snowflakes <= 0) return; clearTimeout(stop); const f = $("mfall"), fall = leafy(); if (!fall) { Sky.clear(false); asked.until = Date.now() + 10 * 6e4; dispatchEvent(new Event("ground")); }
    f.innerHTML = Array.from({ length: CONFIG.snowflakes }, (_, i) => { const t = (fall ? 9 : 8) + (i * 37 % 10) / 2, w = fall ? 14 : 6 + i * 5 % 6; return `<i style="left:${Math.round((i + .3 + Math.random() * .5) * 1280 / CONFIG.snowflakes)}px;width:${w}px;height:${fall ? 9 : w}px;background:${fall ? LEAF[i % 4] : "#EAF2F5"};--dx:${Math.round(Math.random() * 120 - 60)}px;animation-duration:${t}s;animation-timing-function:steps(${t * 20});animation-delay:${(i * 1.3 % 5).toFixed(1)}s"></i>`; }).join("");
    stop = setTimeout(() => { f.innerHTML = ""; }, ms); ["l", "r"].forEach((k) => pile(k, 1, 3000));
  }
  const wet = () => !!ground();
  /* snow left alone is cleared when he is turned off or the season changes */
  function clear() { Ledges.clear(); clearTimeout(stop); $("mfall").innerHTML = ""; $("mbank").innerHTML = ""; level.l = level.r = cleared.l = cleared.r = 0; }
  const deep = () => (level.l >= .6 || level.r >= .6 ? (Timer.t || level.r < .6 || (level.l >= .6 && Math.random() < .5) ? "l" : "r") : "");
  /* he pushes it all to the far end, where it turns into something */
  function shovel(k = deep() || side(), then = null) {
    const b = BANK[k], fall = leafy(), tool = fall ? "rake" : isCat ? "blade" : "shovel", thin = level[k] < .5;
    return [...(thin ? [wait("still", 1800, "Give me a second.", { do: () => pile(k, .9, 1600) })] : []), go(b.near), wait("still", 1100, fall ? "Rake time." : "Somebody has to.", { prop: tool, face: k === "l" ? -1 : 1 }),
      { x: b.far + (k === "l" ? 62 : -62), y: F, ms: 3600, pose: "plow", prop: tool, do: (ms) => { const d = bank(k); d.style.transformOrigin = k === "l" ? "0 100%" : "100% 100%"; d.style.transition = `transform ${ms}ms linear`; d.style.transform = `scale(.12,${Math.max(1, level[k] * 1.5)})`; level[k] = 0; cleared[k] = Date.now(); } },
      wait("still", 900, "Phew.", { prop: tool, face: k === "l" ? -1 : 1, do: () => { const d = bank(k); d.style.transition = "opacity .8s"; d.style.opacity = 0; setTimeout(() => d.remove(), 800); if (!then) K.item("heap", b.far, 96, fall ? heapLeaves() : HEAP, 4); } }),
      ...(then ? then(k, b.far) : fall ? dive(k, b.far) : [end(L.shovel, k === "l" ? 1 : -1)])];
  }
  const HEAP = '<svg viewBox="0 0 96 44" aria-hidden="true"><path d="M2 44Q16 14 40 8q22-6 36 12q14 12 18 24z" fill="#EAF2F5"/><path d="M2 44Q30 28 56 32q26 2 38 12z" fill="#C3D8E2"/></svg>';
  const heapLeaves = () => `<svg viewBox="0 0 96 44" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => { const x = 6 + i * 37 % 84, h = 34 * Math.sin(Math.PI * (x + 2) / 100) * ((i * 13 % 10) / 10); return `<ellipse cx="${x}" cy="${(40 - h).toFixed(1)}" rx="9" ry="5" transform="rotate(${i * 53 % 180} ${x} ${(40 - h).toFixed(1)})" fill="${LEAF[i % 4]}"/>`; }).join("")}</svg>`;
  /* into the leaves */
  const dive = (k, x) => [wait("jacks", 900, "Obviously I’m jumping in."), { x, y: F - 110, ms: 420, pose: "hop" }, { x, y: F, ms: 260, pose: "hop" }, wait("splat", 1300, "", { do: () => { const h = $("mmess").querySelector(".heap:last-child"); if (h) h.classList.add("burst"); } }), end(L.leaves, k === "l" ? 1 : -1)];

  /* ---------- building ---------- */
  /* what things are made of. He goes by what was asked for, whatever is lying around. The colors are in mogul.css (.m-... and .p-m-...) */
  const STUFF = ["snow", "dirt", "sand", "wood", "leaves"], from = (how, list = STUFF) => String(how || "").split(" ").find((w) => list.includes(w)) || "";
  const MAN = `<svg viewBox="0 0 80 108" aria-hidden="true"><g class="s1"><circle cx="40" cy="82" r="27" fill="var(--sn)"/><path d="M15 92a27 27 0 0 0 50 0q-25 12-50 0z" fill="var(--sn2)"/></g><g class="s2"><circle cx="40" cy="46" r="19" fill="var(--sn)"/><path d="M22 44L6 32M58 44L74 30M8 38L4 40M72 36l6-1" stroke="#7A5234" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="42" r="2.200" fill="#0A1014"/><circle cx="40" cy="51" r="2.200" fill="#0A1014"/></g><g class="s3"><circle cx="40" cy="21" r="14" fill="var(--sn)"/><circle cx="35" cy="19" r="2" fill="#0A1014"/><circle cx="45" cy="19" r="2" fill="#0A1014"/><path d="M40 23l14 3-14 2z" fill="#E88A4C"/><path d="M27 12h26v-4H48V-5H32V8H27z" fill="#22303A"/><path d="M32 3h16v4H32z" fill="#E88A4C"/><path d="M28 33q12 6 24 0" stroke="#A8432B" stroke-width="5" fill="none" stroke-linecap="round"/></g></svg>`;
  const man = (stuff) => (k, x) => {
    const dir = k === "l" ? 1 : -1, at = x + dir * 62; let d; const show = (n) => () => { d = d || K.item("man m-" + stuff, x, 58, MAN, 15); d.classList.add("s" + n); };
    return [wait("scoop", 1500, "I have a vision.", { face: -dir }), wait("scoop", 900, "", { face: -dir, do: show(1) }), { x: at + dir * 70, y: F, ms: 700, pose: "walk" }, { x: at, y: F, ms: 1300, pose: "push", do: (ms) => ball(at + dir * 26, x, ms, stuff) },
      { x: at, y: F, ms: 500, pose: "hop", face: -dir, do: show(2) }, wait("still", 900, "Steady…", { face: -dir }), wait("jacks", 700, "", { face: -dir, do: show(3) }), wait("wave", 1500, "", { face: -dir }), end(L[stuff + "man"], dir)];
  };
  function ball(from, to, ms, stuff) { const d = K.item("ball m-" + stuff, from, 38, '<svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="18" fill="var(--sn)"/><path d="M8 14q5-7 12-6M28 14q2 6-1 11" fill="none" stroke="var(--sn2)" stroke-width="3" stroke-linecap="round"/></svg>', 0); d.style.transform = "scale(.4)"; void d.offsetWidth; d.style.transition = `transform ${ms}ms linear`; d.style.transform = `translateX(${to - from}px) scale(1)`; setTimeout(() => d.remove(), ms); }
  const snowman = (how) => { const stuff = from(how, ["sand", "dirt", "leaves"]) || "snow"; return stuff === "snow" && SNOWY() ? shovel(undefined, man(stuff)) : [go(BANK.l.far + 62), ...man(stuff)("l", BANK.l.far)]; };
  const CASTLE = '<svg viewBox="0 0 110 80" aria-hidden="true"><path d="M8 80V34h6v6h6v-6h6v6h6v-6h6v14h34V34h6v6h6v-6h6v6h6v-6h6v46z" fill="#E6C98B"/><path d="M42 48V20h5v5h5v-5h6v5h5v-5h5v28z" fill="#F0D9A2"/><path d="M47 80V66q8-10 16 0v14z" fill="#A98646"/><path d="M55 20V2" stroke="#7A8F9B" stroke-width="2.500"/><path d="M56 2l16 5-16 6z" fill="#35B3B0"/></svg>';
  const FLOWER = '<svg viewBox="0 0 50 74" aria-hidden="true"><path d="M25 74Q23 52 25 30" stroke="#6FA653" stroke-width="4" fill="none"/><path d="M25 60q-14-2-16-13 12 0 16 13zM25 54q13-3 15-13-12 1-15 13z" fill="#7DBB5E"/><g fill="#F08FB0"><circle cx="25" cy="11" r="8"/><circle cx="35" cy="18" r="8"/><circle cx="31" cy="29" r="8"/><circle cx="19" cy="29" r="8"/><circle cx="15" cy="18" r="8"/></g><circle cx="25" cy="21" r="6" fill="#FFD36E"/></svg>';
  function make(kind, w, svg, minutes, words, prop) { const k = side(), dir = k === "l" ? 1 : -1, x = k === "l" ? 120 + Math.random() * 60 : 1130, at = x + dir * (w / 2 + 32); return [go(at), wait("scoop", 1500, words, { face: -dir }), wait(prop ? "still" : "scoop", 3000, "", { face: -dir, prop, do: () => K.item(kind + " grow", x, w, svg, 10) }), wait("wave", 1200, "", { face: -dir })]; }

  /* ---------- the rest ---------- */
  /* right across the bottom and back. He is quick, and taps go through him on the way */
  const ride = (prop, words, list) => () => { const l = K.M.x < 640, a = l ? 130 : 1150, b = l ? 1150 : 130; return [go(a), wait("still", 1200, words, { prop, face: l ? 1 : -1 }), { x: b, y: F, ms: 1700, pose: "ride", prop }, { x: b, y: F, ms: 600, pose: "hop", prop, face: l ? -1 : 1 }, { x: a, y: F, ms: 1500, pose: "ride", prop }, end(list, l ? 1 : -1)]; };
  /* up the screen on a chairlift, then down again in wide turns, leaving tracks that fade */
  const line = (cls, box, d, style) => { const e = K.item(cls, box[0] + box[2] / 2, box[2], `<svg viewBox="${box.join(" ")}" aria-hidden="true"><path d="${d}" fill="none" stroke-linecap="round" ${style}/></svg>`); e.style.top = box[1] + "px"; e.style.left = box[0] + "px"; return e; };
  function ski() {
    const at = K.M.x < 640 ? 1 : -1, X = (x) => (at === 1 ? x : 1280 - x), top = { x: X(1130), y: 190 }, pts = [[1130, 190], [700, 330], [1010, 480], [420, 640], [230, F]].map(([x, y]) => [X(x), y]);
    let cable; const tracks = [], undo = () => { cable && cable.remove(); tracks.forEach((t) => { t.classList.add("off"); setTimeout(() => t.remove(), 3000); }); };
    const turn = (i, ms, pose = "carve", more) => { const [x0, y0] = pts[i - 1], [x, y] = pts[i]; return { x, y, ms, pose, prop: "skis", ...more, do: () => { const b = [Math.min(x0, x) - 8, y0 - 8, Math.abs(x - x0) + 16, y - y0 + 16], t = line("track", b, `M${x0} ${y0}Q${(x0 + x) / 2} ${y0 + (y - y0) * .3} ${x} ${y}`, 'stroke="#5F7F90" stroke-width="5"'); tracks.push(t); setTimeout(() => t.classList.add("on"), ms * .7); } }; };
    return [go(X(110)), wait("still", 1100, "First chair.", { prop: "skis", face: at, do: () => { cable = line("cable", [0, 0, 1280, 800], `M${X(20)} ${F - 105}L${X(1270)} -51`, 'stroke="#3B4A54" stroke-width="3"'); } }),
      { ...top, ms: 6500, pose: "lift", prop: "skis" }, wait("still", 1300, K.pick(["Dropping in.", "Nobody else on the hill. Perfect.", "Goggles down."]), { prop: "skis", face: -at, do: () => { cable.remove(); } }),
      turn(1, 1050), turn(2, 850), turn(3, 1150), turn(4, 600, "tuck"), wait("stop", 1000, "", { prop: "skis", do: undo }), wait("jacks", 900), end(L.ski, at)];
  }
  const RAMP = '<svg viewBox="0 0 150 66" aria-hidden="true"><path d="M0 66Q86 62 146 2l4 64z" fill="var(--sn)"/><path d="M40 66Q112 56 146 14l4 52z" fill="var(--sn2)"/><path d="M146 2V-22" stroke="#7A8F9B" stroke-width="3"/><path d="M146-22l-20 6 20 7z" fill="#D9793F"/></svg>';
  /* the snowcat pushes it up in three goes, then grooms the way in */
  const RIDES = { skis: "snow", bike: "dirt", skateboard: "wood", surfboard: "sand" };
  function plowRamp(stuff) {
    const blade = "blade p-m-" + stuff, snow = stuff === "snow";
    let d; const push = (n, sx, sy) => ({ x: 205 + n * 6, y: F, ms: 1000, pose: "plow", prop: blade, face: 1, do: (ms) => { if (!d) { d = K.item("ramp m-" + stuff, 300, 150, RAMP, 10); d.style.transform = "scale(.5,0)"; void d.offsetWidth; } d.style.transition = `transform ${ms}ms ease-out, opacity 2s`; d.style.transform = `scale(${sx},${sy})`; } }), back = { x: 128, y: F, ms: 650, pose: "groom", prop: blade, face: 1 };
    return [go(128), wait("still", 1400, snow ? "This needs a ramp." : { dirt: "Somebody order dirt?", wood: "I know a guy with plywood.", sand: "Sand. It gets everywhere.", leaves: "Leaves. Bold choice." }[stuff], { prop: blade }), push(0, .75, .3), back, push(1, .9, .68), back, push(2, 1, 1), wait("still", 900, "Structurally sound. Probably.", { prop: blade }), ...(snow ? [{ x: 70, y: F, ms: 300, pose: "groom", face: 1 }, { x: 215, y: F, ms: 1500, pose: "groom", prop: "till", face: 1, do: (ms) => cord(40, 235, ms, 1, 0) }] : [])];
  }
  /* corduroy: the lines a groomer leaves. It is laid behind him as he goes. row 0 is the front one */
  function cord(from, to, ms, dir, row) {
    const w = to - from, d = K.item("cord", from + w / 2, w, "", 6), hide = dir > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)"; d.style.bottom = row * 7 + "px"; d.style.clipPath = hide; void d.offsetWidth; d.style.transition = `clip-path ${ms}ms linear, opacity 2s`; d.style.clipPath = "inset(0 0 0 0)";
  }
  /* there and back across the bottom. */
  function groom() {
    const l = K.M.x < 640, a = l ? 70 : 1210, b = l ? 1210 : 70, dir = l ? 1 : -1, pass = (to, d, row) => ({ x: to, y: F, ms: 6200, pose: "groom", prop: "till", face: d, do: (ms) => { cord(0, 1280, ms, d, row); } });
    return [go(a), wait("still", 1300, pick(["Time to groom.", "Corduroy, coming up.", "Mind the machine."]), { prop: "till", face: dir, do: () => $("mmess").querySelectorAll(".cord").forEach((c) => c.remove()) }), pass(b, dir, 0), wait("still", 500, "", { prop: "till", face: -dir }), pass(a, -dir, 1), end(L.groom, dir)];
  }
  /* he builds a ramp on the left, unless there is one, and flies over the page buttons */
  function jump(how) {
    const named = from(how), ride = from(how, Object.keys(RIDES)) || { dirt: "bike", wood: "skateboard", sand: "surfboard" }[named] || "skis", stuff = named || RIDES[ride];
    $("mmess").querySelectorAll(`.ramp:not(.m-${stuff})`).forEach((d) => d.remove()); /* one made of something else */
    const built = $("mmess").querySelector(".ramp:not(.gone)"), at = (x, up, ms, more) => ({ x, y: F - up, ms, pose: "ride spin", prop: ride, ...more }), crash = Math.random() < .5;
    return [...(built ? [] : isCat ? plowRamp(stuff) : [go(190), wait("scoop", 1400, "This needs a ramp."), wait("scoop", 3000, "", { do: () => K.item("ramp grow m-" + stuff, 300, 150, RAMP, 10) }), wait("still", 1100, "Structurally sound. Probably.")]),
      go(110), wait("still", 1500, "Watch this.", { prop: ride }), { x: 235, y: F, ms: 450, pose: "ride", prop: ride }, { x: 368, y: F - 62, ms: 380, pose: "ride", prop: ride },
      at(520, 210, 380, { say: "WHEEEEEE" }), at(680, 260, 380), at(840, 190, 380), at(990, 0, 420),
      ...(crash ? [wait("splat", 1300), end(["Meant to do that.", stuff === "snow" ? "The snow broke my fall. I am the snow." : `The ${stuff} broke my fall. Barely.`, "Did anyone film it?"])] : [{ x: 1060, y: F, ms: 350, pose: "ride", prop: ride }, wait("jacks", 1500, "STUCK IT!"), end(["Ten, ten, and a nine from the snowman.", "New personal best.", stuff === "snow" ? "Olympics, call me." : "X Games, call me."], -1)])];
  }
  /* every bit of snow goes, and stays gone for the rest of the day */
  const SNOWMADE = ".m-snow,.heap,.print,.cord";
  function nosnow() {
    const made = () => [...$("mmess").querySelectorAll(SNOWMADE)].filter((d) => !d.classList.contains("gone")), none = () => { asked.until = 0; Sky.clear(true); };
    if (!SNOWY() && !made().length) return [wait("still", 1200, "", { do: none }), wait("talk", 4000, "What snow? I checked everywhere.")];
    const sweep = (ms) => {
      const pass = (x, fn) => setTimeout(fn, ms * Math.max(0, Math.min(1, (x - 60) / 1160)));
      made().forEach((d) => pass(d.offsetLeft + d.offsetWidth / 2, () => { d.classList.add("gone"); setTimeout(() => d.remove(), 2000); }));
      if (SNOWY()) ["l", "r"].forEach((k) => pass(BANK[k].x + BANK[k].w / 2, () => { const d = $("mbank").querySelector("." + k); if (d) { d.style.transition = "opacity .8s"; d.style.opacity = 0; } }));
    };
    return [go(60), wait("still", 1300, pick(["All of it? Fine.", "Stand back.", "This hurts me, you know."]), { prop: "blade" }), { x: 1210, y: F, ms: 4200, pose: "plow", prop: "blade", face: 1, do: sweep }, wait("still", 900, "", { face: -1, do: none }), end(L.nosnow, -1)];
  }
  const ANGEL = '<svg viewBox="0 0 130 40" aria-hidden="true"><path d="M2 40Q10 8 40 6q25-6 50 0 30 2 38 34z" fill="#EAF2F5"/><path d="M65 12c9 0 11 7 10 12l24-9q8 8 0 17l-22 3H53l-22-3q-8-9 0-17l24 9c-1-5 1-12 10-12z" fill="#B9CFDA"/></svg>';
  const spot = () => (Math.random() < .5 ? 160 + Math.random() * 120 : 930 + Math.random() * 60);
  const angel = () => { const x = Math.round(spot()); return [go(x), wait("still", 1000, "Timber."), wait("angel", 4200, "Swoosh. Swoosh."), { x: x + 105, y: F, ms: 600, pose: "hop", face: -1, do: () => K.item("print", x, 120, ANGEL, 5) }, end(L.angel, 1)]; };
  const DO = {
    pee, poop, clean, shovel, rake: shovel, snowman, angel, jump, groom, nosnow, snow: () => [wait("jacks", 1800, "Let it snow.", { do: () => shower(30000) })],
    ski, surf: ride("board", "Surf’s up.", L.surf),
    flower: () => [...make("flower", 44, FLOWER, 10, "Planting something.", "can"), end(L.flower)], sandcastle: () => [...make("castle", 104, CASTLE, 10, "Digging the moat."), end(L.castle)],
    exercise: () => [go(spot()), wait("jacks", 2600, "One, two…"), wait("jacks", 2200, "…nineteen, twenty."), end(L.fun)], dance: () => [go(spot()), wait("dance", 5000, "♪ ♫ ♪"), wait("dance", 1500, "Big finish."), end(L.fun)]
  };
  /* on his own he only plays in the snow while there is some */
  const SNOW = ["shovel", "snowman", "ski", "angel", "jump", "groom", "groom"], YEAR = { winter: ["ski", "jump"], spring: ["flower", "flower"], summer: ["sandcastle", "surf"], fall: ["rake"] };
  const mess = (kindOf) => `<svg viewBox="0 0 100 60" aria-hidden="true">${MESS[kindOf]()}</svg>`;
  return { DO, mess, settle, clear, wet, ground, ideas: () => [...(SNOWY() ? SNOW : YEAR[season()]), "exercise", "dance"], pile };
};
