# Voice assistant backend

The private part of the voice assistant. The phone page records a question and sends it here. This turns it into
words, asks Claude, and sends the answer to the frame as text and speech. It runs on Cloudflare Workers.

Nothing private is in this folder. The Claude key and calendar link are saved as secrets in Cloudflare.

## Set it up
1. In Cloudflare, open Workers & Pages, choose Create application, then GitHub, and pick this repo.
2. Name it `frame-voice`, set the root directory to `voice-backend`, and deploy.
3. In its Settings, under Variables and Secrets, add two secrets:
   - `ANTHROPIC_API_KEY`: a key made at platform.claude.com. Set a monthly spending limit there too.
   - `CALENDAR_LINK`: the full calendar link, the same one that is saved on the frame.
4. Copy the address, like `https://frame-voice.NAME.workers.dev`, into `voiceUrl` in `config.js`.

The frame and phone sign in with the keys they already have. "Disconnect all phones" on the frame also
cuts them off here, within 10 minutes. If you run `newKey` in the calendar script, update `CALENDAR_LINK` too.

## What is kept
- Recordings are not saved.
- The last few questions and answers are kept so follow-up questions work. Only ones from the last 10 minutes are used.
- Two weeks of calendar events are kept here while the frame is on, because Google can be slow to answer.
- Questions go to Claude along with those events, the weather and the ski report.
- A short clip of each voice that has been tried, and the list of favorite voices.
- The times of the last 20 questions, not the words, which set Mogul's mood.

## Change it
`wrangler.jsonc` has the Claude model, the voice and the daily question limit.
`npm install` then `npm test` runs it with stand-ins for Claude, Google and Cloudflare's speech, so it costs nothing.
Mogul's humor is in `RULES` in `src/claude.js`, and his moods are in `src/mood.js`. Claude picks an animation or a timer by ending its answer with a marker, which is checked and taken off before anything is shown or read aloud. Only a frame that knows Mogul is offered them.
