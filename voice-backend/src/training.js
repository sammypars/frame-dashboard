/* Sammy's training, read from the Threshold rowing app: for the frame's Training page and for questions.
   Threshold only answers requests signed by this backend. The key pair is made here on first use. The private
   half never leaves this backend, and Threshold reads the public half from /threshold-key. */
const KEY = { name: "ECDSA", namedCurve: "P-256" }, SIGN = { name: "ECDSA", hash: "SHA-256" };
const ZONE = "America/Los_Angeles";

let making = null;
const pair = (storage) => (making ||= (async () => {
  let k = await storage.get("signing");
  if (!k) {
    const g = await crypto.subtle.generateKey(KEY, true, ["sign", "verify"]);
    k = { secret: await crypto.subtle.exportKey("jwk", g.privateKey), open: await crypto.subtle.exportKey("jwk", g.publicKey) };
    await storage.put("signing", k);
  }
  return k;
})().catch((e) => { making = null; throw e; }));
export async function publicKey(storage) { const { kty, crv, x, y } = (await pair(storage)).open; return { kty, crv, x, y }; }

export async function loadTraining(url, storage) {
  const key = await crypto.subtle.importKey("jwk", (await pair(storage)).secret, KEY, false, ["sign"]), at = String(Date.now());
  const sig = await crypto.subtle.sign(SIGN, key, new TextEncoder().encode("frame-feed:" + at));
  const res = await fetch(url, { headers: { "x-at": at, "x-sig": btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json(); if (!Array.isArray(j.page?.days) || !Array.isArray(j.history)) throw new Error("no training in the answer");
  /* one list with everyone's points and meters side by side */
  const s = j.standings;
  if (j.page.league && s) {
    const all = s.byPoints.map((x) => { const m = s.byMeters.find((y) => y.name === x.name && y.team === x.team); return { place: x.place, name: x.name, team: x.team, points: x.value, meters: m?.value || 0, metersPlace: m?.place || 0, ...(x.me ? { me: true } : {}) }; });
    const top = all.slice(0, 6), me = all.find((x) => x.me); if (me && !top.includes(me)) top[5] = me;
    j.page.league.people = top;
  }
  return j;
}

/* ---------- what Claude is told ---------- */
const n0 = (v) => Math.round(v).toLocaleString("en-US"), n2 = (v) => String(Math.round(v * 100) / 100);
const time = (s) => { const t = Math.round(s * 10) / 10, m = Math.floor(t / 60), x = (t - m * 60).toFixed(1).replace(/\.0$/, ""); return `${m}:${+x < 10 ? "0" : ""}${x}`; };
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const named = (d, o = { weekday: "short", month: "short", day: "numeric" }) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...o });
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

export function trainingNotes(t, now = Date.now()) {
  if (!t) return "Training from Threshold: not loaded yet.";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(now), best = t.bests || [], two = best.find((b) => b.distance === 2000), { days, league: g } = t.page;
  const L = [`Sammy's training, from the Threshold rowing app, checked ${new Date(t.at).toLocaleString("en-US", { timeZone: ZONE, dateStyle: "medium", timeStyle: "short" })}. Sammy is the "you" here.`];
  if (best.length) L.push("Best times: " + best.map((b) => `${b.distance % 1000 ? b.distance + " m" : b.distance / 1000 + "k"} ${time(b.seconds)} (${named(b.set_at, { month: "short", day: "numeric", year: "numeric" })})`).join(", ") + "." + (two ? ` "2k+18" in a workout means a 500 m split 18 seconds slower than the 2k split, which is ${time(two.seconds / 4)}, so ${time(two.seconds / 4 + 18)}.` : ""));

  L.push("", "Workouts planned:");
  for (const x of days.filter((y) => y.d >= today)) {
    const list = x.items.map((i) => [i.slot, i.text].filter(Boolean).join(" ") + (i.more ? ` (${i.more.replace(/\n/g, "; ")})` : "") + (i.own ? ", on your own" : "") + (i.done ? ", done" : ""));
    L.push(`- ${named(x.d)}: ${[x.off || list.join(" | ") || "nothing planned", x.cancelled ? "practice is canceled" : "", x.practice ? `practice ${x.practice.s.slice(11)} to ${x.practice.e.slice(11)}${x.practice.where ? " at " + x.practice.where : ""}` : ""].filter(Boolean).join(". ")}`);
  }

  if (g && t.standings) {
    const s = t.standings, list = (l, f) => l.map((x) => `${x.place}. ${x.name}${x.me ? " (you)" : ""} ${f(x.value)}`).join(", ");
    L.push("", `${g.name}, ${g.over ? `finished ${g.ends}` : `week ${g.week} of ${g.weeks} (${named(g.weekStarts)} to ${named(g.weekEnds)}), season ends ${named(g.ends)}`}. Your team is ${g.me.team}. Points come from what each person logs. Each week teams earn standings points for their place in points and in meters${g.over ? "" : ", added when the week ends"}.`);
    L.push(`You this week: ${n0(g.me.weekMeters)} m and ${g.me.weekPoints} points. You this season: ${n0(g.me.meters)} m (${nth(g.me.metersPlace)}) and ${g.me.points} points (${nth(g.me.pointsPlace)}).`);
    L.push("Teams overall, standings points: " + s.overall.map((x) => `${x.place}. ${x.name} ${x.score}`).join(", "));
    L.push("Teams this week: " + g.weekTeams.map((x) => `${x.name} ${x.points} points (${x.pointsPlace ? nth(x.pointsPlace) : "none"}) and ${n0(x.meters)} m (${x.metersPlace ? nth(x.metersPlace) : "none"}), ${g.over ? "earned" : "would earn"} ${x.earns}`).join("; "));
    L.push("Individual points, season: " + list(s.byPoints, String), "Individual meters, season: " + list(s.byMeters, n0), "Individual points, this week: " + list(s.weekPoints, String), "Individual meters, this week: " + list(s.weekMeters, n0));
  }

  /* totals are added up here, so nobody has to do sums in their head */
  const all = [...t.history, ...Object.entries(t.bonusDays || {}).map(([d, p]) => ({ d, m: 0, p, did: ["league bonus only"] }))].sort((a, b) => (a.d < b.d ? 1 : -1));
  const sum = (from, to) => { const l = all.filter((x) => x.d >= from && x.d <= to), p = l.reduce((a, x) => a + (x.p || 0), 0); return `${n0(l.reduce((a, x) => a + x.m, 0))} m${p ? `, ${n2(p)} points` : ""}`; };
  const monday = addDays(today, -((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7)), first = all.at(-1)?.d || today, months = [...new Set(all.map((x) => x.d.slice(0, 7)))];
  L.push("", "Your totals. Meters are rowing only, erg and water. Points are Winter League points:");
  L.push(`This week so far: ${sum(monday, today)}. Last week: ${sum(addDays(monday, -7), addDays(monday, -1))}. Week before: ${sum(addDays(monday, -14), addDays(monday, -8))}. Last 7 days: ${sum(addDays(today, -6), today)}. Last 30 days: ${sum(addDays(today, -29), today)}.`);
  L.push(months.map((m) => `${named(m + "-01", { month: "long", year: "numeric" })}: ${sum(m + "-01", m + "-31")}`).join(". ") + `. Everything since ${first}: ${sum(first, today)}.`);
  L.push("", "Your days, newest first. A day that isn't listed had nothing logged:");
  L.push(...all.map((x) => `${x.d} ${named(x.d, { weekday: "short" })}: ${x.m ? n0(x.m) + " m" : "no rowing"}${x.p ? `, ${n2(x.p)} points` : ""} | ${x.did.join(" | ")}`));
  return L.join("\n");
}
