"use strict";
/* The Training page: your own workouts, practices and meters from Threshold.
   T = { days: [{ d, off, items: [{ slot: "AM", text, more, own, done }], practice: { s, e, where } }], meters: { day: meters }, best: [{ distance, seconds }] }
   d is a day, s and e are local times, more is the coach's extra lines, own = on your own. */
const T = { data: store.get("training", null), view: "" };
/* While a Winter League season is on, the page opens on it.
   T.data.league = { name, week, weeks, weekEnds, ends, until: the last day to show it, over, me: { weekMeters, meters, metersPlace, points }, ahead and behind: { name, value } for whoever is next to you in season meters, or null,
     overall: [{ place, name, color, score, me }], weekTeams: [{ place, name, color, earns, points, pointsPlace, pointsEarn, meters, metersPlace, metersEarn, me }],
     byPoints: [{ place, name, team, value, me }], byMeters: the same }
   weekTeams has every team, with the standings points it would get if the week ended now. The other lists are the top three, plus your own row when it is lower. */
const leagueOn = () => !!T.data?.league && (T.data.league.until || T.data.league.ends) >= today();
const trainView = () => (leagueOn() ? T.view || (T.data.league.over ? "workouts" : "league") : "workouts");
const trainSeg = () => (leagueOn() ? `<div class="seg" role="group" aria-label="Training">${[["league", "League"], ["workouts", "Workouts"]].map(([k, n]) => `<button type="button" data-train="${k}" aria-pressed="${trainView() === k}">${n}</button>`).join("")}</div>` : `<span class="mut" style="font-size:18px">From Threshold</span>`);
const nth = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
const meters = (m) => Math.round(m).toLocaleString("en-US"), pts = (p) => (Math.round(p * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 });
function drawLeague() {
  const g = T.data.league, left = Math.round((D(g.weekEnds) - D(today())) / 864e5);
  const big = (v, unit, note) => `<div><b>${v}</b><span>${unit}</span><small>${note}</small></div>`;
  const who = (x) => `<b>${x.place}</b>${x.color ? `<i style="background:${esc(x.color)}"></i>` : ""}<div class="ln"><div class="ell">${esc(x.name)}</div>${x.team ? `<small class="ell">${esc(x.team)}</small>` : ""}</div>`;
  const row = (x, val, c = "") => `<div class="lrow${c}${x.me ? " me" : ""}">${who(x)}${val}</div>`;
  const cell = (v, place, earn) => `<div class="lc">${v}<small>${place ? `${nth(place)}, +${earn}` : "none yet"}</small></div>`;
  const solo = (title, list, f) => `<section class="solo${list.length > 3 ? " four" : ""}"><h2>${title}<span>season</span></h2>${list.map((x) => row(x, `<div class="lv">${f(x.value)}</div>`, " sm")).join("")}</section>`;
  /* second, first, third, like a real podium, each with its distance from you */
  const mine = g.me.meters, podium = [1, 0, 2].map((i) => g.byMeters[i]).filter(Boolean).map((x) => { const gap = Math.round(x.value) - Math.round(mine); return `<div class="p${Math.min(3, x.place)}${x.me ? " me" : ""}"><strong class="ell">${esc(x.name)}</strong><em>${meters(x.value)}</em><small>${x.me ? "You" : gap ? `${meters(Math.abs(gap))} ${gap > 0 ? "ahead" : "behind"}` : "Tied with you"}</small><i>${x.place}</i></div>`; }).join("");
  const spot = g.me.metersPlace, chase = `You’re ${nth(spot)}${g.behind ? `, ${esc(g.behind.name)} is behind you` : ""}`;
  $("training").innerHTML = `<div class="row"><div><h1 class="title">${esc(g.name)}</h1><div class="mut" style="font-size:18px;line-height:24px">${g.over ? "Final standings" : `Week ${g.week} of ${g.weeks}, ${left > 1 ? `${left} days left` : left === 1 ? "ends tomorrow" : left === 0 ? "ends today" : "ended"}`}</div></div>${trainSeg()}</div>
<div class="ltop"><section class="pod"><h2>Season meters<span>${chase}</span></h2><div>${podium}</div></section>
<section><h2>You</h2><div>${big(meters(g.me.weekMeters), "meters", g.over ? "Last week" : "This week")}${big(meters(g.me.meters), "meters", "Season")}${big(pts(g.me.points), "points", "Season")}</div></section></div>
<div class="lists"><section><h2>Teams overall</h2>${g.overall.map((x) => row(x, `<div class="lv">${pts(x.score)}</div>`)).join("")}</section>
<section class="lweek"><h2>Teams ${g.over ? "last" : "this"} week<span>Points</span><span>Meters</span><span>${g.over ? "Earned" : "Earns"}</span></h2>${g.weekTeams.map((x) => row(x, cell(pts(x.points), x.pointsPlace, x.pointsEarn) + cell(meters(x.meters), x.metersPlace, x.metersEarn) + `<div class="lv">+${pts(x.earns)}</div>`, " sm")).join("")}</section>
<div>${solo("Individual points", g.byPoints, pts)}${solo("Individual meters", g.byMeters, meters)}</div></div>`;
}
const race = (s, tenths) => { const m = Math.floor(s / 60), x = s - m * 60; return `${m}:${(tenths ? x.toFixed(1) : String(Math.round(x))).padStart(tenths ? 4 : 2, "0")}`; };
/* "2k+18-20" means that many seconds slower than your 2k split */
function paceOf(text, best) {
  const m = /2k\s*\+\s*(\d+)(?:\s*-\s*(\d+))?/i.exec(text), b = best.find((x) => x.distance === 2000); if (!m || !b) return "";
  const at = (n) => race(b.seconds / 4 + +n, true); return m[2] ? `${at(m[1])} to ${at(m[2])}` : at(m[1]);
}
/* Home: your season meters, with who is right ahead and right behind. It goes away with the league */
function drawHomeLeague() {
  const g = leagueOn() ? T.data.league : null, box = $("hmeters"); box.hidden = !g; if (!g) return;
  /* numbers kept from before the backend sent these two: the top three can fill in */
  const i = g.byMeters.findIndex((x) => x.me), near = (x, n) => (x === undefined || (x && x.value == null) ? (i >= 0 && Math.abs((g.byMeters[i + n]?.place ?? -9) - g.me.metersPlace) <= 1 ? g.byMeters[i + n] : x) : x);
  const next = (x, word) => { if (!x) return ""; const gap = Math.abs(Math.round(x.value) - Math.round(g.me.meters)); return `<div><span>${word === "ahead" ? "Ahead of you" : "Behind you"}</span><b class="ell">${esc(x.name)}</b><span>${x.value == null ? "" : gap ? `${meters(gap)} m ${word}` : "Tied with you"}</span></div>`; };
  box.innerHTML = `<div class="mine"><span>${g.over ? "Winter season, final" : "Winter season"}</span><b>${meters(g.me.meters)} m</b><span>${nth(g.me.metersPlace)} place</span></div>${next(near(g.ahead, -1), "ahead")}${next(near(g.behind, 1), "behind")}`;
}
function drawTraining() {
  safe(drawHomeLeague);
  const x = T.data; if (!x) { $("training").innerHTML = `<div class="empty">Loading training from Threshold</div>`; return; }
  if (trainView() === "league") { drawLeague(); return; }
  const tod = today(), best = x.best || [], day = x.days.find((y) => y.d === tod), next = x.days.filter((y) => y.d > tod).slice(0, 5);
  const card = (i) => {
    const pace = paceOf(i.text + " " + (i.more || ""), best), p = i.own ? null : day.practice;
    return `<div class="tcard${i.done ? " done" : ""}"><div class="tslot"><b>${i.slot}</b><span>${i.done ? "Done" : i.own ? "On your own" : "Practice"}</span></div><div><div class="ttext">${esc(i.text)}</div>${i.more ? `<div class="tmore">${esc(i.more)}</div>` : ""}<div class="tfoot">${p ? `<span>${clock(p.s, false)} to ${clock(p.e)}${p.where ? `, ${esc(p.where)}` : ""}</span>` : ""}${pace ? `<span class="ice">Your split: ${pace}</span>` : ""}</div></div></div>`;
  };
  const cards = day && !day.off && day.items.length ? day.items.map(card).join("") : `<div class="tcard rest"><div><div class="ttext">${esc(day?.off || "Nothing planned today")}</div></div></div>`;
  const seven = [...Array(7)].map((_, i) => { const d = addDays(tod, i - 6); return { d, m: x.meters[d] || 0 }; }), max = Math.max(1, ...seven.map((y) => y.m)), sum = seven.reduce((a, y) => a + y.m, 0);
  const bars = seven.map((y) => `<div><b>${y.m ? (y.m / 1000).toFixed(1) : ""}</b><i style="height:${y.m ? Math.max(6, Math.round(y.m / max * 96)) : 3}px;${y.m ? "" : "background:var(--line)"}"></i>${y.d === tod ? "Today" : dfmt(y.d, { weekday: "short" })}</div>`).join("");
  const name = (m) => (m === 2000 ? "2k" : m === 5000 ? "5k" : m === 6000 ? "6k" : m + "m");
  const short = (y) => (y.off ? `<p class="mut">${esc(y.off)}</p>` : y.items.length ? y.items.map((i) => `<p><em>${i.slot}</em> ${esc(i.text)}</p>`).join("") : `<p class="mut">Nothing planned</p>`);
  $("training").innerHTML = `<div class="row"><h1 class="title">${dfmt(tod, { weekday: "long", month: "long", day: "numeric" })}</h1>${trainSeg()}</div>
<div class="tgrid"><section class="tcards">${cards}</section>
<section><h2 class="sh" style="margin-top:0">Last 7 days</h2><div class="tsum">${(sum / 1000).toFixed(1)}<span>km</span></div><div class="bars tbars">${bars}</div>
<div class="tbest">${best.map((b) => `<div>Best ${name(b.distance)}<b>${race(b.seconds, true)}</b></div>`).join("")}</div></section></div>
<div class="tnext">${next.map((y) => `<div><h2>${dfmt(y.d, { weekday: "short" })}${y.practice && !y.off ? `<span>${clock(y.practice.s)}</span>` : ""}</h2>${short(y)}</div>`).join("")}</div>`;
}
/* new numbers from the voice backend, every few minutes. Kept, so the page is there after a restart */
function takeTraining(x) { if (!Array.isArray(x?.days)) return; T.data = x; store.set("training", x); drawTraining(); }
if (DEMO) {
  const t = today(), at = (n) => addDays(t, n), team = (name, color, place, points, pointsEarn, m, metersEarn, me) => ({ place, name, color, points, meters: m, pointsPlace: 11 - pointsEarn, metersPlace: 11 - metersEarn, pointsEarn, metersEarn, earns: pointsEarn + metersEarn, me });
  const who = (place, name, value, me) => ({ place, name, team: ["Red Oars", "Blue Oars", "Green Oars"][place - 1], value, me });
  T.data = {
    days: [0, 1, 2, 3, 4, 5].map((n) => ({ d: at(n), items: [{ slot: "AM", text: "8k easy", more: "", own: true, done: !n }, { slot: "PM", text: "4x10'/2' rest", more: "2k+15", own: false }], practice: { s: at(n) + "T17:00", e: at(n) + "T18:30", where: "Boathouse" } })),
    meters: { [at(-1)]: 12000, [at(-2)]: 8000, [at(-4)]: 15000 }, best: [{ distance: 2000, seconds: 480 }],
    league: { name: "Demo League", week: 2, weeks: 6, weekEnds: at(2), ends: at(30), me: { weekMeters: 35000, meters: 90000, metersPlace: 2, points: 120.5 }, ahead: { name: "Alex M.", value: 95000 }, behind: { name: "Casey L.", value: 70000 },
      overall: [team("Red Oars", "#e05a4e", 1), team("Blue Oars", "#5a9be0", 2), team("Green Oars", "#5fbf7a", 3)].map((x, i) => ({ ...x, score: 40 - i * 6, me: !i })),
      weekTeams: [team("Red Oars", "#e05a4e", 1, 90, 10, 80000, 10, true), team("Blue Oars", "#5a9be0", 2, 70, 9, 60000, 9), team("Green Oars", "#5fbf7a", 3, 50, 8, 40000, 8)],
      byPoints: [who(1, "You", 120.5, true), who(2, "Alex M.", 100), who(3, "Casey L.", 80)], byMeters: [who(1, "Alex M.", 95000), who(2, "You", 90000, true), who(3, "Casey L.", 70000)] }
  };
}
safe(drawTraining);
