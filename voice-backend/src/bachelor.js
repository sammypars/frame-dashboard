/* Mt. Bachelor's weather stations and lifts, for the ski page. The resort's site can't be read from a web page, so the frame asks here.
   Everything in it is public. The resort is asked at most once every 5 minutes. */
const API = "https://api.mtbachelor.com/api/v1/dor/", KEEP = 5 * 60_000;
let last = null, going = null;
const n = (v) => (v == null || v === "" || !Number.isFinite(+v) ? null : +v); /* a broken sensor says "NAN" */

async function json(path) {
  const res = await fetch(API + path, { headers: { "User-Agent": "frame-dashboard", Accept: "application/json" }, cf: { cacheTtl: 300 }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error("HTTP " + res.status); return res.json();
}
async function load() {
  const [st, li] = await Promise.all([json("24-hour-weather"), json("drupal/lifts").catch(() => [])]), stations = {};
  for (const [k, rows] of Object.entries(st || {})) if (Array.isArray(rows)) stations[k] = rows
    .map((s) => ({ t: s.timestamp, temp_f: n(s.temperature), depth: n(s.depth), wind_avg_mph: n(s.windSpeedAvg), wind_dir: n(s.windDirAvg), wind_max_mph: n(s.windSpeedMax) })).sort((a, b) => (a.t < b.t ? -1 : 1));
  if (!Object.values(stations).some((l) => l.length)) throw new Error("no stations");
  return { at: Date.now(), stations, lifts: (Array.isArray(li) ? li : []).map((l) => ({ name: l.name, status: l.status, type: l.type, season: l.season, hours: l.hours })) };
}
/* old readings beat none: each one carries its own time, and the page skips any that are too old */
export async function bachelor() {
  if (last && Date.now() - last.at < KEEP) return last;
  going = going || load().finally(() => { going = null; });
  try { last = await going; } catch (e) { console.error("bachelor", e.message); }
  return last;
}
