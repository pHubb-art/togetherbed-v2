/**
 * Turns the flow's answers into a finished bed: both sides, the product line
 * and the closest pre-build for each side.
 */
import { sleeperFromQuickAnswers } from "../fit/quick-path.js";
import { recommend } from "../fit/recommend.js";
import { zoneSinks } from "../fit/pressure.js";
import { bestPillow } from "../fit/pillow.js";
import { alignment } from "../fit/alignment.js";
import { closestPrebuild } from "../fit/bed-lines.js";
import { suggestedBed } from "./foams.js";
import { profileSide, engineAnswers, characterFor } from "./fit-profile.js";
import { isSolo } from "./flow.js";

/** True for answers from the body-type questions (height, shape, positions), not the first prototype's three. */
const bodyTypeAnswers = answers => Boolean(answers && (answers.height || answers.weight || answers.sits || answers.usual || answers.shape));

/** Quick answers plus any height and weight the sleeper gave on the tuning screen. */
function sleeperFor(answers, body) {
  const sleeper = sleeperFromQuickAnswers(answers);
  if (body?.height) sleeper.height = body.height;
  if (body?.weight) sleeper.weight = body.weight;
  return sleeper;
}

/** The line picked on the "bed" screen (or sent from a bed page), or null to let the answers choose. */
export const pickedLine = (flow, bedData) => bedData.lines.find(line => line.slug === flow.model?.bed) || null;

/**
 * One side of the bed.
 * @param tuned   hand-picked { comfort, support }, or null to use the suggestion
 */
function buildSide(answers, body, tuned, prebuilds, bodies) {
  const profile = bodies && bodyTypeAnswers(answers) ? profileSide(bodies, answers) : null;
  const sleeper = profile
    ? sleeperFor({ ...engineAnswers(answers, profile), kind: answers.figure === "m" ? "male" : answers.figure === "w" ? "female" : "neutral" },
        { height: answers.height || profile.body.height, weight: answers.weight || profile.body.weight })
    : sleeperFor(answers, body);
  const suggested = profile ? { comfort: profile.comfort, support: profile.support, pillow: profile.pillow } : recommend(sleeper);
  const own = tuned ? { comfort: tuned.comfort, support: tuned.support } : { comfort: suggested.comfort, support: suggested.support };
  const levels = { ...own, pillow: tuned ? bestPillow(sleeper, zoneSinks(sleeper, own)) : suggested.pillow };
  const fit = alignment(sleeper, zoneSinks(sleeper, levels), null, levels.pillow);
  return {
    ...levels,
    alignment: fit.label,
    alignmentRank: fit.rank,     // 0 is best
    hint: fit.hint,
    own,                         // this sleeper's zone-by-zone levels
    isTuned: Boolean(tuned),
    sleeper: { height: sleeper.height, weight: sleeper.weight },
    profile: profile && { type: profile.body.type, bodyId: profile.body.id, body: { height: profile.body.height, weight: profile.body.weight }, character: characterFor(profile.body, answers.figure), pose: profile.pose, combination: profile.combination, split: profile.split, supportMoved: profile.supportMoved, flipped: profile.flipped, height: answers.height || profile.body.height, weight: answers.weight || profile.body.weight, sits: answers.sits || null, allergies: profile.allergies, care: profile.care },
    prebuild: closestPrebuild(levels, prebuilds)
  };
}

/**
 * @param flow     the Sleep Fit flow (see flow.js)
 * @param bedData  contents of data/beds.json
 * @returns { sides: [left, right], line, answersLine, why, picked, sameBothSides }
 *   line is the bed being built: the picked one, or the one the answers point to. answersLine is always the
 *   latter, and why is the reason for it (a key into the copy, see suggestedBed in foams.js).
 *
 * All three beds are built the same way (six coil blocks, six comfort blocks, one top), so the bed never
 * changes a level: it sets the top and the foam the comfort blocks start in.
 */
export function buildBed(flow, bedData) {
  const answers = flow.skipped ? [{}, {}] : flow.answers;
  const body = flow.body || [null, null], tuned = flow.tuned || [null, null];
  const picked = pickedLine(flow, bedData), solo = isSolo(flow);
  const side = index => buildSide(answers[index], body[index], tuned[index], bedData.prebuilds, bedData.bodies);
  const sides = solo ? [side(0), side(0)] : [side(0), side(1)];
  const suggested = suggestedBed({ ...flow, answers });
  const answersLine = bedData.lines.find(line => line.id === suggested.line);
  const sameBothSides = JSON.stringify([sides[0].comfort, sides[0].support]) === JSON.stringify([sides[1].comfort, sides[1].support]);
  return { sides, line: picked || answersLine, answersLine, why: suggested.reason, picked: Boolean(picked), sameBothSides };
}
