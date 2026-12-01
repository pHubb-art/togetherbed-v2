/**
 * Turns the flow's answers into a finished bed: both sides, the product line
 * and the closest pre-build for each side.
 */
import { sleeperFromQuickAnswers } from "../fit/quick-path.js";
import { recommend } from "../fit/recommend.js";
import { zoneSinks } from "../fit/pressure.js";
import { bestPillow } from "../fit/pillow.js";
import { alignment } from "../fit/alignment.js";
import { lineForBed, closestPrebuild, wholeLayer, typicalLevel } from "../fit/bed-lines.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { profileSide, engineAnswers, characterFor } from "./fit-profile.js";
import { isSolo } from "./flow.js";

/** True for answers from the body-type questions (height, shape, positions), not the first prototype's three. */
const bodyTypeAnswers = answers => Boolean(answers && (answers.height || answers.weight || answers.sits || answers.usual));

/** Quick answers plus any height and weight the sleeper gave on the tuning screen. */
function sleeperFor(answers, body) {
  const sleeper = sleeperFromQuickAnswers(answers);
  if (body?.height) sleeper.height = body.height;
  if (body?.weight) sleeper.weight = body.weight;
  return sleeper;
}

/** A picked model makes one layer in one piece per side: that layer takes the side's typical level in every zone. */
function asModel(levels, lineId) {
  const layer = wholeLayer(lineId);
  if (!layer) return levels;
  const level = typicalLevel(levels[layer], layer === "comfort" ? COMFORT_LEVELS : SUPPORT_LEVELS);
  return { ...levels, [layer]: [level, level, level] };
}

/** The line picked on the "bed" screen (or sent from a bed page), or null to let the answers choose. */
export const pickedLine = (flow, bedData) => bedData.lines.find(line => line.name.toLowerCase() === flow.model?.bed) || null;

/**
 * One side of the bed.
 * @param tuned  hand-picked { comfort, support }, or null to use the suggestion
 */
function buildSide(answers, body, tuned, prebuilds, bodies, lineId) {
  const profile = bodies && bodyTypeAnswers(answers) ? profileSide(bodies, answers) : null;
  const sleeper = profile
    ? sleeperFor({ ...engineAnswers(answers, profile), kind: answers.figure === "m" ? "male" : answers.figure === "w" ? "female" : "neutral" },
        { height: answers.height || profile.body.height, weight: answers.weight || profile.body.weight })
    : sleeperFor(answers, body);
  const suggested = profile ? { comfort: profile.comfort, support: profile.support, pillow: profile.pillow } : recommend(sleeper);
  const levels = asModel(tuned
    ? { comfort: tuned.comfort, support: tuned.support, pillow: bestPillow(sleeper, zoneSinks(sleeper, tuned)) }
    : suggested, lineId);
  const fit = alignment(sleeper, zoneSinks(sleeper, levels), null, levels.pillow);
  return {
    ...levels,
    alignment: fit.label,
    alignmentRank: fit.rank,     // 0 is best
    hint: fit.hint,
    isTuned: Boolean(tuned),
    sleeper: { height: sleeper.height, weight: sleeper.weight },
    profile: profile && { type: profile.body.type, bodyId: profile.body.id, body: { height: profile.body.height, weight: profile.body.weight }, character: characterFor(profile.body, answers.figure), pose: profile.pose, combination: profile.combination, allergies: profile.allergies },
    prebuild: closestPrebuild(levels, prebuilds)
  };
}

/**
 * @param flow     the Sleep Fit flow (see flow.js)
 * @param bedData  contents of data/beds.json
 * @returns { sides: [left, right], line, answersLine, picked, sameBothSides }
 *   line is the bed being built: the picked one, or the one the answers point to. answersLine is always the latter.
 */
export function buildBed(flow, bedData) {
  const answers = flow.skipped ? [{}, {}] : flow.answers;
  const body = flow.body || [null, null], tuned = flow.tuned || [null, null];
  const picked = pickedLine(flow, bedData);
  const side = (index, lineId) => buildSide(answers[index], body[index], tuned[index], bedData.prebuilds, bedData.bodies, lineId);
  const pair = lineId => { const first = side(0, lineId); return [first, isSolo(flow) ? first : side(1, lineId)]; };
  const free = pair(null), sides = picked ? pair(picked.id) : free;
  const answersLine = bedData.lines.find(line => line.id === lineForBed(free));
  const sameBothSides = JSON.stringify([sides[0].comfort, sides[0].support]) === JSON.stringify([sides[1].comfort, sides[1].support]);
  return { sides, line: picked || answersLine, answersLine, picked: Boolean(picked), sameBothSides };
}
