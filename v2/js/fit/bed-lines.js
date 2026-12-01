/**
 * Bed lines and pre-builds.
 * A recommendation is per zone. A pre-build has one comfort feel and one
 * support feel for a whole side. These helpers connect the two and decide
 * which product line a bed belongs to.
 *
 * The three models (Patrick 2026-11-29, labels 2026-11-30):
 * Line 1 Fit, "zoned comfort": comfort by zone over one support sheet across the whole bed. Ordered online.
 * Line 2 Tailored, "zoned support": support by zone under one comfort sheet across the whole bed. Built in store.
 * Line 3 Bespoke, "fully zoned": comfort and support both by zone. Built in store.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "./constants.js";

const allSame = values => values.every(value => value === values[0]);

/** Product line (1, 2 or 3) for one side of the bed. */
export function lineForSide(side) {
  if (allSame(side.support)) return 1;
  return allSame(side.comfort) ? 2 : 3;
}

/** A bed needs the highest line that either of its sides needs. */
export function lineForBed(sides) {
  return Math.max(...sides.map(lineForSide));
}

/** The layer a model makes in one piece per side: Fit's support, Tailored's comfort. Bespoke zones both. */
export const wholeLayer = lineId => ({ 1: "support", 2: "comfort" })[lineId] || null;

/** Middle value of a list of feels, on that feel's soft-to-firm scale. */
export function typicalLevel(values, scale) {
  const ranks = values.map(value => scale.indexOf(value)).sort((a, b) => a - b);
  return scale[ranks[Math.floor(ranks.length / 2)]];
}

/** Pre-builds store ids ("plush", "XF"); the engine uses names ("Plush", "Extra Firm"). */
const COMFORT_BY_ID = { plush: "Plush", medium: "Medium", firm: "Firm" };
const SUPPORT_BY_ID = { M: "Medium", F: "Firm", XF: "Extra Firm" };

/**
 * Closest pre-build to a per-zone recommendation, for the order-online path.
 * @param side      { comfort: [3 feels], support: [3 feels] }
 * @param prebuilds list from data/beds.json: [{ id, contour, support, ... }]
 */
export function closestPrebuild(side, prebuilds) {
  const comfort = COMFORT_LEVELS.indexOf(typicalLevel(side.comfort, COMFORT_LEVELS));
  const support = SUPPORT_LEVELS.indexOf(typicalLevel(side.support, SUPPORT_LEVELS));
  let best = null, bestDistance = Infinity;
  for (const prebuild of prebuilds) {
    const distance = Math.abs(COMFORT_LEVELS.indexOf(COMFORT_BY_ID[prebuild.contour]) - comfort)
                   + Math.abs(SUPPORT_LEVELS.indexOf(SUPPORT_BY_ID[prebuild.support]) - support);
    if (distance < bestDistance) { best = prebuild; bestDistance = distance; }
  }
  return best;
}

/**
 * How many of a side's six blocks (three comfort, three support) a pre-build
 * would change. Used to say honestly how far the ready-made bed is from the custom one.
 */
export function blocksDifferent(side, prebuild) {
  const comfort = side.comfort.filter(feel => feel !== COMFORT_BY_ID[prebuild.contour]).length;
  const support = side.support.filter(feel => feel !== SUPPORT_BY_ID[prebuild.support]).length;
  return comfort + support;
}
