/* Lets your phone change the frame and send messages to it. Add this as a second file, next to the
   calendar code, in the same project at script.google.com. Setup steps are in README.md.
   The frame uses the calendar KEY. Phones get their own key, which can't read the calendar. */

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return remoteReply({ error: "Bad request" }); }
  const store = PropertiesService.getScriptProperties(), props = store.getProperties();
  const who = !q || !q.key ? "" : q.key === props.KEY ? "frame" : q.key === props.PHONE_KEY ? "phone" : "";
  if (!who) return remoteReply({ error: "Wrong or missing key", locked: true });

  if (q.do === "get") return remoteReply(remoteView(who, remoteState(props)));

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return remoteReply({ error: "Busy, try again" });
  try {
    if (who === "frame" && q.do === "pair") {
      let key = store.getProperty("PHONE_KEY");
      if (!key || q.fresh) { key = Utilities.getUuid().replace(/-/g, ""); store.setProperty("PHONE_KEY", key); }
      return remoteReply({ phoneKey: key });
    }
    const st = remoteState(store.getProperties()), now = Date.now();
    if (who === "frame" && q.do === "seen") {
      st.msgs.forEach(function (m) { if (m.id === q.id && !m.seen) m.seen = now; });
    } else if (q.do === "save") {
      st.settings = remoteSettings(q.settings, st.settings); st.rev = now;
    } else if (who === "phone" && q.do === "show") {
      st.cmd = { id: Utilities.getUuid().slice(0, 8), at: now, page: String(q.page || "").slice(0, 20) };
    } else if (who === "phone" && q.do === "send") {
      const text = String(q.text || "").trim().slice(0, 280), min = Math.max(0, Math.min(1440, Number(q.minutes) || 0));
      if (!text) return remoteReply({ error: "Write a message first" });
      /* a phone that retries after a bad connection sends the same id, so it can't post twice */
      const id = typeof q.id === "string" && /^[a-z0-9]{8,20}$/.test(q.id) ? q.id : Utilities.getUuid().slice(0, 8);
      if (!st.msgs.some(function (m) { return m.id === id; })) st.msgs.push({ id: id, text: text, at: now, until: min ? now + min * 60000 : 0 });
    } else if (who === "phone" && q.do === "remove") {
      st.msgs = st.msgs.filter(function (m) { return m.id !== q.id; });
    } else return remoteReply({ error: "Unknown request" });
    remoteWrite(store, st);
    return remoteReply(remoteView(who, st));
  } finally { lock.releaseLock(); }
}

function remoteState(props) {
  let s = {}; try { s = JSON.parse(props.REMOTE_STATE || "{}"); } catch (err) {}
  return { settings: s.settings || {}, rev: s.rev || 0, cmd: s.cmd || null, msgs: s.msgs || [] };
}

/* Google allows 9 KB per saved value, so the oldest messages make room for new ones */
function remoteWrite(store, st) {
  st.msgs = st.msgs.slice(-10);
  while (st.msgs.length > 1 && Utilities.newBlob(JSON.stringify(st)).getBytes().length > 8000) st.msgs.shift();
  store.setProperty("REMOTE_STATE", JSON.stringify(st));
}

/* What each side gets back. The frame's visits are noted so the phone can say if it is online. */
function remoteView(who, st) {
  const cache = CacheService.getScriptCache(), now = Date.now();
  const out = { now: now, rev: st.rev, settings: st.settings, cmd: st.cmd, msgs: st.msgs };
  if (who === "frame") cache.put("frameAt", String(now), 21600); else out.frameAt = Number(cache.get("frameAt")) || 0;
  return out;
}

/* Keep only settings we know, in the shapes we expect */
function remoteSettings(a, old) {
  const s = {}, words = ["homeCity", "homePanel", "homeCam", "voice"]; a = a || {};
  Object.keys(old).forEach(function (k) { s[k] = old[k]; });
  words.forEach(function (k) { if (typeof a[k] === "string" && /^[a-z]{1,20}$/.test(a[k])) s[k] = a[k]; });
  if (typeof a.volume === "number" && a.volume >= 0 && a.volume <= 100) s.volume = Math.round(a.volume);
  if (typeof a.live === "boolean") s.live = a.live;
  if (a.camSeconds >= 5 && a.camSeconds <= 120) s.camSeconds = Math.round(a.camSeconds);
  if (a.homeAfterMinutes >= 1 && a.homeAfterMinutes <= 120) s.homeAfterMinutes = Math.round(a.homeAfterMinutes);
  if (Array.isArray(a.hide)) s.hide = ["weather", "calendar", "ski"].filter(function (p) { return a.hide.indexOf(p) >= 0; });
  return s;
}

function remoteReply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
