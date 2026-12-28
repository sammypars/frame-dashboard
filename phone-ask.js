"use strict";
/* Hold to talk: records a question and sends it to the voice assistant. The answer shows on the frame. */
if (link && CONFIG.voiceUrl && navigator.mediaDevices) (() => {
  const btn = $("talk"), note = $("talknote"), LONGEST = 30000;
  let rec = null, mic = null, state = "idle", downAt = 0, letGo = false, limit;
  $("asking").hidden = false;
  const say = (s, label, text) => { state = s; btn.className = s; $("talklabel").textContent = label; if (text != null) note.textContent = text; btn.disabled = s === "working"; };
  const idle = (text) => say("idle", "Hold to ask Claude", text);
  const free = () => { if (mic) mic.getTracks().forEach((t) => t.stop()); mic = null; };

  async function start() {
    if (state !== "idle") return;
    say("starting", "Getting ready", ""); $("heard").hidden = true; letGo = false; downAt = Date.now();
    live({ do: "hello" }); /* opens the connection and checks this phone while you talk */
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { free(); idle(e.name === "NotAllowedError" ? "Allow the microphone for this page in your phone’s settings, then try again." : "Couldn’t use the microphone."); return; }
    /* the first time, the phone asks for permission and the finger is long gone */
    if (letGo && Date.now() - downAt > 400) { free(); idle("The microphone is ready. Hold the button and ask."); return; }
    const bits = []; rec = new MediaRecorder(mic);
    rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
    rec.onstop = () => { clearTimeout(limit); free(); send(new Blob(bits, { type: rec.mimeType })); };
    rec.start(); limit = setTimeout(stop, LONGEST);
    say("on", letGo ? "Listening. Tap when done" : "Listening. Let go when done", "");
  }
  function stop() { if (state === "on" && rec && rec.state !== "inactive") { say("working", "Asking Claude", ""); rec.stop(); } }

  /* every phone records in its own format, so turn it into plain 16 kHz sound first */
  async function toWav(blob) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); let a;
    try { a = await ctx.decodeAudioData(await blob.arrayBuffer()); } finally { ctx.close(); }
    const n = Math.max(1, Math.ceil(a.duration * 16000)), off = new OfflineAudioContext(1, n, 16000), src = off.createBufferSource();
    src.buffer = a; src.connect(off.destination); src.start(); const d = (await off.startRendering()).getChannelData(0);
    let loud = 0; for (const x of d) loud = Math.max(loud, Math.abs(x));
    if (a.duration < .4 || loud < .01) return null;
    const v = new DataView(new ArrayBuffer(44 + d.length * 2)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    put(0, "RIFF"); v.setUint32(4, 36 + d.length * 2, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, d.length * 2, true);
    d.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
    return v.buffer;
  }
  async function send(blob) {
    const c = new AbortController(), asked = Date.now(), t = setTimeout(() => c.abort(), 120000);
    try {
      const wav = await toWav(blob); if (!wav) { idle("I didn’t hear anything. Hold the button while you talk."); return; }
      let res; try { res = await fetch(CONFIG.voiceUrl + "/ask?voice=" + encodeURIComponent(choices.voice), { method: "POST", headers: { Authorization: "Bearer " + link[2], "Content-Type": "audio/wav" }, body: wav, signal: c.signal }); }
      catch (e) { throw new Error("Couldn’t connect. Check your internet and try again."); }
      const j = await res.json(); if (j.error) throw new Error(j.error);
      $("heardq").textContent = j.question; $("hearda").textContent = j.answer; $("heard").hidden = false;
      const secs = Date.now() - asked; if (j.onFrame) timing(j.id, secs);
      idle(j.onFrame ? `Answered in ${(secs / 1000).toFixed(1)} seconds` : "The frame isn’t connected, so the answer is only here.");
    } catch (e) { idle(e.message); } finally { clearTimeout(t); }
  }

  /* once the frame has started talking, say how long that took too */
  async function timing(id, words) {
    for (const wait of [2000, 3000, 5000, 8000]) {
      await new Promise((r) => setTimeout(r, wait)); if (state !== "idle") return;
      try {
        const res = await fetch(CONFIG.voiceUrl + "/live", { method: "POST", headers: { Authorization: "Bearer " + link[2], "Content-Type": "application/json" }, body: JSON.stringify({ do: "hello" }) }), t = (await res.json()).took;
        if (!t || t.id !== id) return; if (t.voice && state === "idle") { const at = (x) => ((words + x - t.words) / 1000).toFixed(1); note.textContent = `Heard you in ${at(t.heard)} seconds, words at ${at(t.words)}, ${t.made ? `speech ready at ${at(t.made)}, ` : ""}voice at ${at(t.voice)}${t.gaps == null ? "" : t.gaps ? `, ${t.gaps} pause${t.gaps === 1 ? "" : "s"}` : ", no pauses"}`; if (t.gaps != null || !t.made) return; }
      } catch (e) { return; }
    }
  }

  btn.addEventListener("pointerdown", (e) => { if (e.button) return; if (state === "on") { stop(); return; } try { btn.setPointerCapture(e.pointerId); } catch (x) {} start(); });
  /* a quick tap keeps listening until the next tap */
  const up = () => { letGo = true; if (state !== "on") return; if (Date.now() - downAt > 400) stop(); else $("talklabel").textContent = "Listening. Tap when done"; };
  btn.addEventListener("pointerup", up); btn.addEventListener("pointercancel", up);
  btn.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); if (state === "on") stop(); else { start().then(() => {}); letGo = true; } } });
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  idle("");
})();
