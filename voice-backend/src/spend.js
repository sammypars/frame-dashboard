/* What each request to Claude cost, worked out from the sizes Claude reports, for the small counter on the frame.
   Dollars for a million tokens, from https://platform.claude.com/docs/en/about-claude/pricing (checked 2027-01-01):
   new words, words kept for an hour, words kept before, words written. Searches are $10 for 1,000. */
const PRICES = { "claude-haiku-5-5": [.1, .2, .01, .5], "claude-sonnet-5-6": [2, 4, .1, 10], "claude-opus-5-6": [4, 8, .2, 20] };
const row = (model) => PRICES[Object.keys(PRICES).find((k) => String(model).startsWith(k))]; /* a date can follow the name */
export const priced = (model) => !!row(model);
export function cost(model, u) {
  /* a model that isn't listed is counted as the dearest one, so the counter never looks too low */
  const [fresh, kept, known, wrote] = row(model) || PRICES["claude-opus-5-6"];
  const i = u?.input_tokens || 0, k = u?.cache_creation_input_tokens || 0, r = u?.cache_read_input_tokens || 0;
  const long = String(model).startsWith("claude-haiku-5-5") && i + k + r > 100_000 ? 5 : 1; /* Haiku costs five times as much for very long requests */
  return long * (i * fresh + k * kept + r * known + (u?.output_tokens || 0) * wrote) / 1e6 + (u?.server_tool_use?.web_search_requests || 0) * .01;
}
/* adds to today's and this month's totals, and starts them over when the day or month is new. day = 2027-01-31 */
export function add(old, day, dollars = 0) {
  return { day, today: (old?.day === day ? old.today : 0) + dollars, month: (old?.day?.slice(0, 7) === day.slice(0, 7) ? old.month : 0) + dollars };
}
