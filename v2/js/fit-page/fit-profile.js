/**
 * Sleep Fit, the body-type way: a sleeper's answers find the closest of the twelve body types,
 * and that body type's settled builds (data/fit-presets.json) give the bed, zone by zone.
 *
 *   Body:      height, weight and where the weight sits pick the body type (and its character).
 *   Positions: the usual position counts fully; any other position they also sleep in counts half,
 *              so a combination sleeper lands between the two builds.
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
  if (answers.height) total += ((answers.height - body.height) / 3) ** 2;           // 3 inches is one step
  if (answers.weight) total += ((answers.weight - body.weight) / 22) ** 2;          // 22 pounds is one step
  const asked = sitsGroup(answers.sits), theirs = sitsGroup(body.sits);
  if (asked && asked !== theirs) total += [asked, theirs].includes("Middle") && [asked, theirs].includes("Even") ? 0.8 : 1.6;
  return total;
}

/** "Evenly" and "All over" are one answer now (Patrick, 2026-12-01): height and weight tell a slim even build from a broad one. */
const sitsGroup = sits => (sits === "All over" ? "Even" : sits);

/** The closest of the twelve body types to these answers. */
export function matchBody(bodies, answers = {}) {
  return bodies.reduce((best, body) => (distance(body, answers) < distance(best, answers) ? body : best), bodies[0]);
}

/** The character who stands in for this sleeper: their body type, in the figure they picked. */
export function characterFor(body, figure) {
  return body.people[figure === "m" ? "m" : "w"];
}

/** Positions and how much each one counts: the usual one fully, the others they also sleep in by half. */
export function positionWeights(answers = {}) {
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

  const comfort = [], support = [];
  for (let zone = 0; zone < 3; zone += 1) {
    let c = 0, s = 0;
    for (const [pose, weight] of Object.entries(weights)) {
      const [top, base] = body.levels[pose][zone];
      c += COMFORT_LEVELS.indexOf(top) * weight;
      s += SUPPORT_LEVELS.indexOf(base) * weight;
    }
    comfort.push(COMFORT_LEVELS[clamp(Math.round(c / total) + shift, 2)]);
    support.push(SUPPORT_LEVELS[clamp(Math.round(s / total), 2)]);
  }
  const pose = Object.entries(weights).sort((a, b) => b[1] - a[1])[0][0];
  const cared = applyCare({ comfort, support }, answers.care);
  return { body, comfort: cared.comfort, support: cared.support, care: { points: cared.points, changed: cared.changed, foams: cared.foams, pillow: cared.pillow, flag: cared.flag }, pillow: body.pillow[pose] || "Medium", pose, combination: Object.keys(weights).length > 1, allergies: [...(answers.allergies || [])] };
}

/** Care points in the words the explanations use (fit.explain in the copy). */
const PAIN_WORDS = care => (care || []).flatMap(point => ({ shoulders: ["shoulders"], hips: ["hips"], back: ["back"], neck: ["neck"], legs: ["knees"], joints: ["shoulders", "hips", "knees"] })[point] || []);

/** The old engine's words for a sleeper, so its explanations and alignment check still read the same. */
export function engineAnswers(answers = {}, side) {
  const weight = answers.weight || side.body.weight;
  return { pose: side.pose, build: weight < 135 ? "lighter" : weight > 205 ? "heavier" : "average", pain: PAIN_WORDS(answers.care) };
}
