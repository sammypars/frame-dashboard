/* The private part of the voice assistant. The phone sends a recording here, and the frame gets the answer.
   Setup steps are in README.md. */
import { DurableObject } from "cloudflare:workers";
import { answer, start, warm } from "./claude.js";
import { add, cost } from "./spend.js";
import { moodOf } from "./mood.js";
import { bachelor } from "./bachelor.js";
import { VOICES, known } from "./voices.js";
import { calendarNotes, loadCalendar, loadOutside, nowNote, weatherNotes } from "./facts.js";
import { loadTraining, publicKey, trainingNotes } from "./training.js";

const MAX_AUDIO = 1_500_000;          // about 45 seconds of 16 kHz sound
const KNOWN_FOR = 10 * 60_000;        // how long a phone's key is trusted before asking Google again
const QUICK_FOR = 24 * 60 * 60_000;   // the same for the remote, which checks again in the background
const CHAT_FOR = 10 * 60_000;         // follow-up questions work for this long
const OUTSIDE_FOR = 10 * 60_000, CALENDAR_FOR = 15 * 60_000, TRAINING_FOR = 5 * 60_000;
const READY_FOR = 45 * 60_000;         // Claude remembers the notes it has read for an hour
const OUTSIDE_OK = 2 * 60 * 60_000;    // weather this old still answers a question, while newer weather loads for the next one

/* an error whose words are fine to show on a screen */
class Oops extends Error { constructor(status, text) { super(text); this.status = status; } }

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    /* Threshold reads this to check that a request for Sammy's training really comes from here. It is meant to be public. */
    if (path === "/threshold-key" && request.method === "GET") return env.ROOM.get(env.ROOM.idFromName("home")).fetch(request);
    if (request.headers.get("Origin") !== env.SITE) return new Response("Not found", { status: 404 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
    if (path === "/bachelor" && request.method === "GET") { const b = await bachelor(); return Response.json(b || { error: "Couldn’t reach Mt. Bachelor." }, { status: b ? 200 : 502, headers: cors(env) }); }
    const ok = (path === "/speed" && request.method === "GET") || (path === "/frame" && request.headers.get("Upgrade") === "websocket") || ((path === "/ask" || path === "/live") && request.method === "POST");
    if (!ok) return new Response("Not found", { status: 404, headers: cors(env) });
    return env.ROOM.get(env.ROOM.idFromName("home")).fetch(request);
  }
};

