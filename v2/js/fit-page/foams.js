/**
 * The bed and its foams in the fitting and the configurator (lineup of 2026-12-02).
 * - The bed picked (Hybrid, Performance or Natural) sets the top and the foam every comfort block starts in.
 * - Any block's foam can then be swapped for either of the other two: a Natural bed can carry memory foam
 *   under its quilted wool top, a Performance bed can carry latex. Nobody is kept on one track.
 * Foams are kept per side and zone (flow.foams); a block nobody has swapped follows the bed.
 */
import { FOAMS, modelOf, modelIdOfSlug, MODELS } from "../shared/lineup.js";
import { knownCare, CARE_RULES } from "../fit/care.js";
import { isSolo } from "./flow.js";

export { FOAMS };
export { foamColor } from "../shared/lineup.js";

/** The number of the bed being built (1 Hybrid, 2 Performance, 3 Natural), or null when none is picked yet. */
export const lineIdOf = flow => modelIdOfSlug(flow.model?.bed);
/** "smooth" or "quilted": the top follows the bed. */
export const topOf = flow => modelOf(lineIdOf(flow)).top;
/** The foam this bed's comfort blocks start in. */
export const bedFoam = flow => modelOf(lineIdOf(flow)).foam;

const answersOf = (flow, sideIndex) => flow.answers?.[isSolo(flow) ? 0 : sideIndex] || {};
const noLatex = (flow, sideIndex) => (answersOf(flow, sideIndex).allergies || []).includes("latex");

/** The three comfort foams of one side, head to foot. A sleeper who asked for no latex never starts on it. */
export function foamsFor(flow, sideIndex) {
  const chosen = flow.foams?.[sideIndex] || [], own = bedFoam(flow);
  const fallback = own === "latex" && noLatex(flow, sideIndex) ? "memory" : own;
  return [0, 1, 2].map(zone => FOAMS.includes(chosen[zone]) ? chosen[zone] : fallback);
}

/** The flow with one zone's foam changed */
export function withFoam(flow, sideIndex, zone, foam) {
  const foams = [0, 1].map(index => foamsFor(flow, index));
  foams[sideIndex][zone] = foam;
  return { ...flow, foams };
}

/** One sleeper's three comfort blocks all set to one foam. */
export function withSideFoam(flow, sideIndex, foam) {
  return [0, 1, 2].reduce((next, zone) => withFoam(next, sideIndex, zone, foam), flow);
}

/** A bed was picked (or changed): every block goes back to that bed's own foam. */
export const withBedFoams = flow => ({ ...flow, foams: null });

/** True when any block carries a foam other than the bed's own. */
export const hasSwappedFoam = flow => [0, 1].some(side => foamsFor(flow, side).some(foam => foam !== bedFoam(flow)));

/**
 * The foam our builders would try first for this sleeper, when their care points name one that is not
 * already in their blocks (js/fit/care.js). Shown as a suggestion on the comfort screen, never applied for them.
 */
export function careFoam(flow, sideIndex) {
  const answers = answersOf(flow, sideIndex);
  const foam = knownCare(answers.care).map(point => CARE_RULES[point].foam).find(Boolean) || null;
  if (!foam || (foam === "latex" && noLatex(flow, sideIndex))) return null;
  return foamsFor(flow, sideIndex).every(each => each === foam) ? null : foam;
}

/**
 * Which bed we would pick from the answers, and why (the reason is a key into the copy). First match wins:
 *   latex     someone asked for no latex: Natural is latex, so Performance
 *   wool      someone asked for no wool: Natural's top is quilted with wool, so Performance
 *   pressure  someone named pressure at the shoulders or hips, or sore joints: memory foam, so Performance
 *   firmer    everyone likes it firmer: latex keeps you on top, so Natural
 *   softer    someone likes to sink in: memory foam, so Performance
 *   started   the bed they came in on, when nothing above speaks against it
 *   between   otherwise Hybrid, the feel between the other two
 * A FIRST DRAFT for the team to confirm, like the care rules.
 */
export function suggestedBed(flow) {
  const answers = (isSolo(flow) ? flow.answers.slice(0, 1) : flow.answers).filter(Boolean);
  const pick = (line, reason) => ({ line, bed: MODELS[line].slug, reason });
  if (answers.some(each => (each.allergies || []).includes("latex"))) return pick(2, "latex");
  if (answers.some(each => (each.allergies || []).includes("wool"))) return pick(2, "wool");
  if (answers.some(each => knownCare(each.care).some(point => CARE_RULES[point].foam === "memory"))) return pick(2, "pressure");
  const feels = answers.map(each => each.feel).filter(Boolean);
  if (feels.length && feels.every(feel => feel === "firmer")) return pick(3, "firmer");
  if (feels.includes("softer")) return pick(2, "softer");
  const started = flow.fromBedPage && lineIdOf(flow);
  if (started) return pick(started, "started");
  return pick(1, "between");
}
