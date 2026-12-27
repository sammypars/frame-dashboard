/* Mogul's mood depends on how often he is asked things. The same rules are in mogul.js on the dashboard,
   which sets how he looks. Change both. */
const MOOD = { many: 6, within: 15 * 6e4, alone: 24 * 36e5 };
/* asks = times of earlier questions, oldest first */
export function moodOf(asks, now = Date.now()) {
  if (asks.filter((t) => now - t < MOOD.within).length + 1 >= MOOD.many) return "annoyed";
  return asks.length && now - asks[asks.length - 1] > MOOD.alone ? "mad" : "";
}
export const FEELING = {
  annoyed: "Your mood: you have been asked a lot of questions in the last few minutes, and you are playfully annoyed. Let it show in a few words, but still answer fully and correctly.",
  mad: "Your mood: nobody has asked you anything for over a day, and you are playfully offended. Mention it once, in a few words, then let it go. Still answer fully and correctly."
};
