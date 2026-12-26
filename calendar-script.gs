/* Sends your Google Calendar to the frame. Paste this into a new project at script.google.com.
   Setup steps are in README.md. It can only read events; it never changes your calendar. */

// Calendars that are all homework. Run listCalendars to see the exact names.
const HOMEWORK_CALENDARS = [];
// Calendars to leave off the frame.
const SKIP_CALENDARS = ["Birthdays"];

const ZONE = "America/Los_Angeles";

function isHomework(calendar, title) {
  if (HOMEWORK_CALENDARS.indexOf(calendar) >= 0) return true;
  if (/homework|assignment|canvas|classroom|schoology/i.test(calendar)) return true;
  if (/^(assignment|quiz|question)\s*:/i.test(title)) return true;  // Google Classroom
  return /\[[^\]]+\]\s*$/.test(title);                              // Canvas: "Essay [English 11]"
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const key = PropertiesService.getScriptProperties().getProperty("KEY");
  if (!key || p.key !== key) return reply({ error: "Wrong or missing key in the calendar link" });
  const good = /^\d{4}-\d{2}-\d{2}$/;
  if (!good.test(p.from) || !good.test(p.to)) return reply({ error: "Missing dates" });
  const from = Utilities.parseDate(p.from, ZONE, "yyyy-MM-dd"), to = Utilities.parseDate(p.to, ZONE, "yyyy-MM-dd");
  if (to - from > 100 * 864e5) return reply({ error: "Too many days" });
  const events = [], seen = {};
  CalendarApp.getAllCalendars().forEach(function (cal) {
    const name = cal.getName();
    if (cal.isHidden() || !cal.isSelected() || SKIP_CALENDARS.indexOf(name) >= 0) return;
    cal.getEvents(from, to).forEach(function (ev) {
      if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return;
      const allDay = ev.isAllDayEvent(), raw = ev.getTitle() || "Busy", hw = isHomework(name, raw);
      const f = allDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm";
      const item = {
        s: Utilities.formatDate(allDay ? ev.getAllDayStartDate() : ev.getStartTime(), allDay ? Session.getScriptTimeZone() : ZONE, f),
        e: Utilities.formatDate(allDay ? ev.getAllDayEndDate() : ev.getEndTime(), allDay ? Session.getScriptTimeZone() : ZONE, f),
        t: raw, c: name
      };
      if (allDay) item.a = 1;
      if (hw) {
        const m = raw.match(/\[([^\]]+)\]\s*$/);
        item.h = 1;
        item.k = m ? m[1] : (/homework|assignment|canvas|calendar|schoology/i.test(name) ? "" : name);
        item.t = raw.replace(/\s*\[[^\]]+\]\s*$/, "").replace(/^(assignment|quiz|question)\s*:\s*/i, "") || raw;
      }
      const id = item.t + item.s + item.e;
      if (!seen[id]) { seen[id] = 1; events.push(item); }
    });
  });
  return reply({ events: events });
}

function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Run this once after you deploy. It makes a secret key and prints the last part of your link. */
function makeKey() {
  const s = PropertiesService.getScriptProperties();
  if (!s.getProperty("KEY")) s.setProperty("KEY", (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  console.log("Add this to the end of your web app URL:\n?key=" + s.getProperty("KEY"));
}

/* Run this if the link ever gets out. The old link stops working. */
function newKey() { PropertiesService.getScriptProperties().deleteProperty("KEY"); makeKey(); }

function listCalendars() {
  CalendarApp.getAllCalendars().forEach(function (c) { console.log((c.isSelected() ? "shown   " : "hidden  ") + c.getName()); });
}
