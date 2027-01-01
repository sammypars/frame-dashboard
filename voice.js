"use strict";
/* The frame's side of the voice assistant: shows Claude's answer and plays it out loud.
   Questions come from the phone page and go through a private backend (voice-backend). */
let vws = null, vTimer, vMisses = 0, vPing, vHeard = 0;
const VO = { id: "", closed: "", hide: 0, sound: false, url: "", line: [], on: false, more: false, feed: null, told: "" }, player = new Audio();

function vConnect() {
  clearTimeout(vTimer); const l = remoteLink();
  if (!CONFIG.voiceUrl || DEMO || !l) { vTimer = setTimeout(vConnect, 30000); return; }
  let ws; try { ws = new WebSocket(CONFIG.voiceUrl.replace(/^http/, "ws") + "/frame", ["frame", "key." + l.key]); } catch (e) { console.warn("voice: " + e.message); return; }
  vws = ws; ws.binaryType = "arraybuffer";
  ws.onopen = () => {
    vMisses = 0; vHeard = Date.now(); ws.send("remote"); ws.send("training"); if (CONFIG.usage) ws.send("usage"); ws.send("parts"); if (vFlows) ws.send("stream"); if (CONFIG.mogul && store.get("mogul", true)) ws.send("mogul"); /* he can do animations and timers */
    /* a dead Wi-Fi connection can look open, so check that something answers */
    clearInterval(vPing); vPing = setInterval(() => { if (Date.now() - vHeard > 75000) ws.close(); else if (ws.readyState === 1) ws.send("ping"); }, 25000);
  };
  ws.onmessage = (e) => { vHeard = Date.now(); if (e.data === "pong") return; safe(() => (typeof e.data === "string" ? vTake(JSON.parse(e.data)) : vPlay(e.data))); };
  ws.onclose = () => { if (vws !== ws) return; vws = null; clearInterval(vPing); vMisses++; vTimer = setTimeout(vConnect, Math.min(60, 2 ** Math.min(6, vMisses)) * 1000); };
}

/* the small counter in the top right corner: what Mogul's questions cost today and this month */
function showUsage(u) {
  const money = (n) => (n > 0 && n < .01 ? "under 1¢" : "$" + n.toFixed(2)), month = new Date(u.day + "T12:00").toLocaleDateString("en-US", { month: "long" });
  $("usage").innerHTML = `Claude <b>${money(u.today)}</b> today · <b>${money(u.month)}</b> in ${month}`; $("usage").hidden = !CONFIG.usage;
}

function vTake(m) {
  if (m.type === "remote") { takeLive(m); return; }
  if (m.type === "training") { takeTraining(m.data); return; }
  if (m.type === "usage") { showUsage(m); return; }
  if (m.type === "sample") { if (!vOpen()) { vQuiet(); VO.sound = "sample"; VO.fx = m.fx; } return; } /* never talks over an answer */
  if (m.timer !== undefined && m.type === "answer") safe(() => Timer.set(m.timer)); /* even if the answer was closed early */
  if (m.screen && m.type === "answer") safe(() => Night.ask(m.screen));
  if (m.id === VO.closed) return;
  if (m.id !== VO.id) vQuiet();
  if (/^(thinking|answer|error)$/.test(m.type)) Night.talk(true);
  VO.id = m.id; if (m.type === "thinking" && m.question) store.set("asks", [...store.get("asks", []), Date.now()].slice(-20)); /* for his mood */
  if (m.type === "thinking" || m.type === "answer") Camera.hold(true);
  if (m.type === "thinking") { if (vMogul(() => Mogul.think(m.mood || ""), 90)) return; vShow(m.question ? "Thinking" : "Working out what you said", m.question, "", 90); }
  else if (m.type === "answer") { VO.last = m; if (vMogul(() => Mogul.answer(m), 60)) return; vShow("Mogul", m.question, m.text, 60); }
  else if (m.type === "error") { if (vMogul(() => Mogul.answer(m), 12)) return; vShow("Sorry", "", m.text, 12); }
  else if (m.type === "sound" && m.stream) vFlow();
  else if (m.type === "soundend") { if (VO.feed) VO.feed.end(); }
  else if (m.type === "sound") { VO.sound = true; VO.fx = m.fx; VO.more = !!m.more; }
  else if (m.type === "silent") { VO.more = false; if (!VO.on) vSaid(); } /* no speech, or no more of it */
}
/* an answer is up: in Mogul's bubble, as an animation, or on the big page */
const vOpen = () => !$("ans").hidden || Mogul.open;
/* let Mogul have it. If he can't, or something breaks, the big page still works */
function vMogul(fn, seconds) { let ok = false; try { ok = fn(); } catch (e) { console.error(e); Mogul.leave(); } if (ok) { $("ans").hidden = true; wake(); vHideIn(seconds); } return ok; }
function vShow(head, question, text, seconds) {
  $("ans").hidden = false; $("ans").classList.toggle("busy", !text);
  $("answho").textContent = head; /* the question itself stays off the screen */
  const n = [...text].length, size = n < 60 ? 76 : n < 140 ? 60 : n < 260 ? 48 : n < 420 ? 38 : 30;
  $("anstext").style.cssText = `font-size:${size}px;line-height:1.25`; $("anstext").textContent = text;
  $("anstext").parentElement.scrollTop = 0; $("ansplay").hidden = true; wake(); vHideIn(seconds);
}
function vHideIn(s) { clearTimeout(VO.hide); VO.hide = setTimeout(vClose, s * 1000); }
function vQuiet() { player.pause(); player.removeAttribute("src"); if (VO.url) URL.revokeObjectURL(VO.url); VO.url = ""; VO.sound = false; VO.over = false; VO.line = []; VO.on = VO.more = false; VO.feed = null; VO.turn = (VO.turn || 0) + 1; }
function vClose() { VO.closed = VO.id; clearTimeout(VO.hide); vQuiet(); $("ans").hidden = true; Mogul.close(); Camera.hold(false); Night.talk(false); }

