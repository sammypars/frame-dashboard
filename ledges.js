"use strict";
/* Snow that settles on the numbers, panels and buttons of whatever page is up. It is measured from what is on the
   screen, so a new page or panel gets snow by itself. Drawn still, inside the page, so it costs the frame next to nothing. */
const Ledges = (() => {
  const pager = $("pager"), pen = document.createElement("canvas").getContext("2d");
  let level = 0, on = false, wait = 0, drawn = 0;
  const lay = SCREENS.map((_, i) => { const d = document.createElement("div"); d.className = "ledge"; d.setAttribute("aria-hidden", "true"); d.style.left = 1280 * i + "px"; pager.appendChild(d); return d; });
  const n = (v) => v.toFixed(1);
  /* a cap from x to x+w that rests on y. sag = how far its ends hang, for round tops and corners */
  function cap(x, y, w, h, sag = 0) {
    const a = Math.min(w / 4, h * 1.6), t = y - h, lump = w > 90 ? `Q${n(x + w * .3)} ${n(t - h * .25)} ${n(x + w * .5)} ${n(t + h * .15)}T${n(x + w - a)} ${n(t + h * .1)}` : `Q${n(x + w / 2)} ${n(t - h * .2)} ${n(x + w - a)} ${n(t + h * .1)}`;
    return `M${n(x)} ${n(y + sag)}Q${n(x)} ${n(t)} ${n(x + a)} ${n(t)}${lump}Q${n(x + w)} ${n(t)} ${n(x + w)} ${n(y + sag)}Q${n(x + w / 2)} ${n(y + .8 - sag)} ${n(x)} ${n(y + sag)}z`;
  }
  const shows = (e) => { const s = getComputedStyle(e); return s.visibility === "visible" && s.opacity !== "0" && ((s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0 || e.dataset.camera) ? s : null; };
  function draw() {
    drawn = Date.now(); const i = S.screen, page = $(SCREENS[i]), at = page.getBoundingClientRect(); if (!on || level <= 0) { lay[i].innerHTML = ""; return; }
    const pos = (q) => ({ x: (q.left - at.left) / scale, y: (q.top - at.top) / scale, w: q.width / scale, h: q.height / scale }), out = [], tops = [];
    const inside = (b) => b.x > -2 && b.y > 6 && b.x + b.w < 1284 && b.y < 720;
    const walk = document.createTreeWalker(page, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (e) => (e.nodeType === 1 && (e.hidden || e.id === "hmeters" /* its words sit right on top of the blocks */ || /^(svg|video|iframe|img)$/i.test(e.tagName)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let e; (e = walk.nextNode()) && out.length < 160;) {
      if (e.nodeType === 1) {
        const b = pos(e.getBoundingClientRect()); if (b.w < 56 || b.h < 20 || b.w > 1200 || b.h > 330 || !inside(b)) continue;
        const s = shows(e); if (!s || tops.some((t) => Math.abs(t.y - b.y) < 8 && b.x >= t.x - 2 && b.x + b.w <= t.x + t.w + 2)) continue;
        tops.push(b); const r = Math.min(parseFloat(s.borderTopLeftRadius) || 0, b.h / 2); out.push(cap(b.x + r * .5, b.y, b.w - r, level * Math.min(b.h < 40 ? 5 : 11, 4 + b.w / 40), r * .16)); continue;
      }
      if (!/^[\d\s:°"%.–-]*\d[\d\s:°"%.–-]*$/.test(e.data)) continue; /* numbers only: on words it is hard to read */ const s = getComputedStyle(e.parentElement), size = parseFloat(s.fontSize); if (size < 28 || s.visibility !== "visible") continue;
      pen.font = `${s.fontWeight} ${size}px ${s.fontFamily}`; const g = document.createRange(), h = level * Math.min(15, 2.5 + size * .075);
      for (let k = 0; k < e.data.length; k++) {
        const c = e.data[k]; if (/[\s.,:·°"'-]/.test(c)) continue; g.setStart(e, k); g.setEnd(e, k + 1);
        const b = pos(g.getBoundingClientRect()); if (!b.w || !inside(b)) continue;
        const m = pen.measureText(c), l = b.x - m.actualBoundingBoxLeft, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, y = b.y + (b.h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent;
        const flat = /[57]/.test(c), [p, q] = flat ? [0, 1] : c === "1" ? [.3, 1.05] : c === "4" ? [.45, .95] : [.14, .86];
        out.push(cap(l + w * p, y - .5, w * (q - p), h, flat || c === "1" || c === "4" ? 0 : size * .022 * level));
      }
    }
    const hill = i === 3 && !camView && document.querySelector("#skleft svg"); let ridge = "";
    if (hill) { const b = pos(hill.getBoundingClientRect()), k = hill.viewBox.baseVal.width ? b.w / hill.viewBox.baseVal.width : 1; ridge = `<path d="${SHAPE[S.mtn].ridge.replace(/V.*$/, "")}" transform="translate(${n(b.x)} ${n(b.y)}) scale(${k.toFixed(3)})" fill="none" stroke="#EAF2F5" stroke-linecap="round" stroke-linejoin="round" stroke-width="${n(level * 8)}"/>`; }
    /* In pieces around the webcam. Snow lying over a playing video, even see-through, makes the frame blend the whole screen for every video frame. The strip above it gets its own layer, or the browser joins it to another piece, across the video. The pieces overlap a little so no seam shows */
    const cam = [...page.querySelectorAll("[data-camera]")].map((e) => pos(e.getBoundingClientRect())).find((b) => b.w > 50 && inside(b)), L = cam && Math.floor(cam.x) - 16, T = cam && Math.floor(cam.y), B = cam && Math.ceil(cam.y + cam.h);
    const cut = cam ? [[0, 0, L, 728], [L - 4, 0, 1284 - L, T], [L - 4, B, 1284 - L, 728 - B]] : [[0, 0, 1280, 728]], art = `${ridge}<path d="${out.join("")}" fill="#DCEBF2" stroke="#0A1014" stroke-width="${n(.4 + level * 1.2)}" paint-order="stroke"/>`;
    lay[i].innerHTML = cut.map(([x, y, w, h], k) => `<svg viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" style="left:${x}px;top:${y}px${cam && k === 1 ? ";will-change:transform" : ""}">${art}</svg>`).join("");
  }
  /* soon, and at most once a second, however much changes on the page */
  const soon = () => { if (on && !wait) wait = setTimeout(() => { wait = 0; safe(draw); }, Math.max(60, 1000 - (Date.now() - drawn))); };
  new MutationObserver((l) => { if (l.some((m) => !(m.target.closest ? m.target : m.target.parentElement || pager).closest(".ledge"))) soon(); }).observe(pager, { childList: true, characterData: true, subtree: true });
  addEventListener("screen", () => { clearTimeout(wait); wait = 0; if (on) safe(draw); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
  return {
    clear() { on = false; level = 0; lay.forEach((d) => { d.innerHTML = ""; }); },
    /* how deep, 0 to 1 */
    set(v) { if (on && v === level) return; on = true; level = v; draw(); }
  };
})();