const cors = (env) => ({
  "Access-Control-Allow-Origin": env.SITE, "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST", "Access-Control-Max-Age": "86400", "Vary": "Origin"
});

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format();
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.busy = false; this.wrong = []; this.loading = null;
    this.now = ""; this.talking = false; this.took = null; /* the latest question, whether it is being read aloud, and how long it took */
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/frame") return this.connect(request);
    if (path === "/speed") return Response.json({ ready: (await this.ctx.storage.get("readied")) || null, answers: (await this.ctx.storage.get("speeds")) || [] }, { headers: cors(this.env) });
    if (path === "/threshold-key") return Response.json(await publicKey(this.ctx.storage));
    let status = 200, body;
    try { body = await (path === "/live" ? this.live(request) : this.ask(request)); }
    catch (e) {
      status = e instanceof Oops ? e.status : 500;
      body = { error: e instanceof Oops ? e.message : "Something went wrong. Try again." };
      if (!(e instanceof Oops)) console.error(e);
    }
    if (body instanceof ArrayBuffer) return new Response(body, { headers: { ...cors(this.env), "Content-Type": "audio/mpeg" } });
    return Response.json(body, { status, headers: cors(this.env) });
  }

  /* ---------- who is asking ---------- */
  link() {
    const m = (this.env.CALENDAR_LINK || "").trim().match(/^(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)\?(?:.*&)?key=([\w-]+)/);
    if (!m) throw new Oops(503, "The voice assistant isn’t set up yet: its calendar link is missing.");
    return { url: m[1], key: m[2] };
  }

  async checkFrame(key) { return !!key && (await hash(key)) === (await hash(this.link().key)); }

  /* The Google script already knows which phones are connected, so ask it */
  async checkPhone(key, quick) {
    if (!/^[\w-]{16,100}$/.test(key || "")) throw new Oops(401, "Connect this phone to the frame first.");
    const id = await hash(key), known = await this.ctx.storage.get("phone"), now = Date.now();
    if (known?.id === id && now - known.at < KNOWN_FOR) return;
    /* nobody should wait for Google, so a phone seen in the last day goes ahead while it is checked again */
    if (quick && known?.id === id && now - known.at < QUICK_FOR) {
      this.ctx.waitUntil(this.checkPhone(key).catch(async (e) => { if (e.status === 401) await this.ctx.storage.delete("phone"); })); return;
    }
    this.wrong = this.wrong.filter((t) => now - t < KNOWN_FOR);
    if (this.wrong.length >= 20) throw new Oops(429, "Too many tries. Wait 10 minutes.");
    let j;
    try {
      const res = await fetch(this.link().url, { method: "POST", body: JSON.stringify({ key, do: "get" }), signal: AbortSignal.timeout(20_000) });
      j = await res.json();
    } catch (e) { if (e instanceof Oops) throw e; throw new Oops(502, "Couldn’t check this phone with Google. Try again."); }
    /* a real answer always lists the messages, so anything else is not a yes */
    if (j.locked || !Array.isArray(j.msgs)) { this.wrong.push(now); throw new Oops(401, "This phone was disconnected. Scan the code on the frame again."); }
    await this.ctx.storage.put("phone", { id, at: now });
  }

  /* ---------- the frame ---------- */
  async connect(request) {
    const said = (request.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((x) => x.trim());
    let ok = false; try { ok = await this.checkFrame((said.find((x) => x.startsWith("key.")) || "").slice(4)); } catch (e) { console.error(e.message); }
    if (!ok) return new Response("Wrong key", { status: 401 });
    const [mine, theirs] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(theirs);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 1000);
    return new Response(null, { status: 101, webSocket: mine, headers: { "Sec-WebSocket-Protocol": "frame" } });
  }
  /* how long each step of an answer took, in milliseconds. No words and no dates, so anyone may read it */
  speed(t) { const out = { voice: t.reader, model: this.env.MODEL, letters: t.letters }; for (const k of ["checked", "heard", "sentence", "answered", "made", "first", "fresh", "known", "wrote", "searches"]) out[k] = t[k]; return { ...out, playing: t.voice, buffer: t.wait, gaps: t.gaps }; }
  /* "Disconnect all phones" on the frame: stop trusting the phone we remember */
  async webSocketMessage(ws, m) {
    if (m === "forget") await this.ctx.storage.delete("phone");
    else if (m === "training") {
      ws.serializeAttachment({ ...ws.deserializeAttachment(), training: true });
      const t = await this.ctx.storage.get("training"); if (t) this.tell({ type: "training", data: t.page }, [ws]);
      await this.refreshTraining();
    }
    else if (m === "usage") { ws.serializeAttachment({ ...ws.deserializeAttachment(), usage: true }); await this.tellSpent([ws]); }
    else if (m === "remote" || m === "mogul" || m === "parts" || m === "stream") ws.serializeAttachment({ ...ws.deserializeAttachment(), [m]: true }); /* what this frame is new enough for */
    else if (typeof m === "string" && m.startsWith("playing " + this.now) && this.took && !this.took.voice) { this.took.voice = Date.now() - this.took.began; this.took.wait = parseInt(m.split(" ")[2]) || 0; }
    else if (typeof m === "string" && this.took && m.startsWith("gaps " + this.now + " ")) { this.took.gaps = Math.min(99, parseInt(m.split(" ")[2]) || 0); await this.ctx.storage.put("speeds", [...((await this.ctx.storage.get("speeds")) || []), this.speed(this.took)].slice(-40)); }
  }
  webSocketClose(ws) { try { ws.close(); } catch (e) {} }
  webSocketError() {}
  frames() { return this.ctx.getWebSockets().filter((w) => w.readyState === 1); }
  remotes() { return this.frames().filter((w) => w.deserializeAttachment()?.remote); }
  tell(x, to = this.frames()) { for (const w of to) try { w.send(x instanceof ArrayBuffer ? x : JSON.stringify(x)); } catch (e) {} }

  /* ---------- what Claude costs ---------- */
  async spent(model, usage) {
    try { await this.ctx.storage.put("spend", add(await this.ctx.storage.get("spend"), today(), cost(model, usage))); await this.tellSpent(); }
    catch (e) { console.error("spend: " + e.message); } /* never in the way of an answer */
  }
  async tellSpent(to = this.frames().filter((w) => w.deserializeAttachment()?.usage)) { if (to.length) this.tell({ type: "usage", ...add(await this.ctx.storage.get("spend"), today()) }, to); }

  /* ---------- the phone remote ---------- */
  /* Passes a change straight to the frame. Nothing is kept here: the phone also saves it in the Google
     script, which the frame still checks, so a change that misses this way shows up a little later. */
  async live(request) {
    await this.checkPhone((request.headers.get("Authorization") || "").replace(/^Bearer /, ""), true);
    const raw = await request.text(); if (raw.length > 4000) throw new Oops(413, "That was too long.");
    let q; try { q = JSON.parse(raw); } catch (e) {}
    const now = Date.now(), id = typeof q?.id === "string" && /^[a-z0-9]{8,20}$/.test(q.id) ? q.id : ""; let out = null;
    if (q?.do === "save" && q.settings && typeof q.settings === "object") out = { settings: q.settings };
    else if (q?.do === "show") out = { page: String(q.page || "").slice(0, 20) };
    else if (q?.do === "send" && id && String(q.text || "").trim()) {
      const min = Math.max(0, Math.min(1440, Number(q.minutes) || 0));
      out = { msg: { id, text: String(q.text).trim().slice(0, 280), at: now, until: min ? now + min * 60_000 : 0 } };
    } else if (q?.do === "remove" && id) out = { id };
    else if (q?.do === "sample" && known(q.voice)) {
      if (q.here) return this.sample(q.voice); /* to listen on the phone */
      if (this.remotes().length) { const sound = await this.sample(q.voice); if (this.talking) throw new Oops(409, "Mogul is talking. Try again in a moment."); this.tell({ type: "sample", fx: VOICES[q.voice].fx }, this.remotes()); this.tell(sound, this.remotes()); }
    } else if (q?.do === "voices") return { favorites: (await this.ctx.storage.get("favorites")) || [], cuss: await this.cuss() };
    else if (q?.do === "cuss" && typeof q.on === "boolean") {
      await this.ctx.storage.put("cuss", q.on); this.ctx.waitUntil(this.ready().catch((e) => console.error("ready: " + e.message)));
      return { cuss: q.on };
    }
    else if (q?.do === "favorite" && known(q.voice)) {
      const list = ((await this.ctx.storage.get("favorites")) || []).filter((v) => v !== q.voice && known(v)); if (q.on === true) list.push(q.voice);
      await this.ctx.storage.put("favorites", list); return { favorites: list };
    }
    else if (q?.do !== "hello") throw new Oops(400, "Unknown request");
    if (out) this.tell({ type: "remote", do: q.do, ...out }, this.remotes());
    return { onFrame: this.remotes().length > 0, ...(q.do === "hello" && this.took ? { took: { id: this.took.id, heard: this.took.heard, words: this.took.answered, made: this.took.made, voice: this.took.voice, gaps: this.took.gaps } } : {}) };
  }

  /* A few words to hear a voice by. Each one is made once and kept, so listening again uses nothing up. */
  async sample(voice) {
    let sound = await this.ctx.storage.get("hear." + voice);
    if (!sound) {
      try { sound = await this.say(`Hi, I’m ${voice[0].toUpperCase() + voice.slice(1)}. It’s snowing up at Bachelor.`, voice); }
      catch (e) { console.error(e); throw new Oops(502, "Couldn’t make that voice. The free daily allowance may be used up. It starts over at 4 or 5 in the afternoon."); }
      await this.ctx.storage.put("hear." + voice, sound);
    }
    return sound;
  }

  /* Google can take minutes to answer, so the calendar and the weather are fetched ahead of time while a frame is connected */
  async alarm() {
    if (!this.frames().length) return;
    /* set first, so a problem below can't stop the next one */
    await this.ctx.storage.setAlarm(Date.now() + TRAINING_FOR);
    await this.tellSpent().catch((e) => console.error("spend: " + e.message)); /* so it starts over on a new day */
    const old = await this.ctx.storage.get("calendar"), tried = (await this.ctx.storage.get("calendarTried")) || 0;
    const late = Date.now() - Math.max(old?.at || 0, tried) > CALENDAR_FOR - 60_000; if (late) await this.ctx.storage.put("calendarTried", Date.now());
    await Promise.all([late && this.refreshCalendar(), this.refreshOutside().catch((e) => console.error("outside: " + e.message)), this.refreshTraining()]);
    await this.ready().catch(async (e) => { console.error("ready: " + e.message); await this.ctx.storage.put("readied", { failed: e.status || "no answer" }); });
  }
  /* everything Claude is told apart from the time, with what changes least first */
  facts(training, calendar, outside) { return [trainingNotes(training), calendarNotes(calendar), weatherNotes(outside)]; }
  async cuss() { return (await this.ctx.storage.get("cuss")) !== false; }
  able() { return this.frames().some((w) => w.deserializeAttachment()?.mogul); }
  /* Has Claude read all of that before anyone asks. Only when something changed, or it is about to be forgotten, and not at night */
  async ready(always) {
    const hour = +new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" });
    if (!this.env.ANTHROPIC_API_KEY || (!always && (hour < 6 || hour >= 22))) return;
    const [t, c, o] = await Promise.all(["training", "calendar", "outside"].map((k) => this.ctx.storage.get(k))), facts = this.facts(t, c, o), able = this.able(), cuss = await this.cuss();
    const id = await hash(JSON.stringify([start(this.env, able, cuss), facts])), last = await this.ctx.storage.get("ready");
    if (last?.id === id && Date.now() - last.at < READY_FOR) return;
    const began = Date.now(), u = await warm(this.env, facts, able, cuss); await this.ctx.storage.put("ready", { id, at: Date.now() }); await this.spent(this.env.MODEL, u);
    await this.ctx.storage.put("readied", { took: Date.now() - began, fresh: (u?.input_tokens || 0) + (u?.cache_creation_input_tokens || 0), known: u?.cache_read_input_tokens || 0 });
  }
  /* the workouts, meters and league standings, kept fresh for questions and sent to frames that have the page */
  refreshTraining() {
    return (this.training ||= (async () => {
      try {
        const old = await this.ctx.storage.get("training"); if (!this.env.TRAINING || Date.now() - (old?.at || 0) < 60_000) return;
        const t = await loadTraining(this.env.TRAINING, this.ctx.storage); await this.ctx.storage.put("training", { ...t, at: Date.now() });
        this.tell({ type: "training", data: t.page }, this.frames().filter((w) => w.deserializeAttachment()?.training));
      } catch (e) { console.error("training: " + e.message); }
      finally { this.training = null; }
    })());
  }
  async refreshCalendar() {
    try { const { url, key } = this.link(); await this.ctx.storage.put("calendar", { at: Date.now(), events: await loadCalendar(url, key) }); }
    catch (e) { console.error("calendar: " + e.message); }
  }
  async refreshOutside() {
    const old = (await this.ctx.storage.get("outside")) || {};
    if (Date.now() - (old.at || 0) < OUTSIDE_FOR) return old;
    const next = { ...old, ...(await loadOutside()), at: Date.now() };
    await this.ctx.storage.put("outside", next); return next;
  }

  /* waits for the weather only when there is none, or it is too old to use */
  async outside() {
    const old = await this.ctx.storage.get("outside"), next = this.refreshOutside().catch((e) => { console.error("outside: " + e.message); return old || {}; });
    this.ctx.waitUntil(next);
    if (old && Date.now() - old.at < OUTSIDE_OK) return old;
    return Promise.race([next, new Promise((r) => setTimeout(() => r(old || {}), 4000))]);
  }

  /* ---------- a question ---------- */
  async count() {
    const day = today(), c = (await this.ctx.storage.get("count")) || {};
    const n = c.day === day ? c.n : 0;
    if (n >= (Number(this.env.MAX_QUESTIONS) || 60)) throw new Oops(429, "That’s the limit for today. It starts over at midnight.");
    await this.ctx.storage.put("count", { day, n: n + 1 });
  }

  async ask(request) {
    const began = Date.now(), took = { began }, lap = (what) => { took[what] = Date.now() - began; };
    await this.checkPhone((request.headers.get("Authorization") || "").replace(/^Bearer /, ""), true); lap("checked");
    if (!this.env.ANTHROPIC_API_KEY) throw new Oops(503, "The voice assistant isn’t set up yet: its Claude key is missing.");
    if (this.busy) throw new Oops(409, "Still working on the last question.");
    this.busy = true;
    const id = this.now = took.id = crypto.randomUUID(); this.took = took;
    let shown = false;
    try {
      const typed = (request.headers.get("Content-Type") || "").startsWith("application/json");
      if (Number(request.headers.get("Content-Length")) > MAX_AUDIO) throw new Oops(413, "That was too long. Keep it under 30 seconds.");
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_AUDIO) throw new Oops(413, "That was too long. Keep it under 30 seconds.");
      await this.count();
      const weather = this.outside();
      let question;
      if (typed) { try { question = String(JSON.parse(new TextDecoder().decode(body)).text || ""); } catch (e) { throw new Oops(400, "Couldn’t read that question."); } }
      else { this.tell({ type: "thinking", id, question: "" }); shown = true; question = await this.hear(body); }
      question = question.trim().slice(0, 1000);
      if (!question) throw new Oops(422, "I didn’t catch that. Try again a little closer.");
      const asks = (await this.ctx.storage.get("asks")) || [], mood = moodOf(asks);
      await this.ctx.storage.put("asks", [...asks, Date.now()].slice(-20));
      this.tell({ type: "thinking", id, question, mood }); shown = true; lap("heard");

      const now = Date.now();
      const outside = await weather, calendar = await this.ctx.storage.get("calendar"), training = await this.ctx.storage.get("training");
      if (now - (calendar?.at || 0) > CALENDAR_FOR) this.ctx.waitUntil(this.refreshCalendar());
      if (now - (training?.at || 0) > TRAINING_FOR) this.ctx.waitUntil(this.refreshTraining());
      const turns = ((await this.ctx.storage.get("turns")) || []).filter((t) => now - t.at < CHAT_FOR).slice(-6);

      const able = this.able(), voice = this.voice(new URL(request.url).searchParams.get("voice"));
      /* a frame that can play speech in two parts gets the first sentence while the rest is still being written */
      const split = this.frames().length > 0 && this.frames().every((w) => w.deserializeAttachment()?.parts); let said, start = null;
      /* and one that can play speech while it is still being made gets it bit by bit, unless an effect needs all of it first */
      const flow = split && !VOICES[voice].fx && this.frames().every((w) => w.deserializeAttachment()?.stream);
      const early = split && ((s) => { lap("sentence"); start = { text: s, sound: this.voiced(s, voice, flow) }; start.sound.catch(() => {}); if (flow) talk(); });
      /* he can start on the first sentence before the rest is written */
      let whole, speaking = null; const text$ = new Promise((r) => { whole = r; });
      const talk = () => { speaking ||= this.speak(id, text$, voice, start, flow).then(() => { lap("spoken"); console.log("took " + JSON.stringify(took)); }); this.ctx.waitUntil(speaking); };
      try { said = await answer(this.env, this.facts(training, calendar, outside), nowNote(calendar, training), turns, question, { able, cuss: await this.cuss(), mood, early, took, spent: (model, u) => this.ctx.waitUntil(this.spent(model, u)) }); }
      catch (e) { whole(""); console.error(e); throw new Oops(502, e.plain || "Couldn’t reach Claude. Try again."); }
      const { text } = said;
      await this.ctx.storage.put("turns", [...turns, { q: question, a: text, at: now }]);
      this.tell({ type: "answer", id, question, mood, ...said }); lap("answered");
      const frames = this.frames().length;
      took.reader = voice; took.letters = text.length; whole(text); if (frames) talk();
      return { id, question, answer: text, onFrame: frames > 0 };
    } catch (e) {
      if (shown) this.tell({ type: "error", id, text: e instanceof Oops ? e.message : "Something went wrong. Try again." });
      throw e;
    } finally { this.busy = false; }
  }

  async hear(audio) {
    if (audio.byteLength < 2000) return "";
    let r; const teams = ((await this.ctx.storage.get("training"))?.standings?.overall || []).map((x) => x.name);
    try {
      r = await this.env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: base64(audio), language: "en", vad_filter: true, initial_prompt: "A question about Eugene, Newport Beach, Bend, Lowell, Mt. Bachelor, Willamette Pass, homework, the calendar, or rowing: league standings, points, meters, 2k, split, erg." + (teams.length ? ` The teams are ${teams.join(", ")}.` : "") });
    } catch (e) { console.error(e); throw new Oops(502, "Couldn’t turn that into words. The free daily allowance may be used up."); }
    return r.text || "";
  }

  /* The words are already on the screen, so a problem here only means silence */
  async say(text, voice, flow) {
    const v = VOICES[voice];
    const res = await this.env.AI.run(v.two ? "@cf/deepgram/aura-2-en" : "@cf/deepgram/aura-1", { text, speaker: v.as || voice, encoding: "mp3" }, { returnRawResponse: true });
    if (!res.ok) throw new Error("speech HTTP " + res.status);
    return flow && res.body ? res.body : res.arrayBuffer();
  }
  voice(v) { return known(v) ? v : known(this.env.VOICE) ? this.env.VOICE : "asteria"; }
  /* if one of the newer voices fails, the usual one reads it */
  async voiced(text, v, flow) {
    try { return { v, sound: await this.say(forVoice(text), v, flow) }; }
    catch (e) { if (!VOICES[v].two) throw e; console.error(e); const usual = this.voice(""); return { v: usual, sound: await this.say(forVoice(text), usual, flow) }; }
  }
  /* start = the first sentence, already on its way to being speech. It only counts if the answer still begins with it.
     flow = send the sound as it is made, which can be before the whole answer is known. A newer question stops an older answer. */
  async speak(id, text$, voice, start, flow) {
    const old = () => this.now !== id; let begun = false; this.talking = true;
    const play = async ({ v, sound }, more) => {
      if (old()) return;
      if (!flow) { this.tell({ type: "sound", id, fx: VOICES[v].fx, ...(more ? { more } : {}) }); this.tell(sound); return; }
      if (!begun) { begun = true; this.tell({ type: "sound", id, stream: true }); }
      if (sound instanceof ArrayBuffer) { this.tell(sound); return; }
      /* the frame is slow with many tiny pieces, so gather them into about half a second of speech each */
      const from = sound.getReader(); let bits = [], size = 0, sent = false;
      const send = () => { if (!size) return; const all = new Uint8Array(size); let at = 0; for (const b of bits) { all.set(b, at); at += b.length; } bits = []; size = 0; sent = true; this.tell(all.buffer); };
      for (;;) {
        const { done, value } = await from.read(); if (old()) { await from.cancel(); return; }
        if (done) { send(); return; }
        if (this.took && !this.took.made) this.took.made = Date.now() - this.took.began;
        bits.push(value); size += value.byteLength; if (size >= (sent ? 3000 : 1000)) send();
      }
    };
    try {
      if (flow && start) await play(await start.sound, true);
      const text = await text$; if (!text) return; /* no answer after all, and the frame has been told */
      const rest = start && text.startsWith(start.text) ? text.slice(start.text.length).trim() : null;
      if (rest === null) await play(await this.voiced(text, voice, flow));
      else {
        const next = rest ? this.voiced(rest, voice, flow) : null; if (next) next.catch(() => {});
        if (!flow) await play(await start.sound, !!next); if (next) await play(await next);
      }
    } catch (e) { console.error(e); if (!begun && (await text$) && !old()) this.tell({ type: "silent", id }); } /* after the words */
    finally { if (!old()) { if (begun) this.tell({ type: "soundend", id }); this.talking = false; } }
  }
}

function base64(buf) {
  const a = new Uint8Array(buf); let s = "";
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
  return btoa(s);
}

/* Reads at most a few sentences aloud, ending at the end of one */
function forVoice(t, max = 700) {
  t = t.replace(/\s+/g, " ").trim(); if (t.length <= max) return t;
  const cut = t.slice(0, max), end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > 100 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" "));
}
