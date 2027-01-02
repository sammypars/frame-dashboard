/* The real backend with stand-ins for Claude, Google, Cloudflare's speech models and the weather. */
import main, { Room as Real } from "../src/index.js";

const PHONE = "a".repeat(32), FRAME = "f".repeat(64);
const log = [], day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
let mode = "";
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const q = new Request(input, init), u = new URL(q.url), J = (o, status = 200) => Response.json(o, { status });
  if (u.hostname === "script.google.com" && q.method === "POST") { const b = JSON.parse(await q.text()); log.push({ google: b.do }); return J(b.key === PHONE ? { now: 1, msgs: [] } : { error: "Wrong or missing key", locked: true }); }
  if (u.hostname === "script.google.com") { log.push({ calendar: u.search.replace(FRAME, "KEY") }); return J({ events: [{ s: day(1) + "T15:00", e: day(1) + "T16:00", t: "Dentist", c: "Family" }, { s: day(1), e: day(2), t: "Essay draft", c: "Canvas", a: 1, h: 1, k: "English 11" }, { s: day(-2), e: day(-1), t: "Old thing", c: "Family", a: 1 }] }); }
  if (u.hostname === "api.open-meteo.com") {
    const h = Array.from({ length: 168 }, (_, i) => `${day(Math.floor(i / 24))}T${String(i % 24).padStart(2, "0")}:00`), d = Array.from({ length: 7 }, (_, i) => day(i));
    return J(u.searchParams.get("latitude").split(",").map(() => ({ current: { temperature_2m: 31.4, weather_code: 71, wind_speed_10m: 8, wind_gusts_10m: 19 }, hourly: { time: h, temperature_2m: h.map(() => 30), precipitation_probability: h.map(() => 60), weather_code: h.map(() => 71) }, daily: { time: d, weather_code: d.map(() => 71), temperature_2m_max: d.map(() => 34), temperature_2m_min: d.map(() => 21), precipitation_probability_max: d.map(() => 80), snowfall_sum: d.map(() => 4.2), sunrise: d.map((x) => x + "T07:38"), sunset: d.map((x) => x + "T16:33") } })));
  }
  if (u.hostname === "threshold.example") {
    log.push({ training: { at: q.headers.get("x-at"), sig: q.headers.get("x-sig") } }); if (mode === "nofeed") return J({ error: "Not allowed" }, 401);
    const me = { place: 1, name: "Pat Q.", team: "Red Oars", me: true };
    return J({ at: Date.now(), bests: [{ distance: 2000, seconds: 480, set_at: "2026-12-01" }],
      page: { days: [{ d: day(0), items: [{ slot: "PM", text: "2x20'", more: "2k+18", own: false, done: false }], practice: { s: day(0) + "T17:30", e: day(0) + "T19:00", where: "Boathouse" } }], meters: { [day(-1)]: 12000 }, best: [{ distance: 2000, seconds: 480 }],
        league: { name: "Test League", week: 2, weeks: 6, weekStarts: day(-3), weekEnds: day(3), ends: day(20), me: { team: "Red Oars", weekMeters: 12000, weekPoints: 20.5, meters: 50000, points: 90.5, metersPlace: 1, pointsPlace: 1 }, overall: [], byPoints: [], byMeters: [], weekTeams: [{ name: "Red Oars", points: 20.5, pointsPlace: 1, meters: 12000, metersPlace: 2, earns: 18 }] } },
      standings: { overall: [{ place: 1, name: "Red Oars", score: 40, me: true }], byPoints: [{ ...me, value: 90.5 }], byMeters: [{ place: 1, name: "Ana B.", team: "Blue Oars", value: 52000 }, { ...me, place: 2, value: 50000 }], weekPoints: [{ ...me, value: 20.5 }], weekMeters: [{ ...me, value: 12000 }] },
      history: [{ d: day(-1), m: 12000, p: 20.5, did: ["erg, 12,000 m, split 2:10"] }, { d: day(-40), m: 8000, did: ["on the water, 8,000 m"] }], bonusDays: { [day(-2)]: 1 } });
  }
  if (u.hostname === "api.mtbachelor.com") { log.push({ bachelor: u.pathname }); return u.pathname.endsWith("/lifts") ? J([{ name: "Summit", status: "closed", type: "quad", season: "winter", hours: "x" }])
    : J({ northwest: [{ timestamp: "2026-12-28T07:00:00.000Z", temperature: "NAN", windSpeedAvg: 16, windDirAvg: 160, windSpeedMax: 40 }, { timestamp: "2026-12-28T06:00:00.000Z", temperature: "20" }] }); }
  if (u.hostname === "sammypars.github.io") return J({ snow_report: { date: "2026-12-27 07:30:00", base_depth: 41, computed: { "24_hour": 6, "48_hour": 9, "7_day": 31 } }, lifts: [{ name: "Little Pine", status: "open", season: "winter" }, { name: "Summit", status: "closed", season: "winter" }] });
  if (u.hostname === "api.anthropic.com") {
    const b = await q.json(); log.push({ claude: b, beta: q.headers.get("anthropic-beta") });
    if (mode === "badkey") return J({ type: "error", error: { type: "authentication_error", message: "no" } }, 401);
    if (b.max_tokens === 0) return J({ id: "msg_0", type: "message", role: "assistant", model: b.model, content: [], stop_reason: "max_tokens", usage: { input_tokens: 9, output_tokens: 0 } });
    const M = (content, stop_reason = "end_turn") => sse({ id: "msg_1", type: "message", role: "assistant", model: b.model, content, stop_reason, usage: { input_tokens: 1, output_tokens: 1 } });
    if (mode === "refusal") return M([], "refusal");
    if (mode === "scene") return M([{ type: "text", text: "Snowing, obviously. I had a hand in it.\n[scene: weather bend]" }]);
    if (mode === "peak") return M([{ type: "text", text: "Cold up there.\n[scene: weather bachelor]" }]);
    if (mode === "sleep") return M([{ type: "text", text: "Goodnight, then.\n[screen: off]" }]);
    if (mode === "break") return M([{ type: "text", text: "Finally, someone asked.\n[do: clean]" }]);
    if (mode === "timer") return M([{ type: "text", text: "Ten minutes, starting now.\n[timer: 600 Pasta]" }]);
    if (mode === "odd") return M([{ type: "text", text: "Hello there.\n[scene: <img src=x>]\n[timer: 99999999 x]" }]);
    if (mode === "slow") await new Promise((r) => setTimeout(r, 1500));
    if (mode === "search") { if (b.messages.at(-1).role === "user") return M([{ type: "server_tool_use", id: "s1", name: "web_search", input: { query: "x" } }], "pause_turn"); return M([{ type: "text", text: "Let me look." }, { type: "web_search_tool_result", tool_use_id: "s1", content: [] }, { type: "text", text: "The game is " }, { type: "text", text: "at **seven** tonight." }]); }
    return M([{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: "Mt. Bachelor picked up six inches of new snow overnight, and it’s 31 degrees and still snowing. The base is 41 inches." }]);
  }
  return real(input, init);
};
/* the answer as Claude sends it: a few letters at a time */
function sse(msg) {
  const out = new TransformStream(), w = out.writable.getWriter(), say = (x) => w.write(new TextEncoder().encode(`event: ${x.type}\ndata: ${JSON.stringify(x)}\n\n`));
  (async () => {
    await say({ type: "message_start", message: { ...msg, content: [], stop_reason: null } });
    for (const [index, b] of msg.content.entries()) {
      await say({ type: "content_block_start", index, content_block: b.type === "text" ? { type: "text", text: "" } : b });
      if (b.type === "text") for (const text of b.text.match(/[\s\S]{1,7}/g)) await say({ type: "content_block_delta", index, delta: { type: "text_delta", text } });
      await say({ type: "content_block_stop", index });
    }
    await say({ type: "message_delta", delta: { stop_reason: msg.stop_reason, stop_sequence: null }, usage: { output_tokens: 1 } }); await say({ type: "message_stop" }); await w.close();
  })();
  return new Response(out.readable, { headers: { "content-type": "text/event-stream" } });
}
const AI = { async run(model, x) {
  log.push({ ai: model, speaker: x.speaker, chars: (x.text || x.audio).length, head: x.audio ? atob(x.audio.slice(0, 8)) : x.text });
  if (model.includes("whisper")) return { text: mode === "quiet" ? " " : " How much snow did Bachelor get? " };
  if (mode === "notwo" && model.includes("aura-2")) return new Response("no", { status: 500 });
  if (mode === "mute") return new Response("used up", { status: 429 });
  return new Response(new Uint8Array(5000).fill(7), { headers: { "content-type": "audio/mpeg" } });
} };
export class Room extends Real {
  constructor(ctx, env) { super(ctx, { ...env, AI }); }
  async fetch(q) {
    const u = new URL(q.url);
    if (u.pathname === "/__log") return Response.json(log.splice(0));
    if (u.pathname === "/__forget") { await this.ctx.storage.delete("ready"); return new Response("ok"); }
    if (u.pathname === "/__ready") { await this.ready(true); return new Response("ok"); }
    if (u.pathname === "/__mode") { mode = u.searchParams.get("m"); return new Response("ok"); }
    if (u.pathname === "/__count") { await this.ctx.storage.put("count", { day: day(0), n: +u.searchParams.get("n") }); return new Response("ok"); }
    return super.fetch(q);
  }
}
export default { fetch: (q, env) => (new URL(q.url).pathname.startsWith("/__") ? env.ROOM.get(env.ROOM.idFromName("home")).fetch(q) : main.fetch(q, env)) };
