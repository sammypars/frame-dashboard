/* npm test: runs the backend on this computer with stand-ins, so it costs nothing. */
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
const PORT = 8799, base = `http://127.0.0.1:${PORT}`, Origin = "http://localhost:8123", PHONE = "a".repeat(32), FRAME = "f".repeat(64);
const state = new URL("./.wrangler", import.meta.url).pathname; rmSync(state, { recursive: true, force: true });
const dev = spawn("npx", ["wrangler", "dev", "-c", "test/wrangler.jsonc", "--port", PORT, "--local", "--persist-to", state], { detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" } });
let out = ""; dev.stdout.on("data", (d) => { out += d; }); dev.stderr.on("data", (d) => { out += d; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0, n = 0; const is = (what, ok, extra) => { n++; if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : "  " + JSON.stringify(extra)}`); };
const mode = (m) => fetch(`${base}/__mode?m=${m}`), log = async () => (await fetch(base + "/__log")).json();
const ask = async (body, h = {}) => { const r = await fetch(base + "/ask", { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE, ...h }, body }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const typed = (text, h) => ask(JSON.stringify({ text }), { "Content-Type": "application/json", ...h });
const frame = (key, origin = Origin) => new Promise((ok) => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/frame`, { protocols: ["frame", "key." + key], headers: { Origin: origin } }); ws.got = []; ws.binaryType = "arraybuffer";
  ws.onmessage = (e) => ws.got.push(typeof e.data === "string" && e.data[0] === "{" ? JSON.parse(e.data) : e.data); ws.onopen = () => ok(ws); ws.onerror = () => ok(null);
});
try {
  for (let i = 0; i < 100; i++) { try { await fetch(base + "/__log"); break; } catch (e) { if (/failed to start/.test(out)) break; await wait(300); } }
  is("other websites get nothing", (await fetch(base + "/ask", { method: "POST", headers: { Origin: "https://evil.example" } })).status === 404);
  const get = (h) => fetch(base + "/bachelor", { headers: h }), b1 = await get({ Origin }), b = await b1.json(); await get({ Origin });
  is("the ski page gets station readings, newest last, with a broken sensor left blank", b1.headers.get("access-control-allow-origin") === Origin && b.stations.northwest.length === 2 && b.stations.northwest[1].temp_f === null && b.stations.northwest[1].wind_max_mph === 40 && b.lifts[0].status === "closed" && b.lifts[0].hours === "x", b);
  is("the resort is asked once, not every time", (await log()).filter((x) => x.bachelor).length === 2);
  is("other websites don't get the readings", (await get({ Origin: "https://evil.example" })).status === 404);
  const pub = await (await fetch(base + "/threshold-key")).json();
  is("the key Threshold checks is public, and only the public half", Object.keys(pub).sort().join() === "crv,kty,x,y", pub);
  is("a wrong phone key is refused", (await typed("hi", { Authorization: "Bearer " + "b".repeat(32) })).status === 401);
  is("no key is refused", (await typed("hi", { Authorization: "" })).status === 401);
  is("a wrong frame key is refused", (await frame("e".repeat(64))) === null);
  is("the phone's key doesn't open the frame's side", (await frame(PHONE)) === null);
  let l = await log(); is("nothing reached Claude or the speech models", !l.some((x) => x.claude || x.ai), l);

  let a = await typed("How deep is it?"); is("without a frame the phone still gets the answer", a.status === 200 && a.onFrame === false && /41 inches/.test(a.answer), a);
  l = await log(); const loaded = l; is("and no speech is used up", !l.some((x) => /aura/.test(x.ai)), l);

  const ws = await frame(FRAME); is("the frame connects", !!ws); if (!ws) throw new Error("no frame");
  ws.send("ping"); await wait(1800); is("ping gets pong", ws.got.shift() === "pong");
  l = [...loaded, ...(await log())]; is("the calendar loads ahead of time", l.some((x) => x.calendar), l);
  const sent = l.find((x) => x.training)?.training, spki = await crypto.subtle.importKey("jwk", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  is("the training loads too, with a signature Threshold can check", sent && sent.sig.length === 86 && await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, spki, Buffer.from(sent.sig, "base64url"), new TextEncoder().encode("frame-feed:" + sent.at)), sent);
  is("a frame without the page isn't sent it", !ws.got.some((x) => x.type === "training"), ws.got);
  a = await ask(new Uint8Array(64000).fill(82), { "Content-Type": "audio/wav" }); await wait(300);
  is("a recording gets an answer", a.status === 200 && a.question === "How much snow did Bachelor get?" && a.onFrame, a);
  is("the frame sees each step, then the sound", ws.got.map((x) => x.type || x.byteLength).join() === "thinking,thinking,answer,sound,5000", ws.got);
  l = await log(); const c = l.find((x) => x.claude?.stream); is("the phone's key is remembered", !l.some((x) => x.google), l);
  const said = [...c.claude.messages[0].content.map((x) => x.text), c.claude.messages.at(-1).content].join("\n");
  is("the answer is streamed", c.claude.stream === true);
  is("Claude is told the weather, snow and calendar", /31°F, snow/.test(said) && /6 in in 24 hours/.test(said) && /Lifts open: 1 of 2/.test(said) && /Dentist/.test(said) && /Essay draft \(homework, English 11\)/.test(said) && !/Old thing/.test(said), said);
  is("no keys are in what Claude sees", !JSON.stringify(c.claude).includes(FRAME) && !JSON.stringify(c.claude).includes(PHONE));
  is("follow-ups remember the last question", c.claude.messages.length === 3 && c.claude.messages[0].content.at(-1).text === "How deep is it?" && /<question>/.test(c.claude.messages[2].content), c.claude.messages.length);
  is("model and effort are set, without the fallback that Haiku lacks", c.claude.model === "claude-haiku-5-5" && c.claude.output_config.effort === "low" && !("fallbacks" in c.claude) && !/server-side-fallback/.test(c.beta || ""), c);
  is("and the training: a day's meters and points, totals, workouts and standings", /12,000 m, 20\.5 points \| erg, 12,000 m, split 2:10/.test(said) && /Last 7 days: 12,000 m, 21\.5 points/.test(said) && /PM 2x20' \(2k\+18\)\. practice 17:30 to 19:00 at Boathouse/.test(said) && /1\. Red Oars 40/.test(said) && /so 2:18\./.test(said), said);
  if (process.env.SHOW) console.log(said);
  await fetch(base + "/__ready"); await log(); /* settled */ await fetch(base + "/__ready"); is("the notes aren't read again when nothing changed", !(await log()).some((x) => x.claude));
  const w = async () => { await fetch(base + "/__ready"); return (await log()).find((x) => x.claude?.max_tokens === 0)?.claude; };
  const same = (x, y) => JSON.stringify([x.tools, x.system, x.thinking, x.output_config, x.messages[0].content.slice(0, 3)]) === JSON.stringify([y.tools, y.system, y.thinking, y.output_config, y.messages[0].content.slice(0, 3)]);
  await fetch(base + "/__forget"); const early = await w(); is("what Claude reads ahead is the very same start a question has", early && !early.stream && early.messages.length === 1 && early.messages[0].content.length === 3 && same(early, c.claude), early);
  is("the time and the changing parts come after it", !/Now: |checked/i.test(JSON.stringify(early.messages)) && /Now: /.test(c.claude.messages[2].content) && c.claude.thinking.type === "disabled", c.claude.messages[2]);

  ws.got.length = 0; const liv = async (b, h = {}) => { const r = await fetch(base + "/live", { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE, ...h }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  is("a wrong key can't change the frame", (await liv({ do: "show", page: "ski" }, { Authorization: "Bearer " + "b".repeat(32) })).status === 401 && !ws.got.length, ws.got);
  is("a frame from before the remote is left alone", (await liv({ do: "show", page: "ski" })).onFrame === false && !ws.got.length, ws.got);
  ws.send("training"); await wait(200); is("a frame with the page gets it", ws.got.length === 1 && ws.got[0].data.league.name === "Test League" && ws.got[0].data.league.ahead.value === 52000 && ws.got[0].data.league.behind === null && !("history" in ws.got[0].data), ws.got); ws.got.length = 0;
  ws.send("remote"); await wait(200);
  is("hello says the frame is on, quietly", (await liv({ do: "hello" })).onFrame === true && !ws.got.length, ws.got);
  await liv({ do: "show", page: "ski" }); await liv({ do: "save", settings: { homeCity: "eugene" } }); await liv({ do: "send", id: "abcdef123456", text: " Dinner ", minutes: 10 }); await liv({ do: "remove", id: "abcdef123456" }); await wait(200);
  is("changes go straight to the frame", ws.got.map((x) => x.type + "." + x.do).join() === "remote.show,remote.save,remote.send,remote.remove" && ws.got[2].msg.text === "Dinner" && ws.got[2].msg.until > ws.got[2].msg.at, ws.got);
  const odd = [await liv({ do: "x" }), await liv(null), await liv({ do: "send", id: "abcdef123456", text: "x".repeat(5000) })]; is("odd or huge changes are refused", odd.map((x) => x.status).join() === "400,400,413", odd);
  await log(); ws.got.length = 0; await liv({ do: "sample", voice: "luna" }); await liv({ do: "sample", voice: "luna" }); await wait(200); l = await log();
  is("a voice sample plays on the frame and is only made once", ws.got.map((x) => x.type || x.byteLength).join() === "sample,5000,sample,5000" && l.filter((x) => x.ai).length === 1 && l.find((x) => x.ai).speaker === "luna", [ws.got, l]);
  is("a made-up voice is refused", (await liv({ do: "sample", voice: "bob" })).status === 400);
  ws.got.length = 0; let clip = await fetch(base + "/live", { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE }, body: JSON.stringify({ do: "sample", voice: "pandora", here: true }) });
  l = await log(); is("a sample for the phone comes back as sound, and the frame stays quiet", clip.headers.get("content-type") === "audio/mpeg" && (await clip.arrayBuffer()).byteLength === 5000 && !ws.got.length && /aura-2/.test(l.find((x) => x.ai).ai), [ws.got, l]);
  ws.got.length = 0; await liv({ do: "sample", voice: "bolt" }); await wait(200); l = await log(); is("a robot is another voice with an effect", ws.got[0].fx === "robot" && l.find((x) => x.ai).speaker === "orion", [ws.got, l]);
  await liv({ do: "favorite", voice: "bolt", on: true }); await liv({ do: "favorite", voice: "pandora", on: true }); await liv({ do: "favorite", voice: "bolt", on: true }); await liv({ do: "favorite", voice: "pandora", on: false });
  is("cussing in everyday talk can be turned off, and roasts keep it", (await liv({ do: "voices" })).cuss === true && (await liv({ do: "cuss", on: false })).cuss === false && (await liv({ do: "voices" })).cuss === false && (await liv({ do: "cuss", on: "x" })).status === 400);
  await fetch(base + "/__ready"); await log(); await typed("hi"); { const s = (await log()).find((x) => x.claude?.stream).claude.system; is("and Claude is told so", /don't swear at all/.test(s) && /swearing in every roast/.test(s) && !/You swear in everyday/.test(s)); }
  await liv({ do: "cuss", on: true }); await log(); await typed("hi"); { const s = (await log()).find((x) => x.claude?.stream).claude.system; is("or that it's back on", /You swear in everyday/.test(s) && !/don't swear at all/.test(s)); } ws.got.length = 0;
  is("favorites are kept", (await liv({ do: "voices" })).favorites.join() === "bolt" && (await liv({ do: "favorite", voice: "constructor", on: true })).status === 400);
  {
    const { VOICES } = await import("../src/voices.js"), { readFileSync } = await import("node:fs"), root = new URL("../../", import.meta.url);
    const C = new Function(readFileSync(new URL("config.js", root), "utf8") + "return CONFIG")().voices, FX = new Function(readFileSync(new URL("voice-fx.js", root), "utf8") + "return FX")();
    const site = Object.values(C).flatMap((o) => Object.entries(o)).map(([k, x]) => k + "." + (Array.isArray(x) ? x[1] : "")).sort().join(), here = Object.entries(VOICES).map(([k, x]) => k + "." + (x.fx || "")).sort().join();
    is("the phone and the backend list the same voices", site === here && Object.values(VOICES).every((x) => !x.fx || FX[x.fx]) && Object.keys(VOICES).every((k) => /^[a-z]{1,20}$/.test(k)), [site, here]);
  }
  await mode("notwo"); await log(); ws.got.length = 0; await liv({ do: "hello" }); await fetch(base + "/ask?voice=draco", { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE, "Content-Type": "application/json" }, body: JSON.stringify({ text: "hi" }) }); await wait(300); l = (await log()).filter((x) => /aura/.test(x.ai));
  is("if the newer model fails, the usual voice reads it", l.map((x) => x.speaker).join() === "draco,asteria" && ws.got.at(-1).byteLength === 5000, l); await mode("");
  const talk = async (v) => { await fetch(base + "/ask?voice=" + v, { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE, "Content-Type": "application/json" }, body: JSON.stringify({ text: "hi" }) }); await wait(200); return (await log()).find((x) => /aura/.test(x.ai))?.speaker; };
  const heard = [await talk("zeus"), await talk("bob")]; is("answers use the phone's voice, or the usual one", heard.join() === "zeus,asteria", heard);
  ws.send("forget"); await wait(200); await liv({ do: "hello" }); l = await log(); is("after forget, the phone's key is checked with Google again", l.some((x) => x.google), l);
  /* speech in two pieces, for a frame that can play them */
  ws.send("parts"); await wait(200); await log(); ws.got.length = 0; a = await typed("How much snow?"); await wait(300); l = (await log()).filter((x) => /aura/.test(x.ai)).map((x) => x.head);
  is("the first sentence is spoken first, then the rest", ws.got.map((x) => x.type || x.byteLength).join() === "thinking,answer,sound,5000,sound,5000" && ws.got[2].more === true && !ws.got[4].more && l.length === 2 && /still snowing\.$/.test(l[0]) && l[1] === "The base is 41 inches." && l.join(" ") === a.answer, [ws.got, l]);
  /* and a frame that can play it while it is being made */
  ws.send("stream"); await wait(200); await log(); ws.got.length = 0; a = await typed("How much snow?"); await wait(500);
  is("speech is passed on bit by bit, in one go", ws.got.filter((x) => x.type !== "answer").map((x) => x.type || "b").join().replace(/(b,)+/g, "b,") === "thinking,sound,b,soundend" && ws.got.find((x) => x.type === "sound").stream === true && ws.got.filter((x) => x.byteLength).reduce((n, x) => n + x.byteLength, 0) === 10000, ws.got);
  ws.send("playing " + a.id + " 120"); ws.send("gaps " + a.id + " 1"); await wait(200); const h = await liv({ do: "hello" }); is("the phone can ask how long it took", h.took?.id === a.id && h.took.voice >= h.took.heard && h.took.words >= h.took.heard, h);
  const sp = await (await fetch(base + "/speed", { headers: { Origin } })).json().then((x) => x.answers); is("times are kept, without any words", sp.length === 1 && sp[0].gaps === 1 && sp[0].buffer === 120 && sp[0].voice === "asteria" && !/Bachelor|snow/i.test(JSON.stringify(sp)), sp);
  ws.got.length = 0; await fetch(base + "/ask?voice=bolt", { method: "POST", headers: { Origin, Authorization: "Bearer " + PHONE, "Content-Type": "application/json" }, body: JSON.stringify({ text: "hi" }) }); await wait(300);
  is("a voice with an effect still comes whole", ws.got.map((x) => x.type || x.byteLength).join() === "thinking,answer,sound,5000,sound,5000" && ws.got[2].fx === "robot", ws.got);
  await mode("search"); ws.got.length = 0; a = await typed("When is the game?"); await wait(300); l = (await log()).filter((x) => /aura/.test(x.ai)).map((x) => x.head);
  is("words from before a search are never spoken", a.answer === "The game is at seven tonight." && ws.got.filter((x) => x.type === "sound").length === 1 && l.at(-1) === a.answer, [a, l]);
  await mode("mute"); ws.got.length = 0; await typed("x"); await wait(300); is("without speech the frame is told, once", ws.got.filter((x) => x.type === "silent").length === 1 && !ws.got.some((x) => x.type === "sound"), ws.got); await mode("");
  {
    const { firstSentence: f } = await import("../src/claude.js");
    const got = [f("Mt. Bachelor got six inches. The"), f("It starts at 3.5 miles or 5 p.m. today. Go"), f("Short. But this one is not. Ok"), f("Not finished"), f("Ten minutes, starting now.\n[timer: 600 Pasta]"), f("[scene: x] a sentence here. b")];
    is("the first sentence is found", got.join("|") === "Mt. Bachelor got six inches.|It starts at 3.5 miles or 5 p.m. today.|Short. But this one is not.||Ten minutes, starting now.|", got);
  }
  {
    const { unmark: u } = await import("../src/claude.js"), got = ["jump dirt bike", "jump lava bike", "snowman sand", "nosnow", "poop dirt", "jump"].map((d) => { const o = u(`Ok.\n[do: ${d}]`); return o.go + ":" + (o.how || ""); });
    is("what to build with is sent too, and made-up materials are dropped", got.join("|") === "jump:dirt bike|jump:bike|snowman:sand|nosnow:|poop:|jump:", got);
  }
  /* Mogul: animations and timers only go to a frame that knows them */
  const pick = () => ws.got.find((x) => x.type === "answer"), system = async () => (await log()).find((x) => x.claude).claude.system;
  await mode("scene"); await log(); ws.got.length = 0; a = await typed("Weather?"); await wait(200);
  is("an older frame gets only the words", a.answer === "Snowing, obviously. I had a hand in it." && !pick().scene && !/\[scene/.test(await system()), pick());
  ws.send("mogul"); await wait(200); is("a frame with Mogul still takes the remote", (await liv({ do: "hello" })).onFrame === true); await log();
  ws.got.length = 0; a = await typed("Weather?"); await wait(200);
  is("the animation is sent apart from the words", a.answer === "Snowing, obviously. I had a hand in it." && pick().text === a.answer && pick().scene?.name === "weather" && pick().scene.arg === "bend", pick());
  l = await log(); is("Claude is told what it can show, and the words read aloud have no marker", /\[scene: weather eugene\]/.test(l.find((x) => x.claude).claude.system) && !/\[/.test(l.find((x) => /aura/.test(x.ai)).head), l.find((x) => /aura/.test(x.ai)));
  await mode("peak"); ws.got.length = 0; await typed("Weather at Bachelor?"); await wait(200); is("ski areas have weather too", pick().scene?.name === "peak" && pick().scene.arg === "bachelor", pick());
  await mode("timer"); ws.got.length = 0; await typed("Ten minute pasta timer"); await wait(200); is("a timer is sent with its name", pick().timer?.seconds === 600 && pick().timer.label === "Pasta" && pick().scene?.name === "timer", pick());
  await mode("break"); ws.got.length = 0; await typed("Mogul, clean up"); await wait(200); is("something to do is sent apart from the words", pick().go === "clean" && pick().text === "Finally, someone asked." && !pick().scene, pick());
  await mode("sleep"); ws.got.length = 0; await typed("Go to sleep"); await wait(200); is("the screen can be turned off by voice", pick().screen === "off" && pick().text === "Goodnight, then." && !pick().go, pick());
  await mode("odd"); ws.got.length = 0; await typed("x"); await wait(200); is("made-up markers are dropped", pick().text === "Hello there." && !pick().scene && !("timer" in pick()), pick());
  is("many questions in a row make him annoyed", pick().mood === "annoyed" && /playfully annoyed/.test(JSON.stringify((await log()).find((x) => x.claude).claude.messages.at(-1))), pick());
  {
    const { moodOf } = await import("../src/mood.js"), now = Date.now(), h = 36e5;
    is("moods follow the rules", [moodOf([], now), moodOf([now - 2 * h], now), moodOf([now - 25 * h], now), moodOf([5, 4, 3, 2, 1].map((x) => now - x * 6e4), now)].join() === ",,mad,annoyed");
  }
  ws.got.length = 0; await mode("search"); a = await typed("When is the game?"); is("a web search answer is cleaned up", a.answer === "The game is at seven tonight.", a);
  await mode("quiet"); a = await ask(new Uint8Array(64000), { "Content-Type": "audio/wav" }); is("silence is explained", a.status === 422 && ws.got.at(-1).type === "error", a);
  await mode("refusal"); a = await typed("x"); is("a refusal is polite", /can’t help/.test(a.answer), a);
  await mode("badkey"); a = await typed("x"); is("a bad Claude key is explained", a.status === 502 && /key/.test(a.error), a);
  await mode("mute"); ws.got.length = 0; a = await typed("x"); await wait(200); is("the words still show when speech runs out", a.status === 200 && ws.got.map((x) => x.type).join() === "thinking,answer,silent", ws.got);
  await mode("slow"); const [x, y] = await Promise.all([typed("one"), wait(400).then(() => typed("two"))]); is("one question at a time", x.status === 200 && y.status === 409, [x, y]);
  await mode(""); is("a long recording is refused", (await ask(new Uint8Array(1_600_000), { "Content-Type": "audio/wav" })).status === 413);
  await fetch(base + "/__count?n=60"); await log(); a = await typed("x"); l = await log(); is("the daily limit holds", a.status === 429 && !l.some((z) => z.claude), a);
  /* what it costs */
  {
    const { add, cost, priced } = await import("../src/spend.js"), { readFileSync } = await import("node:fs"), near = (x, y) => Math.abs(x - y) < 1e-9, h = "claude-haiku-5-5";
    is("costs follow the price list", near(cost(h, { input_tokens: 1000, cache_creation_input_tokens: 20000, cache_read_input_tokens: 10000, output_tokens: 100, server_tool_use: { web_search_requests: 2 } }), .0001 + .004 + .0001 + .00005 + .02) && near(cost(h, { input_tokens: 1, cache_read_input_tokens: 100000 }), 5 * (.1 + 1000) / 1e6) && cost(h, undefined) === 0);
    is("the model in use has a price", priced(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8").match(/"MODEL": "([^"]+)"/)[1]));
    const a = add(add(undefined, "2027-01-30", 1), "2027-01-31", 2), b = add(a, "2027-02-01", 4); is("totals start over with the day and the month", a.today === 2 && a.month === 3 && b.today === 4 && b.month === 4 && add(a, "2027-01-31").month === 3, [a, b]);
    await fetch(base + "/__count?n=0"); ws.got.length = 0; await typed("hi"); await wait(300); is("a frame that doesn't show costs isn't sent them", !ws.got.some((x) => x.type === "usage"), ws.got);
    ws.send("usage"); await wait(200); const u1 = ws.got.find((x) => x.type === "usage"); ws.got.length = 0; await typed("hi"); await wait(300); const u2 = ws.got.find((x) => x.type === "usage");
    is("the frame gets the total, and a new one after each question", u1?.today > 0 && near(u2?.today - u1.today, .6e-6) && near(u2.month - u1.month, .6e-6), [u1, u2]);
    is("what it costs isn't public", !/today|month/.test(await (await fetch(base + "/speed", { headers: { Origin } })).text()));
  }
  ws.close();
} catch (e) { bad++; console.log("FAIL", e.message, out.slice(-1500)); }
finally { try { process.kill(-dev.pid); } catch (e) {} }
console.log(bad ? `${bad} failed` : `All ${n} passed`); process.exit(bad ? 1 : 0);
