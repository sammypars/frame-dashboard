# Frame dashboard

A full-screen page for the 1280 x 800 picture frame: Home, Weather, Calendar, Ski and Training. Swipe between them.

## Try it
Open `index.html` in a browser. Add `?demo=1` to the website address to see made-up calendar events.
Live webcams only play from a website address, not from a file on your computer. A file shows photos instead.

## Put it online (GitHub Pages)
1. Make a public repo and upload everything in this folder except `calendar-script.gs` (optional to include; it holds nothing private).
2. Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

## Connect Google Calendar
1. Go to script.google.com, start a new project and paste in `calendar-script.gs`.
2. In Project Settings, set the time zone to Pacific.
3. Run `listCalendars` once and allow access. If homework has its own calendar, put its exact name in `HOMEWORK_CALENDARS`.
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
5. Run `makeKey`. Your full link is the web app URL with the printed `?key=...` on the end.
6. On the dashboard, tap Connect calendar and paste the link. Later, hold the clock for a second to get back to settings.

Anyone with that full link can read your calendar, so keep it out of this repo. If it gets out, run `newKey`.
After changing the script, use Deploy > Manage deployments > Edit > New version, or the change won't show up.

## Control it from a phone
`phone.html` sends messages to the frame and changes what it shows. It uses the calendar's Google script, so connect the calendar first.
1. At script.google.com, open the calendar project. Next to Files, tap + > Script, name it `remote-script`, and paste in `remote-script.gs`. Save.
2. Deploy > Manage deployments > Edit (the pencil) > Version: New version > Deploy. The link stays the same.
3. On the frame, hold the clock for a second, tap Connect a phone, and scan the code.

The phone's link has its own key, which can't read the calendar. Anyone with it can change the frame, so don't share it.
If it gets out, open Connect a phone and tap Disconnect all phones.

## Ask Claude out loud
Hold the microphone button on the phone page and ask. The frame shows the answer and reads it out.
It is off until `voiceUrl` is filled in. Setup steps are in `voice-backend/README.md`.
To check the frame's speaker, hold the clock for a second and tap Test sound.

## Mogul
Mogul is the little assistant on every page: a small snowcat (`mogulLook` in `config.js`, drawn in `looks.js`). He drives, climbs, naps from 9 PM to 7 AM, and dresses for the season and the weather. Short answers come up in his bubble, and the weather, your day, homework, new snow and timers get a full-screen animation (`scenes.js`). Answers over about 240 characters use the big page.
He gets grumpy after a day without a question, and annoyed after six questions in 15 minutes. Those rules are in both `mogul.js` and `voice-backend/src/mood.js`, so change both.
He is always up to something, and `antics.js` has all of it: snowmen, skiing, snow angels, flowers, sandcastles, surfing, raking and more, by season. When there's snow outside, and in fall, snow or leaves lie beside the page buttons, and come back within two minutes after he clears them. Snow also lies on the numbers and panels (`ledges.js`). If he is asked to make it snow, it melts after 10 minutes. Told to get rid of the snow, he plows it all away and it stays gone until the next day, even if it is snowing outside. A ski jump or snowman always works, since he brings the snow himself. Jumps can also be dirt for a bike, wood for a skateboard, sand for a surfboard or leaves, and a snowman can be sand, dirt or leaves. He keeps going while he answers.
He takes a bathroom break about every half hour to an hour, or when tapped three times quickly. Pee and poop disappear after 1 to 5 minutes (`mogulBreaks` in `config.js`, 0 = never), or when he is told to clean up. He can be asked to do any of these.
Turn him off in Settings on the frame. `config.js` sets his season, how often he moves, his bedtime and how many snowflakes fall (`flakes`: more than about 14 is choppy on the frame).

## The weather behind the page
`sky.js` draws the real weather in Home's city behind every page: sun, clouds, fog, rain, snow, lightning, and the moon and stars after dark. It uses the same forecast as the words on Home, checked every 15 minutes. It's bold beside the clock on Home and faint in the corner elsewhere. Snow lies on the numbers and the floor only while it's snowing outside, or for some hours after if it stays cold, and Mogul only plays in it then.
To see one, add `?demo&sky=` and a weather code to the address: 0 sun, 2 partly cloudy, 3 cloudy, 45 fog, 63 rain, 73 snow, 95 thunderstorm. Add `&skynight` for after dark. To turn it off, set `sky` to false in `config.js`.

## Night and sleep
The screen fades from 8 PM, goes off at 9 PM and comes back at 7 AM. A tap at night brings it back until 10 minutes after the last touch. An answer from Claude or a ringing timer lights it only while it's up.
The moon button at the bottom right turns the screen off until it's tapped, or until 7 AM. After a tap between 8 PM and 7 AM it goes off again after 20 minutes. Mogul can do both: ask him to go to sleep, or to wake up.
On the frame itself, a small app called Frame Light (`frame-light/`) also turns the real backlight off while the page is black, and starts by itself with the frame, because it's also the home screen that opens the dashboard (it replaced Frame Starter, which is still installed but turned off). If the page stops talking to it for a minute, the light comes back on. To remove it: `adb shell pm enable com.sammy.framestart`, then `adb shell pm uninstall com.sammy.framelight`, then restart the frame. Without it the page still goes black.
The sun button next to the moon opens a brightness slider, from 10% to 100% of the frame's own brightness. After 8 PM what you pick holds until the screen goes off. The next morning starts at the brightness you picked in the daytime.
The times and brightness are under `night` in `config.js`, and `night.js` does the work.

## Training
While the league is on, Home shows a small podium beside the clock: your season meters, and how far ahead (+) or behind (−) the people next to you are.
The Training page shows the Winter Training League and the week's workouts from the Threshold rowing app. It is drawn by `training.js`. The voice backend reads Threshold about every 5 minutes while the frame is on and sends the page what it needs, so `voiceUrl` has to be set. Mogul gets the same numbers, plus meters and points for every day, so he can be asked about them.
The link is read-only and only answers the voice backend. No training data is kept in this repo. Its other half is the `frame-feed` function in Threshold.

## Changing things
`config.js` has the cities, mountains, cameras and refresh times. If a live camera stops, its YouTube id probably changed: update `yt`.
When `voiceUrl` is set, changes from the phone reach the frame right away through the voice backend. If it can't be reached, they arrive the slower way, within about 10 to 15 seconds.
The volume slider sets how loud Claude talks, and so does the speaker button at the bottom left of the frame. Claude's voice is picked on the phone. Both need the newest `remote-script.gs`.
On the phone, Find new voices plays every voice on the phone itself, and the heart puts one in the picker. The voices are listed in `config.js` and `voice-backend/src/voices.js`, so change both. The ones that aren't human are normal voices with an effect from `voice-fx.js`.
Choices made on the phone page win over the same ones in `config.js`.
