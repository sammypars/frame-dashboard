/* What Claude is told along with each question. The places match config.js on the dashboard. */
const ZONE = "America/Los_Angeles";
const PLACES = [["Eugene", 44.0521, -123.0868], ["Newport Beach, California", 33.6189, -117.9289], ["Bend", 44.0582, -121.3153], ["Lowell", 43.9185, -122.7834], ["Mt. Bachelor summit", 43.9792, -121.6886, 9065], ["Mt. Bachelor base", 43.9792, -121.6886, 6300], ["Willamette Pass summit", 43.6090, -122.0170, 6683]];
const SKI = "https://sammypars.github.io/Mt.Bachelor-weather-tracker/data/";
const RESORTS = [["Mt. Bachelor", "mtbachelor.json"], ["Willamette Pass", "willamette.json"]];

const day = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(ms);
const r = (v) => (v == null ? "?" : Math.round(v));
const sky = (c) => (c == null ? "unknown" : c === 0 ? "clear" : c <= 2 ? "partly cloudy" : c === 3 ? "cloudy" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : c <= 67 ? "rain" : c <= 77 ? "snow" : c <= 82 ? "showers" : c <= 86 ? "snow showers" : "thunderstorms");
async function json(url, wait) {
  const res = await fetch(url, { signal: AbortSignal.timeout(wait) });
  if (!res.ok) throw new Error("HTTP " + res.status); return res.json();
}

export async function loadCalendar(url, key) {
  const now = Date.now(), j = await json(`${url}?key=${encodeURIComponent(key)}&from=${day(now)}&to=${day(now + 15 * 864e5)}`, 120_000);
  if (j.error || !Array.isArray(j.events)) throw new Error(j.error || "no events");
  return j.events;
}

export async function loadOutside() {
  const col = (i) => PLACES.map((p) => p[i]).join(","), out = {};
  const wx = `https://api.open-meteo.com/v1/forecast?latitude=${col(1)}&longitude=${col(2)}&elevation=${PLACES.map((p) => (p[3] ? Math.round(p[3] / 3.28084) : "nan")).join(",")}&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=${encodeURIComponent(ZONE)}&forecast_days=7&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,sunrise,sunset`;
  await Promise.allSettled([
    json(wx, 15_000).then((j) => { out.weather = j; }),
    Promise.all(RESORTS.map(([, f]) => json(SKI + f, 15_000).catch(() => null))).then((l) => { out.ski = l.map((x) => x && { snow_report: x.snow_report, lifts: x.lifts }); })
  ]);
  return out;
}

const clock = (ms) => new Date(ms).toLocaleTimeString("en-US", { timeZone: ZONE, timeStyle: "short" });
/* the few words that change all the time, kept apart so that everything else can be read by Claude ahead of a question */
export function nowNote(calendar, training, now = Date.now()) {
  return `Now: ${new Date(now).toLocaleString("en-US", { timeZone: ZONE, dateStyle: "full", timeStyle: "short" })}.${calendar?.at ? ` Calendar checked at ${clock(calendar.at)}.` : ""}${training?.at ? ` Training checked ${new Date(training.at).toLocaleString("en-US", { timeZone: ZONE, dateStyle: "medium", timeStyle: "short" })}.` : ""}`;
}

export function weatherNotes(outside = {}, now = Date.now()) {
  const L = [];
  const hourNow = new Date(now).toLocaleString("sv-SE", { timeZone: ZONE }).slice(0, 13).replace(" ", "T");
  if (Array.isArray(outside.weather)) outside.weather.forEach((w, i) => {
    const c = w.current, d = w.daily, h = w.hourly, at = Math.max(0, h.time.findIndex((t) => t.startsWith(hourNow)));
    L.push("", `Weather in ${PLACES[i][0]}: ${r(c.temperature_2m)}°F, ${sky(c.weather_code)}, wind ${r(c.wind_speed_10m)} mph, gusts ${r(c.wind_gusts_10m)}.`);
    if (i < 4) L.push("Next hours: " + [3, 6, 9, 12, 15, 18].filter((n) => h.time[at + n]).map((n) => `${h.time[at + n].slice(5).replace("T", " ")} ${r(h.temperature_2m[at + n])}°F ${sky(h.weather_code[at + n])} ${r(h.precipitation_probability[at + n])}% precip`).join("; "));
    L.push("Days: " + d.time.map((t, k) => `${t} ${r(d.temperature_2m_max[k])}/${r(d.temperature_2m_min[k])}°F ${sky(d.weather_code[k])} ${r(d.precipitation_probability_max[k])}%${d.snowfall_sum[k] >= .05 ? ` ${d.snowfall_sum[k].toFixed(1)} in snow` : ""}`).join("; "));
    if (!i) L.push(`Sunrise ${d.sunrise[0].slice(11)}, sunset ${d.sunset[0].slice(11)}.`);
  }); else L.push("", "Weather: not available right now.");
  RESORTS.forEach(([name], i) => {
    const s = outside.ski?.[i], c = s?.snow_report?.computed || {}; if (!s) { L.push("", `${name} snow report: not available right now.`); return; }
    const lifts = (s.lifts || []).filter((l) => l.season !== "summer"), open = lifts.filter((l) => /^open/i.test(l.status || ""));
    const inch = (v) => (v == null ? "?" : v + " in");
    L.push("", `${name} snow report${s.snow_report?.date ? " from " + s.snow_report.date : ""}: ${inch(c["24_hour"])} in 24 hours, ${inch(c["48_hour"])} in 48 hours, ${inch(c["7_day"])} in 7 days, base ${inch(s.snow_report?.base_depth)}.`);
    if (lifts.length) L.push(`Lifts open: ${open.length} of ${lifts.length}${open.length ? ` (${open.map((l) => l.name).join(", ")})` : ""}.`);
  });
  return L.join("\n").trim();
}

export function calendarNotes(calendar, now = Date.now()) {
  const L = [];
  if (calendar?.events) {
    const from = day(now), list = calendar.events.filter((e) => (e.a ? e.e > from : e.e.slice(0, 10) >= from)).sort((a, b) => (a.s < b.s ? -1 : 1)).slice(0, 80);
    L.push(`Calendar for the next two weeks. All-day events end the day before their end date.`);
    L.push(...(list.length ? list.map((e) => `- ${e.a ? `${e.s} to ${e.e}, all day` : `${e.s.replace("T", " ")} to ${e.e.slice(0, 10) === e.s.slice(0, 10) ? e.e.slice(11) : e.e.replace("T", " ")}`}: ${String(e.t).slice(0, 120)}${e.h ? ` (homework${e.k ? ", " + e.k : ""})` : ` (${e.c})`}`) : ["Nothing on it."]));
  } else L.push("Calendar: not loaded yet. It can take a couple of minutes after a restart.");
  return L.join("\n");
}
