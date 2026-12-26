/* Things you might want to change. Nothing private goes in this file: the page is public. */
const CONFIG = {
  tz: "America/Los_Angeles",
  homeCity: "eugene",   // Home always shows this one; Weather starts on it
  cities: {
    eugene: { name: "Eugene", lat: 44.0521, lon: -123.0868 },
    bend: { name: "Bend", lat: 44.0582, lon: -121.3153 },
    lowell: { name: "Lowell", lat: 43.9185, lon: -122.7834 }
  },
  /* Snow reports, collected every hour by the ski weather site */
  skiData: "https://sammypars.github.io/Mt.Bachelor-weather-tracker/data/",
  mountains: {
    bachelor: {
      name: "Mt. Bachelor", lat: 43.9792, lon: -121.6886, file: "mtbachelor.json",
      elev: [["Summit", 9065], ["Pine Marten", 7800], ["Base", 6300]],
      /* yt = live YouTube video id, mtn = photo id on the resort's camera service,
         night = lit up after dark, so keep it live. New ids: youtube.com/@mtbachelor/streams */
      cams: [
        { name: "Snow stake", where: "West Village, 6,300 ft", yt: "ORlXPRywWd4", mtn: 14, night: true },
        { name: "Pine Marten Lodge", where: "Mid-mountain, 7,800 ft", yt: "lyN2JG7zowo", mtn: 9 },
        { name: "Cloudchaser", where: "Top of the lift", yt: "gAftCYziGW4" },
        { name: "Sunrise", where: "Top of the lift", yt: "qWKldmEMpbo" },
        { name: "West Village", where: "Base area, 6,300 ft", yt: "jLeTcNuyjVc", mtn: 13 }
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
  photoMinutes: 5,      // how often webcam photos refresh
  weatherMinutes: 15,
  calendarMinutes: 5,
  homeAfterMinutes: 5   // goes back to Home when nobody has touched it
};
