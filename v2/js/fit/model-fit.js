/**
 * One recommendation, three beds.
 *
 * Sleep Fit recommends on the fully zoned bed (Bespoke, "6.6.6"): for each sleeper, a comfort level and a
 * support level in each of three zones. That table (data/fit-presets.json) is the only place recommendations
 * live. Fit and Tailored are worked out from it here, every time, so a change to the table changes all three beds.
 *
 * What each bed is made of, bottom up (Patrick, 2026-12-01):
 *   Fit       support ONE sheet for the whole bed   comfort six blocks (three per side)   top one sheet
 *   Tailored  support six blocks (three per side)   comfort ONE sheet for the whole bed   top one sheet
 *   Bespoke   support six blocks                    comfort six blocks                    top six blocks
 *
 * A zoned layer keeps each sleeper's own recommendation, block for block.
 * A sheet is shared, so it gets one level: the weighted middle of everything it lies over or under.
 *
 *   1. Each sleeper's three zones become one number. Levels count 0, 1, 2 from softest to firmest, and each
 *      zone counts by ZONE_WEIGHT (the hips carry the most weight, so they count the most for support).
 *   2. Two sleepers become one number. For support each person counts by their body weight, because support
 *      follows weight and the heavier body loads the coils more. For comfort each person counts the same,
 *      because comfort is preference.
 *   3. The number is rounded to the nearest level. Exactly half way goes firmer for support (too soft is the
 *      risk: a body can sag out of line) and softer for comfort (too firm on top is the risk: pressure).
 *
 * One sleeper on their own skips step 2. Pure logic with no page code, so it can be tested on its own.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "./constants.js";

/** Which layers are one shared sheet ("sheet") and which are blocks by zone ("zones"), per model id. */
export const MODEL_LAYERS = {
  1: { support: "sheet", comfort: "zones", top: "sheet" },
  2: { support: "zones", comfort: "sheet", top: "sheet" },
  3: { support: "zones", comfort: "zones", top: "zones" }
};
export const layersOf = lineId => MODEL_LAYERS[lineId] || MODEL_LAYERS[3];

/** How much each zone counts when three zones become one sheet: shoulders, hips, legs. Each row adds up to 1. */
export const ZONE_WEIGHT = {
  support: [0.25, 0.5, 0.25],
  comfort: [0.4, 0.4, 0.2]
};

const SCALE = { support: SUPPORT_LEVELS, comfort: COMFORT_LEVELS };
const HALF_WAY_GOES = { support: "firmer", comfort: "softer" };
const DEFAULT_WEIGHT = 170;   // pounds, when a sleeper's weight is not known

/** One sleeper's three zones as one number on the layer's scale (0 softest). */
export function sideScore(levels, layer) {
  return levels.reduce((sum, level, zone) => sum + Math.max(0, SCALE[layer].indexOf(level)) * ZONE_WEIGHT[layer][zone], 0);
}

/** A score rounded to a level; exactly half way follows HALF_WAY_GOES. */
function levelAt(score, layer) {
  const floor = Math.floor(score + 1e-9), part = score - floor;
  const half = Math.abs(part - 0.5) < 1e-6;
  const index = half ? floor + (HALF_WAY_GOES[layer] === "firmer" ? 1 : 0) : Math.round(score);
  return SCALE[layer][Math.max(0, Math.min(SCALE[layer].length - 1, index))];
}

/**
 * The one level a shared sheet gets.
 * @param sleepers [{ levels: [3 level names], weight: pounds }]  one entry per person on the bed
 * @param layer    "support" or "comfort"
 * @returns { level, score, each: [each person's own one-sheet level], share: [how much each person counted, 0 to 1] }
 */
export function sharedLevel(sleepers, layer) {
  const scores = sleepers.map(sleeper => sideScore(sleeper.levels, layer));
  const counts = sleepers.map(sleeper => (layer === "support" ? sleeper.weight || DEFAULT_WEIGHT : 1));
  const total = counts.reduce((sum, each) => sum + each, 0);
  const score = scores.reduce((sum, each, index) => sum + each * counts[index], 0) / total;
  return { level: levelAt(score, layer), score, each: scores.map(each => levelAt(each, layer)), share: counts.map(each => each / total) };
}

/**
 * The fully zoned recommendation, made to fit a model.
 * @param sides   [{ comfort: [3], support: [3], weight }]  one per sleeper (one entry for a sleeper on their own)
 * @param lineId  1 Fit, 2 Tailored, 3 Bespoke
 * @param chosen  { support, comfort }  a shared sheet picked by hand wins over the worked-out one
 * @returns { sides: [{ comfort: [3], support: [3] }], shared: { support?, comfort? } }
 *          shared.<layer> is sharedLevel()'s answer plus `recommended` (the worked-out level) and `byHand`.
 */
export function fitToModel(sides, lineId, chosen = {}) {
  const layers = layersOf(lineId), shared = {};
  for (const layer of ["support", "comfort"]) {
    if (layers[layer] !== "sheet") continue;
    const worked = sharedLevel(sides.map(side => ({ levels: side[layer], weight: side.weight })), layer);
    const byHand = SCALE[layer].includes(chosen?.[layer]) && chosen[layer] !== worked.level;
    shared[layer] = { ...worked, recommended: worked.level, level: byHand ? chosen[layer] : worked.level, byHand };
  }
  const fitted = sides.map(side => ({
    comfort: shared.comfort ? [0, 1, 2].map(() => shared.comfort.level) : [...side.comfort],
    support: shared.support ? [0, 1, 2].map(() => shared.support.level) : [...side.support]
  }));
  return { sides: fitted, shared };
}