/* An answer can come as two pieces of sound: the first sentence, then the rest. They play one after the other. */
function vPlay(buf) {
  if (VO.feed) { VO.feed.add(buf); return; }
  const sample = VO.sound === "sample"; if (!VO.sound || (!sample && !vOpen())) return; VO.sound = false;
  VO.line.push({ sample, sound: voiceFx(buf, VO.fx) }); if (!VO.on) vNext();
}
async function vNext() {
  VO.on = true; const turn = VO.turn, { sample, sound } = VO.line.shift(), blob = await sound; if (turn !== VO.turn) return; /* closed, or something newer came */
  if (VO.url) URL.revokeObjectURL(VO.url);
  vStart(URL.createObjectURL(blob), sample);
}
function vStart(url, sample) {
  VO.url = url; player.src = url; if (!sample) vHideIn(180); vGo(sample);
}
function vGo(sample) {
  player.play().catch((e) => { if (sample) { console.warn("voice: " + e.message); return; } if (e.name === "AbortError") return; if (e.name === "NotAllowedError") { if (Mogul.open && VO.last) { Mogul.leave(); vShow("Mogul", VO.last.question, VO.last.text, 60); } $("ansplay").hidden = false; } vHideIn(60); });
}
/* Or it comes bit by bit while it is still being made, and plays as it arrives. It waits for a small head start first,
   in seconds of speech. Speech that is made slower than it plays needs more of one, so that it lasts to the end.
   If it runs dry anyway, the head start grows, and it shrinks again when all goes well. */
const LEAD = { least: .8, most: 3, longest: 12, now: () => Math.min(LEAD.most, Math.max(LEAD.least, +store.get("voiceStart", 0) || 0)),
  need(ahead, ms) { const speed = ahead * 1000 / (ms + 150); return LEAD.now() + (speed >= 1.3 ? 0 : Math.min(5, LEAD.longest * (1 / speed - 1))); } };
