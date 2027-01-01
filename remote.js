"use strict";
/* The phone's side of the frame: picks up choices and messages made on phone.html.
   They are saved in the same private Google script as the calendar (remote-script.gs), which the frame checks
   every few seconds. When the voice assistant is on, its open line (voice.js) also brings them right away. */
const remoteLink = () => { const m = store.get("calUrl", "").match(/^https:\/\/script\.google\.com\/.*\/s\/([\w-]+)\/exec\?(?:.*&)?key=([\w-]+)/); return m ? { id: m[1], key: m[2] } : null; };
async function ask(body, wait = 30000) {
  const l = remoteLink(); if (!l) throw new Error("Connect the calendar first");
  const c = new AbortController(), t = setTimeout(() => c.abort(), wait);
  try {
    /* sent as plain text on purpose: Google's scripts can't answer the extra check browsers make for JSON */
    const res = await fetch(`https://script.google.com/macros/s/${l.id}/exec`, { method: "POST", body: JSON.stringify({ key: l.key, ...body }), signal: c.signal });
    const j = await res.json(); if (j.error) throw new Error(j.error); return j;
  } finally { clearTimeout(t); }
}

/* ---------- checking in ---------- */
let misses = 0, checkTimer, checking = false;
async function checkIn() {
  if (checking) return; checking = true; clearTimeout(checkTimer);
  try { if (!DEMO && remoteLink()) { if (moving()) { await ask({ do: "save", settings: { homeCity: CONFIG.homeCity, homePanel: CONFIG.homePanel } }); store.set("moved", MOVED); }
    const j = await ask({ do: "get" }); misses = 0; S.ok = Date.now(); safe(() => takeRemote(j)); } }
  catch (e) { misses++; console.warn("phone: " + (e.message || e)); }
  /* after a failed try, wait longer, up to a minute */
  checking = false; checkTimer = setTimeout(checkIn, Math.min(60, CONFIG.remoteSeconds * (1 + misses)) * 1000);
}
function takeRemote(j) {
  if (j.rev && j.rev > store.get("rev", 0)) { store.set("rev", j.rev); takeChoices(j.settings || {}); }
  const c = j.cmd;
  if (c && c.id !== store.get("cmd", "")) { store.set("cmd", c.id); if (j.now - c.at < 12e4) showPage(c.page); }
  takeMessages(j);
}
function takeChoices(c) {
  const city = CONFIG.homeCity, cam = CONFIG.homeCam;
  store.set("choices", c); applyChoices(c); drawNav(); showVolume();
  if (CONFIG.homeCity !== city) S.city = CONFIG.homeCity;
  if (typeof c.live === "boolean" && c.live !== S.live) { S.live = c.live; store.set("live", c.live); cams.forEach((x) => { x.bad = {}; }); }
  if (CONFIG.homeCam !== cam) cams[0].use(CONFIG.homeCam);
  if (!shown(S.screen)) go(0);
  drawWeather(); safe(drawToday); cams.forEach((x) => x.sync()); wake();
}
function showPage(p) {
  $("set").hidden = true; $("pair").hidden = true; wake(); Night.touch();
  if (p === "cams") { if (!shown(3)) return; go(3); showCams("one", 0); return; }
  const i = SCREENS.indexOf(p); if (!shown(i)) return;
  if (camView) showCams(""); go(i);
}

/* ---------- messages ---------- */
/* early = messages that came over the open line before Google had them, gone = removed the same way */
const tapped = new Set(), early = new Map(), gone = new Set(); let upNow = null, msgList = [];
function takeMessages(j) {
  const all = j.msgs.slice();
  early.forEach((x, id) => { if (all.some((m) => m.id === id) || Date.now() - x.got > 6e4) early.delete(id); else all.push(x.m); });
  msgList = all.filter((m) => !m.seen && !gone.has(m.id) && (!m.until || m.until > j.now));
  msgList.filter((m) => tapped.has(m.id)).forEach((m) => ask({ do: "seen", id: m.id }).catch(() => {})); /* the first try didn't get through */
  drawMessage();
}
/* a change straight from the phone; the usual check finds the saved copy later and changes nothing */
function takeLive(q) {
  if (q.do === "save") {
    const all = { ...store.get("choices", {}), ...q.settings };
    /* sliding the volume sends many of these, so skip redrawing everything */
    if (Object.keys(q.settings).join() === "volume") { store.set("choices", all); applyChoices(all); showVolume(); } else takeChoices(all);
  }
  else if (q.do === "show") showPage(q.page);
  else if (q.do === "send") { if (tapped.has(q.msg.id) || msgList.some((m) => m.id === q.msg.id)) return; early.set(q.msg.id, { m: q.msg, got: Date.now() }); msgList.push(q.msg); drawMessage(); }
  else if (q.do === "remove") { gone.add(q.id); early.delete(q.id); msgList = msgList.filter((m) => m.id !== q.id); drawMessage(); }
}
function drawMessage() {
  const l = msgList.filter((m) => !tapped.has(m.id)), m = l[0]; $("msg").hidden = !m; upNow = m || null; if (!m) return;
  const t = local(m.at), day = t.slice(0, 10), n = [...m.text].length, size = n < 40 ? 108 : n < 90 ? 80 : n < 170 ? 60 : 46;
  $("msgwhen").textContent = `Message · ${day === today() ? "" : dfmt(day, { weekday: "long" }) + " "}${clock(t)}`;
  $("msgtext").style.cssText = `font-size:${size}px;line-height:1.15`; $("msgtext").innerHTML = `<span>${esc(m.text)}</span>`;
  $("msgmore").textContent = l.length > 1 ? `${l.length - 1} more after this` : "";
}
$("msgok").onclick = () => {
  if (!upNow) return; const id = upNow.id; tapped.add(id); drawMessage(); ask({ do: "seen", id }).catch(() => {});
};

/* ---------- connect a phone ---------- */
function qrTool() {
  return window.qrcode ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "qrcode.js"; s.onload = ok; s.onerror = () => no(new Error("Couldn’t load the code")); document.head.appendChild(s); });
}
async function pair(fresh) {
  $("set").hidden = true; $("pair").hidden = false; $("pairqr").textContent = "Making a code"; $("phx").disabled = true;
  $("pairtext").textContent = "Point your phone’s camera at the code and open the link.";
  try {
    if (!remoteLink()) throw new Error("Connect the calendar first");
    const [j] = await Promise.all([ask({ do: "pair", fresh: !!fresh }), qrTool()]), q = qrcode(0, "M");
    if (fresh && vws && vws.readyState === 1) vws.send("forget");
    q.addData(`${new URL("phone.html", location.href).href.split(/[?#]/)[0]}#${remoteLink().id}.${j.phoneKey}`); q.make();
    $("pairqr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $("phx").disabled = false;
    $("pairtext").innerHTML = `${fresh ? "Phones that were connected before no longer work.<br><br>" : ""}Point your phone’s camera at the code and open the link.<br><br>To keep it handy, use Share, then Add to Home Screen. Anyone with the link can change this screen and send it messages.`;
  } catch (e) {
    $("pairqr").textContent = "No code yet";
    $("pairtext").textContent = remoteLink() ? "Couldn’t reach the phone part of your Google script. Check that remote-script.gs is added and deployed as a new version." : "Connect your calendar in Settings first. The phone page uses the same private link.";
  }
}
$("setphone").onclick = () => pair(); $("phx").onclick = () => pair(true);
$("pairx").onclick = () => { $("pair").hidden = true; $("pairqr").innerHTML = ""; };
addEventListener("online", () => { misses = 0; checkIn(); });
checkIn();
