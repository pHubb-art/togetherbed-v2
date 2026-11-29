/**
 * Edition and foams for the configurator (Patrick 2026-11-29 9:09 PM: switch between Naturals and
 * Performance, and change the foams).
 * - Naturals: every comfort block is hemp latex, under the quilted top.
 * - Performance: each comfort block is hemp memory foam or hemp hybrid foam, under the smooth cover.
 * The edition a visitor picks here (flow.cover) wins over the cover they arrived with from a bed page.
 * Foams are kept per side and zone (flow.foams); a foam the edition doesn't offer falls back to its default.
 */
import { MATERIALS } from "../fit/build-color.js";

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

/** The color of a foam, for the glass and the 3D bed */
export const foamColor = foam => MATERIALS[foam]?.color || MATERIALS.memory.color;
