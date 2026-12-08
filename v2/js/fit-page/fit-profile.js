/**
 * Sleep Fit, the body-type way: a sleeper's answers find the closest of the thirteen body types,
 * and that body type's settled builds (data/fit-presets.json) give the bed, zone by zone.
 *
 *   Body:      where the weight sits comes first, then weight, then height: together they pick the body type
 *              (and its character). The sleeper can also flip to another body type themselves (answers.shape);
 *              their height and weight stay their own (Patrick, 2026-12-08).
 *   Support:   follows the sleeper's real weight. When their weight sits in another support band than the
 *              character's (under 135 lb, 135 to 205, over 205), the support moves with their weight.
 *   Positions: the share of the night spent in each position (answers.split, in percent) weights the blend.
 *              Without a split, the usual position counts fully and any other counts half.
 *              "If you could pick only one" (answers.one) settles a tie for the main position.
 *   Feel:      softer or firmer moves the top layer one step. Support stays with the body:
 *              support follows weight, comfort is preference.
 *   Care:      where they feel pressure or pain. Our builders' rules (js/fit/care.js) then soften or firm
 *              up single zones. Recommendations from the people who build the beds, not medical advice.
 *   Allergies: latex or wool are noted and kept off that side.
 *
 * Pure logic with no page code, so it can be tested on its own.
 * The presets are Patrick's own tune-up answers for now (2026-11-29); swap the JSON when the team's are settled.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { applyCare } from "../fit/care.js";

const POSES = ["side", "back", "stomach"];

/** How far one body is from the answers. A missing answer simply doesn't count. */
function distance(body, answers) {
  let total = 0;
  // Shape first: a different shape costs as much as about 44 pounds (half that between "around the middle" and "evenly")
  const asked = sitsGroup(answers.sits), theirs = sitsGroup(body.sits);
  if (asked && asked !== theirs) total += [asked, theirs].includes("Middle") && [asked, theirs].includes("Even") ? 2 : 4;
  if (answers.weight) total += ((answers.weight - body.weight) / 22) ** 2;          // then weight: 22 pounds is one step
  if (answers.height) total += ((answers.height - body.height) / 5) ** 2;           // height last: 5 inches is one step
  return total;
}

/** "Evenly" and "All over" are one answer now (Patrick, 2026-12-01): height and weight tell a slim even build from a broad one. */
const sitsGroup = sits => (sits === "All over" ? "Even" : sits);

/** The closest of the thirteen body types to these answers. */
export function matchBody(bodies, answers = {}) {
  const flipped = answers.shape && bodies.find(body => String(body.id) === String(answers.shape));
  if (flipped) return flipped;   // the sleeper picked this body type themselves
  return bodies.reduce((best, body) => (distance(body, answers) < distance(best, answers) ? body : best), bodies[0]);
}

/** The character who stands in for this sleeper: their body type, in the figure they picked. */
export function characterFor(body, figure) {
  return body.people[figure === "m" ? "m" : "w"];
}

/** The three support bands: under 135 lb, 135 to 205, over 205. Support follows weight. */
export const weightBand = weight => (weight < 135 ? 0 : weight > 205 ? 2 : 1);

/**
 * How many steps the support moves because the sleeper's own weight is in another band than their character's.
 * Only when the two are at least 25 lb apart, so a pound either side of a band's edge changes nothing.
 */
export function supportShift(body, answers = {}) {
  if (!answers.weight || Math.abs(answers.weight - body.weight) < 25) return 0;
  return weightBand(answers.weight) - weightBand(body.weight);
}

/** The positions a sleeper picked, in a fixed order. Older answers (usual + also) count too. */
export function posesOf(answers = {}) {
  const picked = answers.poses?.length ? answers.poses : [answers.usual, ...(answers.also || [])];
  return POSES.filter(pose => picked.includes(pose));
}

/** An even split of the night between positions, in steps of 5 that add up to 100. */
export function evenSplit(poses) {
  const split = {}, each = Math.floor(100 / poses.length / 5) * 5;
  poses.forEach((pose, index) => { split[pose] = each + (index === 0 ? 100 - each * poses.length : 0); });
  return split;
}

/** The split for these positions, or null when it does not cover exactly them and add up to 100. */
export function splitOf(answers = {}) {
  const poses = posesOf(answers), split = answers.split;
  if (!split || poses.length < 2) return null;
  if (Object.keys(split).length !== poses.length || !poses.every(pose => split[pose] > 0)) return null;
  return poses.reduce((sum, pose) => sum + split[pose], 0) === 100 ? split : null;
}

/**
 * One position's share moved to a new value. The others make room in steps of 5 and nobody drops under 5,
 * so the result always adds up to 100. The position in `keep` (the one set just before) gives way last,
 * so setting side to 50 and then back to 20 leaves stomach at 30.
 */
