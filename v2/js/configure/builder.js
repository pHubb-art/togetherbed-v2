/**
 * Customize your own: the build a person makes by hand, as plain values (no page code, so it can be tested).
 *
 *   The bed     one top for the whole bed and a size. There are three tops, one from each bed: the Hybrid top
 *               and the Performance top (both smooth) and the Natural top (quilted with wool). The top is
 *               kept as the bed's number (1, 2 or 3), which is also what the pattern carries.
 *   Each side   one foam, a support level and a comfort level for shoulders, hips and legs.
 *   One sleeper their side is the whole bed: every change is written to both sides.
 *   A partner   the second side becomes its own, starting as a copy of the first.
 *
 * The price follows the picks (Patrick, 2026-12-02). The three beds step up by $500: Hybrid $2,999,
 * Performance $3,499, Natural $3,999. A step up in foam is $50 a block (a zone of one side), so $150 a side
 * and $300 for the bed; the other $200 of each step is the top. So: the Hybrid price, plus $200 for each step
 * up in top, plus $50 for each step up in foam on each block (hybrid foam, then memory foam, then latex).
 * Those are queen prices. A King or California King starts $800 higher and every step up costs 1.2 times as
 * much (wider blocks); a Twin XL is one side: three blocks and half a top (see bedPrice in shared/lineup.js).
 * The numbers live in data/beds.json ("pricing", "sizes" and the Hybrid bed's price), never here.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { FOAMS, MODELS, MODEL_IDS, bedPrice, topStep, foamStep } from "../shared/lineup.js";
import { encodeBed } from "../shared/bed-code.js";

/**
 * The cards a sleeper is walked through, in order (Patrick, 2026-12-02): the top, then the feel of the comfort layer
 * zone by zone, then the support zone by zone, then "each zone", where every zone shows its picks and its foam
 * can be swapped. The top belongs to the whole bed, so only the first sleeper sees it.
 */
export const STEPS = ["top", "feel", "support", "done"];
export const stepsFor = side => (side === 0 ? STEPS : STEPS.filter(step => step !== "top"));

const three = value => [value, value, value];
/** Our standard side: Medium comfort on Firm support, head to foot. */
export const standardSide = (foam = "memory") => ({ foams: three(foam), support: three("Firm"), comfort: three("Medium"), fit: null, from: "fresh", name: "" });
const copySide = side => ({ ...side, foams: [...side.foams], support: [...side.support], comfort: [...side.comfort], fit: side.fit && { support: [...side.fit.support], comfort: [...side.fit.comfort] } });

/** A new build: nothing started yet, one sleeper, the Performance bed in Queen. */
export function newBuild() {
  return { started: [false, false], partner: false, size: "Q", top: 2, sides: [standardSide(), standardSide()], step: ["top", "feel"], showing: 0 };
}

/** A saved build is only used if it still has the shape this page writes. */
export function validBuild(build) {
  const okSide = side => side && [side.foams, side.support, side.comfort].every(list => Array.isArray(list) && list.length === 3)
    && side.foams.every(foam => FOAMS.includes(foam)) && side.support.every(level => SUPPORT_LEVELS.includes(level)) && side.comfort.every(level => COMFORT_LEVELS.includes(level));
  return Boolean(build && Array.isArray(build.sides) && build.sides.length === 2 && build.sides.every(okSide) && MODEL_IDS.includes(build.top)
    && Array.isArray(build.step) && STEPS.includes(build.step[0]) && STEPS.includes(build.step[1]) && Array.isArray(build.started));
}

/** One sleeper owns both sides, so a change to "their" side is written to the whole bed. */
function withSide(build, side, change) {
  const sides = build.sides.map(copySide);
  sides[side] = change(sides[side]);
  if (!build.partner) sides[1] = copySide(sides[0]);
  return { ...build, sides };
}

/**
 * Start a side: from our standard bed, from a fitting, or from someone like you.
 * @param start { from: "fresh" | "fitting" | "preset", name, levels: { support: [3], comfort: [3] }, foams: [3] }
 *              levels and foams can be left out (the standard side). What a fitting or a preset gives is kept
 *              as that side's recommendation, so the cards can say which choice it was.
 */
export function withStart(build, side, start = {}) {
  const foams = start.foams?.every(foam => FOAMS.includes(foam)) ? [...start.foams] : side === 0 ? three(MODELS[build.top].foam) : build.sides[0].foams;
  const next = withSide(build, side, () => ({
    ...standardSide(), foams: [...foams], foamSet: Boolean(start.foams), from: start.from || "fresh", name: start.name || "",
    ...(start.levels ? { support: [...start.levels.support], comfort: [...start.levels.comfort], fit: { support: [...start.levels.support], comfort: [...start.levels.comfort] } } : {})
  }));
  const started = [...build.started]; started[side] = true;
  const step = [...build.step]; step[side] = stepsFor(side)[0];
  return { ...next, started, step, ...(MODEL_IDS.includes(start.top) && side === 0 ? { top: start.top } : {}), ...(start.size && side === 0 ? { size: start.size } : {}) };
}

