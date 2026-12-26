# Frame dashboard

A full-screen page for the 1280 x 800 picture frame: Home, Weather, Calendar and Ski. Swipe between them.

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

## Changing things
`config.js` has the cities, mountains, cameras and refresh times. If a live camera stops, its YouTube id probably changed: update `yt`.