export function rebalance(split, pose, value, keep = null) {
  const others = Object.keys(split).filter(each => each !== pose);
  if (!others.length) return { [pose]: 100 };
  const mine = Math.max(5, Math.min(100 - 5 * others.length, Math.round(value / 5) * 5));
  const next = { ...split, [pose]: mine };
  let owed = mine - split[pose];   // more for this one: the others give it up; less: they take it
  for (const each of [...others.filter(other => other !== keep), ...others.filter(other => other === keep)]) {
    const change = Math.max(5 - next[each], -owed);
    next[each] += change;
    owed += change;
  }
  return next;
}

/**
 * The sleep answers made whole after a change: the positions picked, their split and the "only one" answer
 * agree with each other, and usual / also (which the rest of the site reads) follow from them.
 * usual is where they spend the most time; "only one" settles a tie.
 */
export function sleepAnswers(answers = {}) {
  const poses = POSES.filter(pose => (answers.poses || []).includes(pose));
  if (!poses.length) return { ...answers, poses: [], split: null, one: null, usual: null, also: [] };
  if (poses.length === 1) return { ...answers, poses, split: null, one: null, usual: poses[0], also: [] };   // nothing to choose between: "only one" is asked once there are two
  const split = splitOf({ poses, split: answers.split }) || evenSplit(poses);
  const one = poses.includes(answers.one) ? answers.one : null;
  const most = Math.max(...poses.map(pose => split[pose]));
  const leaders = poses.filter(pose => split[pose] === most);
  const usual = leaders.includes(one) ? one : leaders[0];
  return { ...answers, poses, split, one, usual, also: poses.filter(pose => pose !== usual) };
}

/**
 * Positions and how much each one counts. With a split: the share of the night in each. Without one:
 * the usual one fully, the others they also sleep in by half.
 */
export function positionWeights(answers = {}) {
  const split = splitOf(answers);
  if (split) return Object.fromEntries(Object.entries(split).map(([pose, share]) => [pose, share / 100]));
  const usual = POSES.includes(answers.usual) ? answers.usual : null;
  const weights = {};
  if (usual) weights[usual] = 1;
  for (const pose of answers.also || []) if (POSES.includes(pose) && pose !== usual) weights[pose] = 0.5;
  return weights;
}

const clamp = (value, top) => Math.max(0, Math.min(top, value));

/**
 * One side of the bed from a sleeper's answers.
 * @returns { body, comfort: [3], support: [3], pillow, pose, combination, allergies, care }
 *          care: { points, changed: [per zone, the care points that moved it], foam, pillow }
 */
export function profileSide(bodies, answers = {}) {
  const body = matchBody(bodies, answers);
  const weights = positionWeights(answers);
  if (!Object.keys(weights).length) weights[body.usual] = 1;      // no position given: the body type's usual one
  const total = Object.values(weights).reduce((sum, each) => sum + each, 0);
  const shift = answers.feel === "softer" ? -1 : answers.feel === "firmer" ? 1 : 0;

  const moved = supportShift(body, answers);   // support follows the sleeper's own weight, not the character's

  const comfort = [], support = [];
  for (let zone = 0; zone < 3; zone += 1) {
    let c = 0, s = 0;
    for (const [pose, weight] of Object.entries(weights)) {
      const [top, base] = body.levels[pose][zone];
      c += COMFORT_LEVELS.indexOf(top) * weight;
      s += SUPPORT_LEVELS.indexOf(base) * weight;
    }
    comfort.push(COMFORT_LEVELS[clamp(Math.round(c / total) + shift, 2)]);
    support.push(SUPPORT_LEVELS[clamp(Math.round(s / total) + moved, 2)]);
  }
  const ranked = Object.entries(weights).sort((a, b) => b[1] - a[1]);
  // the main position: where the most time goes; "if you could pick only one" settles a tie
  const pose = weights[answers.one] === ranked[0][1] ? answers.one : weights[answers.usual] === ranked[0][1] ? answers.usual : ranked[0][0];
  const split = Object.keys(weights).length > 1 ? Object.fromEntries(ranked.map(([each, weight]) => [each, Math.round((weight / total) * 100)])) : null;
  const cared = applyCare({ comfort, support }, answers.care);
  return { body, comfort: cared.comfort, support: cared.support, care: { points: cared.points, changed: cared.changed, foams: cared.foams, pillow: cared.pillow, flag: cared.flag }, pillow: body.pillow[pose] || "Medium", pose, combination: Object.keys(weights).length > 1, split, supportMoved: moved, flipped: Boolean(answers.shape && String(answers.shape) === String(body.id)), allergies: [...(answers.allergies || [])] };
}

/** Care points in the words the explanations use (fit.explain in the copy). */
const PAIN_WORDS = care => (care || []).flatMap(point => ({ shoulders: ["shoulders"], hips: ["hips"], back: ["back"], neck: ["neck"], legs: ["knees"], joints: ["shoulders", "hips", "knees"] })[point] || []);

/** The old engine's words for a sleeper, so its explanations and alignment check still read the same. */
export function engineAnswers(answers = {}, side) {
  const weight = answers.weight || side.body.weight;
  return { pose: side.pose, build: weight < 135 ? "lighter" : weight > 205 ? "heavier" : "average", pain: PAIN_WORDS(answers.care) };
}
