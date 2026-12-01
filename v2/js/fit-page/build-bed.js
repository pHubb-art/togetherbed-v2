/**
 * Turns the flow's answers into a finished bed: both sides, the product line
 * and the closest pre-build for each side.
 */
import { sleeperFromQuickAnswers } from "../fit/quick-path.js";
import { recommend } from "../fit/recommend.js";
import { zoneSinks } from "../fit/pressure.js";
import { bestPillow } from "../fit/pillow.js";
import { alignment } from "../fit/alignment.js";
import { lineForBed, closestPrebuild } from "../fit/bed-lines.js";
import { fitToModel } from "../fit/model-fit.js";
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

/** The line picked on the "bed" screen (or sent from a bed page), or null to let the answers choose. */
export const pickedLine = (flow, bedData) => bedData.lines.find(line => line.name.toLowerCase() === flow.model?.bed) || null;

/**
 * One side of the bed.
 * @param tuned   hand-picked { comfort, support }, or null to use the suggestion
 * @param fitted  { comfort, support } after the model's shared sheets are worked out (js/fit/model-fit.js),
 *                or null for the side as its own fully zoned bed
 */
function buildSide(answers, body, tuned, prebuilds, bodies, fitted) {
  const profile = bodies && bodyTypeAnswers(answers) ? profileSide(bodies, answers) : null;
  const sleeper = profile
    ? sleeperFor({ ...engineAnswers(answers, profile), kind: answers.figure === "m" ? "male" : answers.figure === "w" ? "female" : "neutral" },
        { height: answers.height || profile.body.height, weight: answers.weight || profile.body.weight })
    : sleeperFor(answers, body);
  const suggested = profile ? { comfort: profile.comfort, support: profile.support, pillow: profile.pillow } : recommend(sleeper);
  const own = tuned ? { comfort: tuned.comfort, support: tuned.support } : { comfort: suggested.comfort, support: suggested.support };
  const now = fitted || own;
  const levels = { ...now, pillow: tuned ? bestPillow(sleeper, zoneSinks(sleeper, now)) : suggested.pillow };
  const fit = alignment(sleeper, zoneSinks(sleeper, levels), null, levels.pillow);
  return {
    ...levels,
    alignment: fit.label,
    alignmentRank: fit.rank,     // 0 is best
    hint: fit.hint,
    own,                         // this sleeper's own zone-by-zone levels, before any shared sheet
    isTuned: Boolean(tuned),
    sleeper: { height: sleeper.height, weight: sleeper.weight },
    profile: profile && { type: profile.body.type, bodyId: profile.body.id, body: { height: profile.body.height, weight: profile.body.weight }, character: characterFor(profile.body, answers.figure), pose: profile.pose, combination: profile.combination, allergies: profile.allergies },
    prebuild: closestPrebuild(levels, prebuilds)
  };
}

/**
 * @param flow     the Sleep Fit flow (see flow.js)
 * @param bedData  contents of data/beds.json
 * @returns { sides: [left, right], line, answersLine, picked, sameBothSides, shared }
 *   line is the bed being built: the picked one, or the one the answers point to. answersLine is always the latter.
 *   shared says what each one-sheet layer of this model came to and how (see fitToModel); empty on Bespoke.
 *
 * Every sleeper is first worked out as their own fully zoned bed. A picked model then decides which layers
 * are one sheet for the whole bed; those take the weighted middle of everyone on it. A sheet chosen by hand
 * (flow.shared) wins over the worked-out one.
 */
export function buildBed(flow, bedData) {
  const answers = flow.skipped ? [{}, {}] : flow.answers;
  const body = flow.body || [null, null], tuned = flow.tuned || [null, null];
  const picked = pickedLine(flow, bedData), solo = isSolo(flow);
  const side = (index, fitted) => buildSide(answers[index], body[index], tuned[index], bedData.prebuilds, bedData.bodies, fitted);
  const both = list => (solo ? [list[0], list[0]] : list);
  const people = solo ? [side(0, null)] : [side(0, null), side(1, null)];
  const free = both(people);
  const answersLine = bedData.lines.find(line => line.id === lineForBed(free));
  // The bed being built is always a real one: whichever model it is, its one-sheet layers are worked out for it.
  const line = picked || answersLine;
  const model = fitToModel(people.map(each => ({ comfort: each.comfort, support: each.support, weight: each.sleeper.weight })), line.id, flow.shared);
  const shared = model.shared, byHand = Object.values(shared).some(each => each.byHand);
  const sides = both(people.map((each, index) => ({ ...side(index, model.sides[index]), isTuned: each.isTuned || byHand })));
  const sameBothSides = JSON.stringify([sides[0].comfort, sides[0].support]) === JSON.stringify([sides[1].comfort, sides[1].support]);
  return { sides, line, answersLine, picked: Boolean(picked), sameBothSides, shared };
}