const vFlows = !!window.MediaSource && MediaSource.isTypeSupported("audio/mpeg");
function vFlow() {
  if (!vOpen()) return; const src = new MediaSource(), bits = []; let buf = null, over = false, waiting = true, gaps = 0, from = 0;
  const go = () => {
    if (VO.feed !== feed || !buf || buf.updating || src.readyState !== "open") return;
    const b = buf.buffered, ahead = b.length ? b.end(b.length - 1) - player.currentTime : 0;
    if (bits.length) buf.appendBuffer(bits.shift()); else if (over) src.endOfStream();
    if (waiting && (ahead >= (gaps ? LEAD.most : LEAD.need(ahead, Date.now() - from)) || (over && !bits.length))) { waiting = false; VO.wait = VO.wait || Date.now() - from; vGo(); }
  };
  const feed = { add(b) { if (!over) { from = from || Date.now(); bits.push(b); go(); } }, end() { over = true; go(); },
    dry() { if (waiting || VO.feed !== feed || src.readyState !== "open") return; gaps++; waiting = true; player.pause(); store.set("voiceStart", Math.min(LEAD.most, LEAD.now() + .7)); go(); },
    done() { if (!gaps) store.set("voiceStart", Math.max(LEAD.least, LEAD.now() * .93)); if (vws && vws.readyState === 1) vws.send(`gaps ${VO.id} ${gaps}`); } }; VO.feed = feed; VO.on = true; VO.wait = 0;
  src.onsourceopen = () => { if (VO.feed !== feed) return; buf = src.addSourceBuffer("audio/mpeg"); buf.onupdateend = go; go(); };
  VO.url = URL.createObjectURL(src); player.src = VO.url; vHideIn(180);
}
player.onwaiting = () => { if (VO.feed) VO.feed.dry(); };
/* tells the backend when the voice starts, so the phone can show how long it took */
player.onplaying = () => { if (VO.id && VO.told !== VO.id && vOpen() && vws && vws.readyState === 1) { VO.told = VO.id; vws.send(`playing ${VO.id} ${VO.wait || 0}`); } };
/* a piece is over: play the next one, wait a little for it, or finish */
function vDone() {
  VO.on = false; if (VO.feed) VO.feed.done(); if (VO.line.length) { vNext(); return; }
  if (VO.more && vOpen()) { vHideIn(15); return; }
  vSaid();
}
function vSaid() { Mogul.doneTalking(); if (VO.url && vOpen()) { VO.over = true; vHideIn(CONFIG.answerSeconds); } }
player.onended = vDone;
player.onerror = () => { if (!VO.url || !vOpen()) return; if (VO.line.length || VO.more) vDone(); else vHideIn(60); };
$("ansx").onclick = vClose;
$("ansplay").onclick = () => { $("ansplay").hidden = true; player.play().catch(() => {}); };

/* ---------- volume: one slider by the page buttons, one on the answer ---------- */
let volTimer;
function showVolume() {
  const v = CONFIG.volume; player.volume = (v / 100) ** 2; /* squared, because ears hear it that way */
  document.querySelectorAll(".vol").forEach((b) => { b.classList.toggle("mute", v === 0); const i = b.querySelector("input"); i.value = v; i.style.setProperty("--v", v + "%"); });
}
function volOpen(on) { clearTimeout(volTimer); $("vol").classList.toggle("open", on); if (on) volTimer = setTimeout(() => volOpen(false), 6000); }
document.querySelectorAll(".vol input").forEach((i) => {
  i.oninput = () => { CONFIG.volume = +i.value; showVolume(); if (!$("vol").hidden && $("vol").classList.contains("open")) volOpen(true); if (VO.over) vHideIn(CONFIG.answerSeconds); };
  i.onchange = () => { store.set("choices", { ...store.get("choices", {}), volume: CONFIG.volume }); ask({ do: "save", settings: { volume: CONFIG.volume } }).then(takeRemote).catch((e) => console.warn("volume: " + e.message)); };
});
$("vol").querySelector("button").onclick = () => volOpen(!$("vol").classList.contains("open"));
$("vol").hidden = !CONFIG.voiceUrl; showVolume();

/* ---------- Settings: is there a speaker? Two soft notes. ---------- */
/* notes one after another, half a second each, as a sound file */
function tones(hz) {
  const rate = 22050, n = rate * (hz.length * .5 + .2), v = new DataView(new ArrayBuffer(44 + n * 2)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  put(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const t = i / rate, m = Math.min(hz.length - 1, Math.floor(t * 2)), k = t - m / 2; v.setInt16(44 + i * 2, 14000 * Math.sin(2 * Math.PI * hz[m] * t) * Math.min(1, k * 60) * Math.exp(-4 * k), true); }
  return URL.createObjectURL(new Blob([v.buffer], { type: "audio/wav" }));
}
function testSound() {
  vQuiet(); VO.url = tones([523, 659]); player.src = VO.url;
  $("setmsg").textContent = "Playing two notes. If you hear nothing, turn up the frame’s volume.";
  player.play().catch((e) => { $("setmsg").textContent = "The sound couldn’t play: " + e.message; });
}
$("setsound").onclick = testSound;
addEventListener("online", () => { vMisses = 0; if (!vws) vConnect(); });
Timer.tick();
vConnect();
if (DEMO) showUsage({ day: new Date().toLocaleDateString("en-CA"), today: .04, month: 1.23 });