/** A new top. A side whose foam nobody has picked yet follows the top to its bed's own foam (Natural top: latex). */
export function withTop(build, top) {
  if (!MODEL_IDS.includes(top)) return build;
  return { ...build, top, sides: build.sides.map(side => (side.foamSet ? copySide(side) : { ...copySide(side), foams: three(MODELS[top].foam) })) };
}
/** Twin XL is a bed for one: it is only offered while there is no partner. */
export const withSize = (build, size) => (size === "X" && build.partner ? build : { ...build, size });
/** zone 0 to 2 sets one block's foam; zone null sets all three. */
export const withFoam = (build, side, foam, zone = null) => (FOAMS.includes(foam)
  ? withSide(build, side, own => ({ ...own, foams: zone === null ? three(foam) : own.foams.map((each, at) => (at === zone ? foam : each)), foamSet: true })) : build);
/** zone 0 to 2 sets one block; zone null sets all three, head to foot. */
export function withLevel(build, side, layer, zone, level) {
  const levels = layer === "support" ? SUPPORT_LEVELS : COMFORT_LEVELS;
  if (!levels.includes(level)) return build;
  return withSide(build, side, own => ({ ...own, [layer]: zone === null ? three(level) : own[layer].map((each, at) => (at === zone ? level : each)) }));
}

/** A partner joins: their side starts as a copy of the first, and is theirs from then on. Leaving gives the bed back to one sleeper. */
export function withPartner(build, on) {
  if (on === build.partner) return build;
  const sides = [copySide(build.sides[0]), on ? { ...copySide(build.sides[0]), from: "fresh", name: "", fit: null } : copySide(build.sides[0])];
  return { ...build, partner: on, sides, size: on && build.size === "X" ? "Q" : build.size, started: [build.started[0], false], step: [build.step[0], "feel"], showing: on ? 1 : 0 };
}

/** Move a sleeper's card forward or back (dir 1 or -1), or straight to a named step. */
export function withStep(build, side, to) {
  const steps = stepsFor(side), at = steps.indexOf(build.step[side]);
  const next = typeof to === "string" ? (steps.includes(to) ? to : build.step[side]) : steps[Math.max(0, Math.min(steps.length - 1, at + to))];
  const step = [...build.step]; step[side] = next;
  return { ...build, step };
}

/** One foam for a side, or null when its blocks are mixed (a fitting can do that). */
export const sideFoam = side => (side.foams.every(foam => foam === side.foams[0]) ? side.foams[0] : null);
/** One level for a layer of a side, or null when its zones differ. */
export const sideLevel = (side, layer) => (side[layer].every(level => level === side[layer][0]) ? side[layer][0] : null);

/** Which of the three beds this build is: the bed its top comes from. */
export const lineOf = build => build.top;
/** True when a block carries a foam other than its bed's own. */
export const isMixed = build => build.sides.some(side => side.foams.some(foam => foam !== MODELS[lineOf(build)].foam));

/** What a top adds to the price, and what a foam adds for one block (one zone of one side). */
export const topAdd = (top, pricing, size) => topStep(top, pricing, size);
export const foamAdd = (foam, pricing, size) => foamStep(foam, pricing, size);

/**
 * The price of a build.
 * @param pricing { base, topAdd: [Hybrid top, Performance top, Natural top], foamPerZone: { hybrid, memory, latex } }
 *                topAdd and foamPerZone are data/beds.json "pricing"; base is the Hybrid bed's price.
 * @returns { price, top: dollars added by the top, foam: dollars added by the foams, size }
 */
export function priceOf(build, pricing, sizes) {
  const size = sizes.find(each => each.id === build.size) || sizes[0];
  const top = topAdd(build.top, pricing, size);
  const price = bedPrice(build.top, build.sides.map(side => side.foams), pricing, pricing.base, size);
  return { price, top, foam: price - pricing.base - (size.priceAdd || 0) - top, size };
}

/** The nine-character pattern for this build. */
export const patternOf = build => encodeBed({ sides: build.sides, size: build.size, line: lineOf(build), foams: build.sides.map(side => side.foams) });

/**
 * How a choice sits against what a fitting or a preset recommended for that zone: support follows the body,
 * so softer support than recommended is the one we speak up about. Comfort is preference and is never flagged.
 * @returns "softer" | "firmer" | null (null: as recommended, or nothing was recommended)
 */
export function supportNote(side) {
  if (!side.fit) return null;
  const moved = side.support.map((level, zone) => SUPPORT_LEVELS.indexOf(level) - SUPPORT_LEVELS.indexOf(side.fit.support[zone]));
  return moved.some(step => step < 0) ? "softer" : moved.some(step => step > 1) ? "firmer" : null;
}

/** Which layers of a side are on the bed yet: the comfort blocks arrive with "feel", the coils with "support". */
export function layersShown(build, side) {
  if (!build.started[side]) return { comfort: false, support: false };
  const steps = stepsFor(side), at = steps.indexOf(build.step[side]);
  return { comfort: at >= steps.indexOf("feel"), support: at >= steps.indexOf("support") };
}
