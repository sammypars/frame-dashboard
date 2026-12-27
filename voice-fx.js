"use strict";
/* The voices that aren't human: a normal voice comes in as an mp3, and these change how it sounds.
   Used by the frame, and by the phone page for trying voices out. */
const FX_RATE = 24000;
const FX = {
  /* speed also moves the pitch. tail = extra seconds for echoes */
  giant: { speed: .76, make: (c, x) => fxEcho(c, fxFilter(c, x, "lowshelf", 180, 7), .09, .22) },
  tiny: { speed: 1.42, make: (c, x) => fxFilter(c, x, "highshelf", 3000, 4) },
  robot: { make: (c, x) => fxEcho(c, fxBuzz(c, x, 55, .45), 1 / 110, .78) },
  android: { speed: 1.04, make: (c, x) => fxEcho(c, fxWobble(c, fxFilter(c, x, "highshelf", 2500, 6), .3, .0008, .8), 1 / 170, .68) },
  alien: { speed: 1.14, make: (c, x) => fxBuzz(c, fxWobble(c, x, 6.5, .0022, 0), 95, .5) },
  radio: { make: (c, x, s) => {
    const thin = fxFilter(c, fxFilter(c, fxFilter(c, x, "highpass", 520), "highpass", 520), "lowpass", 2500), push = c.createGain(), dirt = c.createWaveShaper(), sum = c.createGain();
    push.gain.value = 4; dirt.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i - 128) / 50)); thin.connect(push).connect(dirt).connect(sum);
    fxFilter(c, fxNoise(c, s, (t) => .02 + (Math.random() < .0004 ? .5 : 0)), "bandpass", 1500).connect(sum); return sum;
  } },
  ghost: { speed: .92, tail: 1.4, make: (c, x) => {
    const hall = c.createConvolver(), wet = c.createGain(), sum = c.createGain(), airy = fxFilter(c, x, "highpass", 350);
    hall.buffer = fxHiss(c, 1.4, (t) => Math.exp(-3.2 * t)); wet.gain.value = 1.1; airy.connect(sum); airy.connect(hall).connect(wet).connect(sum); return sum;
  } },
  swarm: { speed: .9, make: (c, x) => { const sum = c.createGain(); [[.9, .004], [1.7, .003], [.5, .006]].forEach(([hz, deep]) => fxWobble(c, x, hz, deep, 0, .012 + deep * 2).connect(sum)); return sum; } }
};

function fxFilter(c, x, type, hz, gain = 0) { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.gain.value = gain; x.connect(f); return f; }
/* shaken by a low tone, like an old film robot */
function fxBuzz(c, x, hz, dry) {
  const osc = c.createOscillator(), ring = c.createGain(), plain = c.createGain(), sum = c.createGain();
  osc.frequency.value = hz; ring.gain.value = 0; plain.gain.value = dry; osc.connect(ring.gain); osc.start();
  x.connect(ring).connect(sum); x.connect(plain).connect(sum); return sum;
}
/* a very short echo that repeats sounds like a metal pipe; a longer one sounds like a big room */
function fxEcho(c, x, seconds, back) {
  const d = c.createDelay(1), again = c.createGain(), sum = c.createGain();
  d.delayTime.value = seconds; again.gain.value = back; x.connect(sum); sum.connect(d).connect(again).connect(sum); return sum;
}
/* the pitch drifts up and down */
function fxWobble(c, x, hz, deep, dry, wait = deep * 2) {
  const d = c.createDelay(.1), osc = c.createOscillator(), depth = c.createGain(), plain = c.createGain(), sum = c.createGain();
  d.delayTime.value = wait; osc.frequency.value = hz; depth.gain.value = deep; plain.gain.value = dry;
  osc.connect(depth).connect(d.delayTime); osc.start(); x.connect(d).connect(sum); x.connect(plain).connect(sum); return sum;
}
function fxHiss(c, seconds, loud) {
  const b = c.createBuffer(1, Math.ceil(seconds * FX_RATE), FX_RATE), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * loud(i / FX_RATE); return b;
}
function fxNoise(c, seconds, loud) { const n = c.createBufferSource(); n.buffer = fxHiss(c, seconds, loud); n.start(); return n; }

/* mp3 in, sound file out. If anything goes wrong, the normal voice is better than none */
async function voiceFx(mp3, name) {
  const plain = new Blob([mp3], { type: "audio/mpeg" }), fx = Object.hasOwn(FX, name || "") && FX[name]; if (!fx) return plain;
  try {
    const a = await new OfflineAudioContext(1, 1, FX_RATE).decodeAudioData(mp3.slice(0)), speed = fx.speed || 1, s = a.duration / speed + (fx.tail || .15);
    const c = new OfflineAudioContext(1, Math.ceil(s * FX_RATE), FX_RATE), src = c.createBufferSource();
    src.buffer = a; src.playbackRate.value = speed; fx.make(c, src, s).connect(c.destination); src.start();
    return fxWav((await c.startRendering()).getChannelData(0));
  } catch (e) { console.warn("voice effect: " + (e.message || e)); return plain; }
}
/* about as loud as the normal voices, without crackling */
function fxWav(d) {
  let top = .001, sum = 1e-6; for (let i = 0; i < d.length; i++) { top = Math.max(top, Math.abs(d[i])); sum += d[i] * d[i]; }
  const v = new DataView(new ArrayBuffer(44)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))), out = new Int16Array(d.length), k = Math.min(.92 / top, .12 / Math.sqrt(sum / d.length)) * 32767;
  for (let i = 0; i < d.length; i++) out[i] = d[i] * k;
  put(0, "RIFF"); v.setUint32(4, 36 + out.byteLength, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, FX_RATE, true); v.setUint32(28, FX_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, out.byteLength, true);
  return new Blob([v.buffer, out.buffer], { type: "audio/wav" });
}
