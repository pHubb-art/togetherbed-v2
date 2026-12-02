/**
 * Care points: where a sleeper says they feel pressure or pain, and what our builders change for it.
 *
 * These are build recommendations from the people who build the beds. They are not medical advice, and
 * the screen says so. They adjust the bed the body type already gave: support still comes from the body,
 * comfort is still the sleeper's to choose afterwards.
 *
 * Each rule says what it does to one side, zone by zone (0 shoulders, 1 hips, 2 legs):
 *   comfort  steps to move that zone's comfort block (-1 = one step softer)
 *   support  steps to move that zone's coil block (+1 = one step firmer)
 *   floor    the softest that zone's comfort may end up (so a sore lower back never ends on a plush hip block)
 *   ceiling  the firmest that zone's comfort may end up
 *   foam     per zone, the foam our builders reach for first in that zone, shown as a suggestion and never forced
 *            (Patrick 2026-12-02: care advice is zone by zone, never a whole-bed switch)
 *   pillow   true when the pillow matters as much as the bed
 *
 * FIRST DRAFT (2026-12-02), written from general bed-building practice so the screens have something real to
 * show. Every number here is for the team's experts to confirm or change: this table is the only place to do it.
 * The same rules are rows CARE-01 to CARE-06 in the Sleep Fit rule table.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "./constants.js";

export const CARE_RULES = {
  shoulders: { id: "CARE-01", comfort: [-1, 0, 0], foam: ["memory", null, null] },                                  // pressure at the shoulder
  hips:      { id: "CARE-02", comfort: [0, -1, 0], foam: [null, "memory", null] },                                  // pressure at the hip
  back:      { id: "CARE-03", support: [0, 1, 0], floor: [null, "Medium", null] },                    // lower back pain
  neck:      { id: "CARE-04", ceiling: ["Medium", null, null], pillow: true },                        // neck pain
  joints:    { id: "CARE-05", comfort: [-1, -1, -1], foam: ["memory", "memory", "memory"] },                                // arthritis, sore joints all over
  legs:      { id: "CARE-06", comfort: [0, 0, -1] },                                                  // knees and legs
  injury:    { id: "CARE-07", flag: true }                                                            // a past injury or surgery: no automatic change,
};                                                                                                    // the bed is checked with a person (store or chat)
export const CARE_POINTS = Object.keys(CARE_RULES);

/** Only the care points we know, in table order, without doubles. */
export const knownCare = care => CARE_POINTS.filter(point => (care || []).includes(point));

const clamp = (value, top) => Math.max(0, Math.min(top, value));

/**
 * One side's levels after the care points are applied.
 * @param levels { comfort: [3 levels], support: [3 levels] }
 * @param care   list of care points, for example ["shoulders", "back"]
 * @returns { comfort, support, changed: [[points that changed zone 0], [zone 1], [zone 2]], foams: [zone 0, 1, 2], pillow, flag }
 *
 * Steps add up first (sore hips and sore joints together are still at most the softest block), then the
 * floors and ceilings are applied, so a floor always wins over a "softer" step.
 */
export function applyCare(levels, care) {
  const points = knownCare(care);
  const comfort = levels.comfort.map(level => COMFORT_LEVELS.indexOf(level));
  const support = levels.support.map(level => SUPPORT_LEVELS.indexOf(level));
  const before = [comfort.join(), support.join()];
  const changed = [[], [], []];
  for (const point of points) {
    const rule = CARE_RULES[point];
    for (let zone = 0; zone < 3; zone++) {
      const c = clamp(comfort[zone] + (rule.comfort?.[zone] || 0), 2), s = clamp(support[zone] + (rule.support?.[zone] || 0), 2);
      if (c !== comfort[zone] || s !== support[zone]) changed[zone].push(point);
      comfort[zone] = c; support[zone] = s;
    }
  }
  for (const point of points) {
    const rule = CARE_RULES[point];
    for (let zone = 0; zone < 3; zone++) {
      const floor = COMFORT_LEVELS.indexOf(rule.floor?.[zone]), ceiling = COMFORT_LEVELS.indexOf(rule.ceiling?.[zone]);
      const c = Math.min(ceiling >= 0 ? ceiling : 2, Math.max(floor >= 0 ? floor : 0, comfort[zone]));
      if (c !== comfort[zone] && !changed[zone].includes(point)) changed[zone].push(point);
      comfort[zone] = c;
    }
  }
  const foams = [0, 1, 2].map(zone => points.map(point => CARE_RULES[point].foam?.[zone]).find(Boolean) || null);
  return {
    comfort: comfort.map(index => COMFORT_LEVELS[index]), support: support.map(index => SUPPORT_LEVELS[index]),
    changed: before[0] === comfort.join() && before[1] === support.join() ? [[], [], []] : changed,
    foams, pillow: points.some(point => CARE_RULES[point].pillow), flag: points.some(point => CARE_RULES[point].flag), points
  };
}
