/**
 * Edition and foams for the configurator (Patrick 2026-11-29 9:09 PM: switch between Naturals and
 * Performance, and change the foams).
 * - Naturals: every comfort block is hemp latex, under the quilted top.
 * - Performance: each comfort block is hemp memory foam or hemp hybrid foam, under the smooth cover.
 * The edition a visitor picks here (flow.cover) wins over the cover they arrived with from a bed page.
 * Foams are kept per side and zone (flow.foams); a foam the edition doesn't offer falls back to its default.
 */
import { MATERIALS } from "../fit/build-color.js";
import { isSolo } from "./flow.js";

export const EDITIONS = ["naturals", "performance"];
export const EDITION_FOAMS = { naturals: ["latex"], performance: ["memory", "hybrid"] };

/** "naturals" or "performance" */
export const coverOf = flow => EDITIONS.includes(flow.cover) ? flow.cover : (EDITIONS.includes(flow.model?.cover) ? flow.model.cover : "performance");

/** The three comfort foams of one side, head to foot. Performance starts sleeper one on memory, sleeper two on hybrid. */
export function foamsFor(flow, sideIndex) {
  const allowed = EDITION_FOAMS[coverOf(flow)], chosen = flow.foams?.[sideIndex] || [];
  const fallback = allowed[sideIndex % allowed.length];
  return [0, 1, 2].map(zone => allowed.includes(chosen[zone]) ? chosen[zone] : fallback);
}

/** The flow with one zone's foam changed */
export function withFoam(flow, sideIndex, zone, foam) {
  const foams = [0, 1].map(index => foamsFor(flow, index));
  foams[sideIndex][zone] = foam;
  return { ...flow, foams };
}

/** One sleeper's three comfort blocks all set to one foam (the materials card: "memory" or "hybrid" for a whole side). */
export function withSideFoam(flow, sideIndex, foam) {
  return [0, 1, 2].reduce((next, zone) => withFoam(next, sideIndex, zone, foam), flow);
}

/** The foams we suggest once an edition is picked: in Performance, memory foam for a sleeper who likes to sink in
 *  or sits in between, hybrid for one who likes it firmer. Naturals is latex throughout. */
export function withSuggestedFoams(flow) {
  if (coverOf(flow) !== "performance") return { ...flow, foams: null };
  return [0, 1].reduce((next, index) => withSideFoam(next, index, flow.answers[isSolo(flow) ? 0 : index]?.feel === "firmer" ? "hybrid" : "memory"), flow);
}

/**
 * Which edition we would pick from the answers, and why (the reason is a key into the copy):
 * a latex allergy rules Naturals out (it is latex throughout); everyone liking it firmer points to
 * the springier Naturals; liking it softer points to Performance; otherwise the bed they started
 * from, or Performance.
 */
export function suggestedEdition(flow) {
  const answers = (isSolo(flow) ? flow.answers.slice(0, 1) : flow.answers).filter(Boolean);
  if (answers.some(each => (each.allergies || []).includes("latex"))) return { edition: "performance", reason: "latex" };
  const feels = answers.map(each => each.feel).filter(Boolean);
  if (feels.length && feels.every(feel => feel === "firmer")) return { edition: "naturals", reason: "firmer" };
  if (feels.includes("softer")) return { edition: "performance", reason: "softer" };
  if (EDITIONS.includes(flow.model?.cover)) return { edition: flow.model.cover, reason: "started" };
  return { edition: "performance", reason: "between" };
}

/** The color of a foam, for the glass and the 3D bed */
export const foamColor = foam => MATERIALS[foam]?.color || MATERIALS.memory.color;
