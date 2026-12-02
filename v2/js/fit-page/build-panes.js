/**
 * The build's color and number, and the small zone marks on the result.
 * Each side is two panes of glass: the gray coil support underneath, the comfort foam on top, in the color
 * of the foam picked for it (purple hybrid, blue memory, oat latex). Firmer is fuller.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { typicalLevel } from "../fit/bed-lines.js";
import { FEEL_BY_NAME, MATERIALS, mixPanes, buildCode } from "../fit/build-color.js";
import { foamsFor } from "./foams.js";

/** The foam that stands for a whole side: the one most of its blocks carry (the hips win a three-way tie). */
function sideFoam(foams) {
  const count = foam => foams.filter(each => each === foam).length;
  return [...new Set(foams)].sort((a, b) => count(b) - count(a) || (a === foams[1] ? -1 : 1))[0];
}

/** The two panes for one finished side: support underneath, comfort on top. */
export function panesForSide(side, sideIndex, foams = ["memory", "memory", "memory"]) {
  return [
    { material: "coil", feel: FEEL_BY_NAME[typicalLevel(side.support, SUPPORT_LEVELS)], sleeper: sideIndex },
    { material: sideFoam(foams), feel: FEEL_BY_NAME[typicalLevel(side.comfort, COMFORT_LEVELS)], sleeper: sideIndex }
  ];
}

/** The finished build's color and number. One number per side, since each side is its own build. */
export function buildColor(flow, bed) {
  const sides = flow.solo ? [0] : [0, 1];
  const panesOf = sideIndex => panesForSide(bed.sides[sideIndex], sideIndex, foamsFor(flow, sideIndex));
  const panes = sides.flatMap(panesOf);
  return { hex: mixPanes(panes), number: sides.map(sideIndex => buildCode(panesOf(sideIndex))).join(" / "), panes };
}

/** The color each finished zone blends into, shoulders to legs. */
export function zoneColors(side, foams = ["memory", "memory", "memory"]) {
  return [0, 1, 2].map(zone => mixPanes([{ material: "coil", feel: FEEL_BY_NAME[side.support[zone]] }, { material: foams[zone], feel: FEEL_BY_NAME[side.comfort[zone]] }]));
}
