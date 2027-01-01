/* Things you might want to change. Nothing private goes in this file: the page is public.
   Choices made on the phone page win over homeCity, homeCam, homePanel, camSeconds and homeAfterMinutes. */
const CONFIG = {
  tz: "America/Los_Angeles",
  homeCity: "eugene", // Home always shows this one; Weather starts on it
  cities: {
    eugene: { name: "Eugene", lat: 44.0521, lon: -123.0868 },
    bend: { name: "Bend", lat: 44.0582, lon: -121.3153 },
    lowell: { name: "Lowell", lat: 43.9185, lon: -122.7834 },
    newport: { name: "Newport Beach", lat: 33.6189, lon: -117.9289 }
  },
  homeCam: "bachelor",   // whose webcams Home shows
  homePanel: "newport",  // under the webcam on Home: a city from the list above, "bachelor" = ski weather, "calendar" = today and homework
  /* Snow reports, collected every hour by the ski weather site */
  skiData: "https://sammypars.github.io/Mt.Bachelor-weather-tracker/data/",
  mountains: {
    bachelor: {
      name: "Mt. Bachelor", lat: 43.9792, lon: -121.6886, file: "mtbachelor.json",
      elev: [["Summit", 9065], ["Pine Marten", 7800], ["Base", 6300]],
      /* yt = live YouTube video id, mtn = photo id on the resort's camera service, img = photo address,
         more = only on the Webcams page.
         New ids: youtube.com/@mtbachelor/streams and mtbachelor.com/the-mountain/webcams */
      cams: [
        { name: "Snow stake", where: "West Village, 6,300 ft", yt: "ORlXPRywWd4", mtn: 14 },
        { name: "Mid-mountain", where: "Pine Marten Lodge, 7,800 ft", yt: "lyN2JG7zowo" },
        { name: "Cloudchaser", where: "Top of the lift", yt: "gAftCYziGW4" },
        { name: "Top of Sunrise", where: "Top of the lift", yt: "qWKldmEMpbo" },
        { name: "Base of Pine Marten", where: "West Village, 6,300 ft", yt: "jLeTcNuyjVc" },
        { name: "The Cone", where: "West Village", mtn: 3, more: true },
        { name: "Rock Bar patio", where: "West Village", mtn: 2, more: true },
        { name: "Pine Marten Lodge", where: "Mid-mountain, 7,800 ft", mtn: 9, more: true },
        { name: "Outback lift line", where: "Outback Express", mtn: 11, more: true },
        { name: "Tumalo Mountain", where: "From the top of Pine Marten", mtn: 12, more: true },
        { name: "Sunrise base", where: "Sunrise Lodge", mtn: 5, more: true },
        { name: "Nordic Center", where: "West Village", mtn: 16, more: true },
        { name: "West Village parking", where: "Base area, 6,300 ft", mtn: 13, more: true },
        { name: "Century Drive, uphill", where: "Milepost 21, looking west", img: "https://tripcheck.com/RoadCams/cams/Century%20Dr%20at%20MP%2021.11%20W_pid3557.JPG", fit: "contain", more: true },
        { name: "Century Drive, downhill", where: "Milepost 21, looking east", img: "https://tripcheck.com/RoadCams/cams/Century%20Dr%20at%20MP%2021.11%20E_pid3545.JPG", fit: "contain", more: true }
      ]
    },
    willamette: {
      name: "Willamette Pass", lat: 43.6090, lon: -122.0170, file: "willamette.json",
      elev: [["Summit", 6683], ["Mid-mountain", 5900], ["Base", 5120]],
      cams: [
        { name: "Base area", where: "Willamette Pass, 5,120 ft", yt: "sNVA6oC7vcM", feed: "base area" },
        { name: "Eagle Peak", where: "Top of the Eagle Peak lift", yt: "uav7cBNVv0k", feed: "epa" },
        { name: "Highway 58, looking west", where: "Road at the pass", img: "https://tripcheck.com/RoadCams/cams/Willamette%20Pass_pid3351.JPG" },
        { name: "Highway 58, looking east", where: "Road at the pass", img: "https://tripcheck.com/RoadCams/cams/WillamettePass_pid658.jpg" }
      ]
    }
  },
  camSeconds: 10,       // slideshow: how long each webcam stays up
  gridEvery: 3,         // slideshow: show the grid after this many webcams
  photoMinutes: 5,      // how often webcam photos refresh
  weatherMinutes: 15,
  stationMinutes: 10,   // how often to check Mt. Bachelor's weather stations and lifts
  calendarMinutes: 5,
  homeAfterMinutes: 5,  // goes back to Home when nobody has touched it
  night: {              // times are 24-hour. The screen fades from dim to off, and comes back at on
    dim: "20:00", off: "21:00", on: "07:00",
    lowest: .15,        // how bright it is just before it goes off, 0 to 1
    tapped: .5,         // how bright it is when something wakes it at night
    tapMinutes: 10,     // a tap at night keeps it on this long
    sleepTapMinutes: 20 // the same, after the moon button turned it off. In the daytime it just stays on
  },
  remoteSeconds: 10,    // how often the frame checks for changes and messages from the phone
  usage: true,          // the small counter of what Claude costs, in the top right corner. false hides it
  volume: 80,           // how loud Claude talks, 0 to 100. The sliders on the frame and phone win over this
  answerSeconds: 3,     // how long an answer stays up after Claude finishes talking
  mogul: true,          // the little assistant on every page. He can also be turned off in Settings on the frame
  season: "auto",       // what he's made of and wears: auto follows the date, or "winter", "spring", "summer", "fall"
  mogulLook: "snowcat", // or "bump", the first one: a small snow bump in a beanie
  mogulRests: 10,       // about how many seconds he rests between things to do
  mogulSleeps: [21, 7], // asleep from 9 PM to 7 AM, like the screen
  mogulBreaks: 30,      // at least this many minutes between bathroom breaks. 0 = never
  sky: true,            // show the real weather in homeCity behind every page (sky.js)
  raindrops: 8,         // how many fall while it rains outside. 12 is the most the frame should have
  snowflakes: 8,        // how many fall while it snows outside, or when he is asked to make it snow
  flakes: 10,           // snowflakes or raindrops in the animations. Fewer is easier on the frame
  voice: "asteria",     // who reads the answers, until one is picked on the phone
  voices: {             // the same names are in voice-backend/src/voices.js. fx = an effect from voice-fx.js
    women: {
      pandora: "British, calm and breathy", theia: "Australian, expressive", amalthea: "Filipino, young and cheerful", janus: "Southern, smooth",
      helena: "Raspy and friendly", delia: "Young, casual and breathy", cora: "Melodic and caring", aurora: "Cheerful and lively",
      phoebe: "Warm and lively", cordelia: "Young and warm", juno: "Melodic and breathy", harmonia: "Calm and confident",
      vesta: "Expressive and patient", iris: "Young and cheerful",
      asteria: "American", luna: "American", stella: "American", hera: "American", athena: "British"
    },
    men: {
      draco: "British, warm and deep", hyperion: "Australian, warm", apollo: "Casual and confident", aries: "Warm and lively",
      jupiter: "Deep and expressive", hermes: "Expressive", pluto: "Deep and calm", atlas: "Older and upbeat",
      mars: "Smooth and deep", odysseus: "Calm and smooth",
      orion: "American", arcas: "American", perseus: "American", orpheus: "American", zeus: "American", helios: "British", angus: "Irish"
    },
    others: {
      bolt: ["Robot, male", "robot"], nova: ["Android, female", "android"], titan: ["Giant, male", "giant"], pip: ["Tiny and squeaky, female", "tiny"],
      zorp: ["Alien, male", "alien"], dusty: ["Old radio, male", "radio"], wisp: ["Ghost, female", "ghost"], swarm: ["Many at once, female", "swarm"]
    }
  },
  voiceUrl: "https://frame-voice.sammyjparsons.workers.dev"  // the voice assistant (voice-backend). Empty = off
};
