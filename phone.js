"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* The private link stays after the # in the address, which browsers never send to a website.
   It is left there so that a Home Screen icon keeps working. */
const link = location.hash.match(/^#([\w-]+)\.([\w-]+)$/);
const PAGES = { home: "Home", weather: "Weather", calendar: "Calendar", ski: "Ski", cams: "Webcams", training: "Training" };
const KEEP = [[0, "Until tapped"], [10, "10 min"], [60, "1 hour"]];
const names = (o) => Object.entries(o).map(([k, x]) => [k, x.name]);
const CHOICES = {
  homeCity: names(CONFIG.cities), homeCam: names(CONFIG.mountains),
  homePanel: [["newport", "Newport Beach"], ["bachelor", "Ski weather"], ["calendar", "Calendar"]],
  voice: [], /* the favorites, filled in by drawVoices */
  camSeconds: [[10, "10 sec"], [20, "20 sec"], [30, "30 sec"], [60, "1 min"]],
  homeAfterMinutes: [[2, "2 min"], [5, "5 min"], [15, "15 min"], [60, "1 hour"]]
};
const KINDS = { women: "Women", men: "Men", others: "Not human" }, VOICES = {};
Object.entries(CONFIG.voices).forEach(([kind, all]) => Object.entries(all).forEach(([k, x]) => { const [about, fx] = [].concat(x); VOICES[k] = { kind, about, fx, name: k[0].toUpperCase() + k.slice(1) }; }));
let st = null, choices = { live: true, hide: [] }, keep = 0, saving = 0, edits = 0, sending = false, draftId = "", lineAt = 0; const there = new Set(); /* messages the frame already has */
Object.keys(CHOICES).forEach((k) => { choices[k] = CONFIG[k]; }); choices.volume = CONFIG.volume; let sliding = false;

async function ask(body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
  try {
    let res; try { res = await fetch(`https://script.google.com/macros/s/${link[1]}/exec`, { method: "POST", body: JSON.stringify({ key: link[2], ...body }), signal: c.signal }); } catch (e) { throw new Error("Couldn’t connect. Check your internet and try again."); }
    const j = await res.json(); if (j.locked) { out("This phone was disconnected. On the frame, hold the clock, tap Connect a phone and scan the code again."); }
    if (j.error) throw new Error(j.error); return j;
  } finally { clearTimeout(t); }
}
/* The fast way: straight to the frame over the voice assistant's open line. True if the frame has it.
   Changes are always saved through ask() too, so if this fails they only take a little longer. */
async function live(body, loud) {
  if (!CONFIG.voiceUrl) return false;
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
  try {
    const res = await fetch(CONFIG.voiceUrl + "/live", { method: "POST", headers: { Authorization: "Bearer " + link[2], "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal });
    const j = await res.json(); if (loud && j.error) throw new Error(j.error); return res.ok && !!j.onFrame;
  } catch (e) { if (loud) throw e; return false; } finally { clearTimeout(t); }
}
/* on opening the page: gets the line ready, and says right away if the frame is on */
async function hello() { if (document.hidden) return; if (await live({ do: "hello" })) { lineAt = Date.now(); online(true, "The frame is on"); } }
function online(on, text) { $("online").className = on ? "on" : ""; $("online").lastElementChild.textContent = text; }
let toastTimer; function toast(t, bad) { $("toast").textContent = t; $("toast").className = bad ? "bad" : ""; $("toast").hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $("toast").hidden = true; }, bad ? 5000 : 2200); }
function out(t) { clearInterval(poll); $("app").hidden = true; $("out").hidden = false; $("outmsg").textContent = t; }

function take(j) { st = j; if (!saving) choices = { ...choices, ...j.settings }; draw(); }
const seg = (el, list, on) => { el.innerHTML = list.map(([v, t, about]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(on)}">${esc(t)}${about ? `<small>${esc(about)}</small>` : ""}</button>`).join(""); };
const time = (ms) => { const d = new Date(ms), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString([], { weekday: "short" }) + " " + t; };
function draw() {
  drawVoices();
  document.querySelectorAll("[data-set]").forEach((el) => seg(el, CHOICES[el.dataset.set], choices[el.dataset.set]));
  if (!sliding) showVolume(choices.volume);
  $("live").checked = choices.live;
  document.querySelectorAll("#hide input").forEach((x) => { x.checked = !choices.hide.includes(x.dataset.p); });
  const off = (p) => choices.hide.includes(p === "cams" ? "ski" : p);
  document.querySelectorAll("#pages button").forEach((b) => { b.hidden = off(b.dataset.p); });
  if (!st) return;
  const gap = st.now - st.frameAt, on = (st.frameAt && gap < 9e4) || Date.now() - lineAt < 3e4;
  online(on, on ? "The frame is on" : st.frameAt ? `The frame was last on at ${time(st.frameAt)}` : "The frame hasn’t checked in lately");
  const say = (m) => (m.seen ? `Tapped at ${time(m.seen)}` : m.until && m.until < st.now ? "Time ran out" : there.has(m.id) || st.frameAt > m.at ? "On the frame" : on ? "Sending" : "Waiting for the frame");
  $("msgs").innerHTML = st.msgs.slice().reverse().map((m) => `<div class="li"><div>${esc(m.text)}<small>${say(m)}</small></div><button type="button" data-rm="${esc(m.id)}" aria-label="Remove message: ${esc(m.text)}">Remove</button></div>`).join("");
}
async function save(part) {
  const old = Object.fromEntries(Object.keys(part).map((k) => [k, choices[k]]));
  choices = { ...choices, ...part }; saving++; draw(); let j;
  const fast = live({ do: "save", settings: part }).then((ok) => { if (ok) toast("Changed on the frame"); return ok; });
  try { j = await ask({ do: "save", settings: part }); if (!(await fast)) toast("Saved"); }
  catch (e) { choices = { ...choices, ...old }; draw(); if (await fast) live({ do: "save", settings: old }); toast(e.message, true); }
  saving--; edits++; if (j) take(j); else refresh();
}
/* volume: the frame follows the finger, and the last spot is saved */
function showVolume(v) { $("volume").value = v; $("volume").style.setProperty("--v", v + "%"); }
let volNext = null, volRun = null;
$("volume").oninput = () => {
  sliding = true; volNext = +$("volume").value; $("volume").style.setProperty("--v", volNext + "%");
  /* one at a time, so an older spot can't arrive last */
  volRun = volRun || (async () => { while (volNext != null) { const volume = volNext; volNext = null; await live({ do: "save", settings: { volume } }); } volRun = null; })();
};
$("volume").onchange = async () => { const volume = +$("volume").value; volNext = null; await volRun; if (volNext != null) return; sliding = false; save({ volume }); };
async function sample(voice) { try { if (!(await live({ do: "sample", voice }, true))) toast("The frame isn’t connected, so you can’t hear it now.", true); } catch (e) { toast(e.name === "AbortError" ? "That took too long. Try again." : e.message, true); } }
/* ---------- Claude's voice: try them on the phone, and keep the ones you like ---------- */
let favorites = [], kind = "women", hearing = "", hearN = 0, triesNow = ""; const ear = new Audio(), clips = {};
function drawVoices() {
  const mine = Object.keys(VOICES).filter((k) => favorites.includes(k) || k === choices.voice); /* the one in use is always there */
  CHOICES.voice = mine.map((k) => [k, VOICES[k].name, VOICES[k].about]);
  $("voicenote").textContent = favorites.length ? "Tap one to use it. It says hello on the frame." : "Find some you like, and they show up here.";
  if ($("try").hidden) return;
  seg($("kinds"), Object.entries(KINDS), kind);
  const rows = Object.entries(VOICES).filter(([, x]) => x.kind === kind).map(([k, x]) => { const on = favorites.includes(k); return `<div class="li"><button type="button" class="hear${hearing === k ? " on" : ""}" data-hear="${k}" aria-label="${hearing === k ? "Stop" : "Play"} ${x.name}, ${esc(x.about)}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="${hearing === k ? "M5 5h10v10H5z" : "M6 3.5v13l11-6.5z"}"/></svg><span>${x.name}<small>${hearing === k && loaded !== k ? "Getting the voice" : esc(x.about)}</small></span></button><button type="button" class="heart" data-fav="${k}" aria-pressed="${on}" aria-label="Keep ${x.name}"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.1-8.5 11.1z"/></svg></button></div>`; }).join("");
  if (rows !== triesNow) $("tries").innerHTML = triesNow = rows; /* redrawing under a finger would lose the tap */
}
/* iPhones only allow sound that a tap starts, and the voice arrives a moment after the tap. A sound mixer that is
   switched on during the tap stays allowed, so the voice plays through that. The plain player is the backup. */
let mixer = null, noMixer = false, playing = null, loaded = "";
const ios = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }; /* playback = also when the iPhone is on silent */
function openMixer() {
  ios("playback"); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  if (!mixer || mixer.state === "closed") mixer = new AC();
  mixer.resume().catch(() => {});
  const b = mixer.createBufferSource(); b.buffer = mixer.createBuffer(1, 1, 22050); b.connect(mixer.destination); b.start();
}
function hush() {
  hearN++; if (playing) { playing.onended = null; try { playing.stop(); } catch (e) {} playing = null; }
  ear.pause(); hearing = ""; loaded = ""; ios("auto"); drawVoices(); /* auto lets Hold to ask use the microphone again */
}
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("took too long")), ms))]);
async function play(clip, n) {
  try {
    if (!mixer || noMixer) throw new Error("no mixer"); /* no waiting here, so the next tap still counts for the plain player */
    const sound = await within(mixer.decodeAudioData(await clip.arrayBuffer()), 5000);
    if (mixer.state !== "running") await within(mixer.resume(), 1500);
    if (n !== hearN) return;
    playing = mixer.createBufferSource(); playing.buffer = sound; playing.connect(mixer.destination); playing.onended = () => { if (n === hearN) hush(); }; playing.start();
  } catch (e) {
    console.warn("voice: " + (e.message || e)); if (n !== hearN) return; noMixer = true;
    if (ear.src.startsWith("blob:")) URL.revokeObjectURL(ear.src); ear.src = URL.createObjectURL(clip); await within(ear.play(), 4000);
  }
}
async function hear(k) {
  if (hearing === k) { hush(); return; }
  hush(); const n = hearN; hearing = k; openMixer(); drawVoices();
  try {
    if (!clips[k]) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); let buf;
      try {
        const res = await fetch(CONFIG.voiceUrl + "/live", { method: "POST", headers: { Authorization: "Bearer " + link[2], "Content-Type": "application/json" }, body: JSON.stringify({ do: "sample", voice: k, here: true }), signal: c.signal });
        if (!res.ok) { const j = await res.json().catch(() => ({})); throw Object.assign(new Error(j.error || "Couldn’t get that voice. Try again."), { plain: true }); }
        buf = await res.arrayBuffer();
      } catch (e) { throw e.plain ? e : Object.assign(new Error("Couldn’t get that voice. Check your internet and try again."), { plain: true }); } finally { clearTimeout(t); }
      clips[k] = await voiceFx(buf, VOICES[k].fx);
    }
    if (n !== hearN) return; loaded = k; drawVoices(); await play(clips[k], n);
  } catch (e) { if (n !== hearN) return; hush(); toast(e.plain ? e.message : `Your phone wouldn’t play that (${e.name === "Error" ? e.message : e.name}). Tap it again.`, true); }
}
ear.onended = () => { if (hearing) hush(); };
/* favorites are kept by the voice backend, so they are the same on every phone */
async function voiceAsk(body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const res = await fetch(CONFIG.voiceUrl + "/live", { method: "POST", headers: { Authorization: "Bearer " + link[2], "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal }), j = await res.json();
    if (!res.ok || j.error) throw new Error(j.error); return j;
  } finally { clearTimeout(t); }
}
let favRun = Promise.resolve(), favWait = 0;
function favorite(k) {
  const on = !favorites.includes(k), flip = (yes) => { favorites = favorites.filter((v) => v !== k); if (yes) favorites.push(k); draw(); };
  flip(on); favWait++; /* one at a time, so quick taps can't undo each other */
  favRun = favRun.then(() => voiceAsk({ do: "favorite", voice: k, on })).then(({ favorites: l }) => { if (favWait === 1) { favorites = l; draw(); } }, () => { flip(!on); toast("Couldn’t save that. Try again.", true); }).then(() => { favWait--; });
}
async function loadFavorites() { if (document.hidden || favWait) return; try { const j = await voiceAsk({ do: "voices" }); if (!favWait) { favorites = j.favorites; $("cuss").checked = j.cuss !== false; $("cuss").disabled = false; draw(); } } catch (e) {} }
/* whether Mogul swears in everyday talk is kept there too */
function setCuss() {
  const on = $("cuss").checked; favWait++;
  favRun = favRun.then(() => voiceAsk({ do: "cuss", on })).then(() => toast(on ? "Mogul cusses in everyday talk" : "Mogul only cusses in roasts"), () => { $("cuss").checked = !on; toast("Couldn’t save that. Try again.", true); }).then(() => { favWait--; });
}

async function refresh() { if (saving || document.hidden) return; const n = edits; try { const j = await ask({ do: "get" }); if (n === edits && !saving) take(j); } catch (e) { if (!st) $("online").lastElementChild.textContent = "Couldn’t connect. Trying again."; } }

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const g = b.closest("[data-set]");
  if (g) { const k = g.dataset.set, v = CHOICES[k].find(([x]) => String(x) === b.dataset.v)[0]; if (v !== choices[k]) save({ [k]: v }); if (k === "voice") sample(v); }
  else if (b.dataset.hear) hear(b.dataset.hear);
  else if (b.dataset.fav) favorite(b.dataset.fav);
  else if (b.closest("#kinds")) { kind = b.dataset.v; hush(); }
  else if (b.id === "find") { const show = $("try").hidden; $("try").hidden = !show; b.setAttribute("aria-expanded", show); b.textContent = show ? "Done" : "Find new voices"; hush(); }
  else if (b.closest("#keep")) { keep = +b.dataset.v; seg($("keep"), KEEP, keep); }
  else if (b.dataset.p) { try { if (await live({ do: "show", page: b.dataset.p })) { toast(`Showing ${PAGES[b.dataset.p]}`); return; } await ask({ do: "show", page: b.dataset.p }); toast(`Showing ${PAGES[b.dataset.p]} in a few seconds`); } catch (err) { toast(err.message, true); } }
  else if (b.dataset.rm) { b.disabled = true; live({ do: "remove", id: b.dataset.rm }); try { const j = await ask({ do: "remove", id: b.dataset.rm }); edits++; take(j); } catch (err) { b.disabled = false; toast(err.message, true); } }
});
const ready = () => { $("go").disabled = sending || !$("text").value.trim(); };
$("text").oninput = () => { draftId = ""; ready(); };
$("send").onsubmit = async (e) => {
  e.preventDefault(); const text = $("text").value.trim(); if (!text || sending) return;
  draftId = draftId || Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, "0")).join("");
  sending = true; ready(); $("go").textContent = "Sending"; $("text").readOnly = true;
  const id = draftId, fast = live({ do: "send", text, minutes: keep, id }).then((ok) => { if (ok) { there.add(id); toast("On the frame"); if (st) draw(); } return ok; });
  try { const j = await ask({ do: "send", text, minutes: keep, id }); draftId = ""; $("text").value = ""; edits++; take(j); if (!(await fast)) toast("Sent"); } catch (err) { toast(err.message, true); }
  sending = false; $("text").readOnly = false; $("go").textContent = "Send to the frame"; ready();
};
let poll;
if (!link) out("To connect this phone, go to the frame, hold the clock, tap Connect a phone and scan the code.");
else {
  $("app").hidden = false; seg($("keep"), KEEP, keep);
  $("pages").innerHTML = Object.entries(PAGES).map(([k, n]) => `<button type="button" data-p="${k}">${n}</button>`).join("");
  $("hide").innerHTML = ["weather", "calendar", "ski"].map((p) => `<label class="sw">${PAGES[p]}<input type="checkbox" role="switch" data-p="${p}"></label>`).join("");
  $("hide").onchange = () => save({ hide: [...document.querySelectorAll("#hide input")].filter((x) => !x.checked).map((x) => x.dataset.p) });
  $("cuss").onchange = setCuss;
  $("live").onchange = () => save({ live: $("live").checked });
  $("volrow").hidden = $("voices").hidden = !CONFIG.voiceUrl;
  draw(); refresh(); hello(); if (CONFIG.voiceUrl) loadFavorites(); poll = setInterval(refresh, 6000); document.addEventListener("visibilitychange", () => { refresh(); hello(); if (CONFIG.voiceUrl) loadFavorites(); });
}
