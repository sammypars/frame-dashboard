"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* The private link stays after the # in the address, which browsers never send to a website.
   It is left there so that a Home Screen icon keeps working. */
const link = location.hash.match(/^#([\w-]+)\.([\w-]+)$/);
const PAGES = { home: "Home", weather: "Weather", calendar: "Calendar", ski: "Ski", cams: "Webcams" };
const KEEP = [[0, "Until tapped"], [10, "10 min"], [60, "1 hour"]];
const names = (o) => Object.entries(o).map(([k, x]) => [k, x.name]);
const CHOICES = {
  homeCity: names(CONFIG.cities), homeCam: names(CONFIG.mountains),
  homePanel: [["bachelor", "Ski weather"], ["calendar", "Calendar"]],
  voice: Object.entries(CONFIG.voices).map(([k, about]) => [k, k[0].toUpperCase() + k.slice(1), about]),
  camSeconds: [[10, "10 sec"], [20, "20 sec"], [30, "30 sec"], [60, "1 min"]],
  homeAfterMinutes: [[2, "2 min"], [5, "5 min"], [15, "15 min"], [60, "1 hour"]]
};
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
async function refresh() { if (saving || document.hidden) return; const n = edits; try { const j = await ask({ do: "get" }); if (n === edits && !saving) take(j); } catch (e) { if (!st) $("online").lastElementChild.textContent = "Couldn’t connect. Trying again."; } }

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const g = b.closest("[data-set]");
  if (g) { const k = g.dataset.set, v = CHOICES[k].find(([x]) => String(x) === b.dataset.v)[0]; if (v !== choices[k]) save({ [k]: v }); if (k === "voice") sample(v); }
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
  $("live").onchange = () => save({ live: $("live").checked });
  $("volrow").hidden = $("voices").hidden = !CONFIG.voiceUrl;
  draw(); refresh(); hello(); poll = setInterval(refresh, 6000); document.addEventListener("visibilitychange", () => { refresh(); hello(); });
}
