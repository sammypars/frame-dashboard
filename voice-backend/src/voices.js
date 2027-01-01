/* Every voice the phone can pick. The names and descriptions people see are in config.js on the dashboard:
   add or remove a voice in both (npm test checks that they match).
   two = made by the newer speech model, which costs twice as much of the free daily allowance.
   as + fx = not human: the frame changes how another voice sounds, with an effect from voice-fx.js. */
const two = { two: true };
export const VOICES = {
  asteria: {}, luna: {}, stella: {}, hera: {}, athena: {}, orion: {}, arcas: {}, perseus: {}, orpheus: {}, zeus: {}, helios: {}, angus: {},
  pandora: two, theia: two, amalthea: two, janus: two, helena: two, delia: two, cora: two, aurora: two,
  phoebe: two, cordelia: two, juno: two, harmonia: two, vesta: two, iris: two, mars: two, odysseus: two,
  draco: two, hyperion: two, apollo: two, aries: two, jupiter: two, hermes: two, pluto: two, atlas: two,
  bolt: { as: "orion", fx: "robot" }, nova: { as: "athena", fx: "android" }, titan: { as: "zeus", fx: "giant" }, pip: { as: "stella", fx: "tiny" },
  zorp: { as: "arcas", fx: "alien" }, dusty: { as: "perseus", fx: "radio" }, wisp: { as: "luna", fx: "ghost" }, swarm: { as: "hera", fx: "swarm" }
};
export const known = (v) => typeof v === "string" && Object.hasOwn(VOICES, v);
