/**
 * The glass bed beside the Sleep Fit questions: the same perspective bed as the homepage story.
 * Two sides by three zones (shoulders, hips, legs), each zone a loose stack of glass layers,
 * support at the bottom, comfort above, the cover on top once the bed is finished.
 * Every answer lays layers down: a sleep position brings that sleeper's support, a build brings
 * their comfort. Firmer layers are fuller in color, so the stacks visibly differ zone by zone.
 * Only layers that are new since the last screen drop in; the rest stay still.
 */
import { MATERIALS, FEEL_BY_NAME } from "../fit/build-color.js";

const COMFORT_MATERIAL = ["memory", "hybrid"];                  // sleeper one apricot, sleeper two rose
const COVER = { performance: "#B9A6DE", naturals: "#EBCB8B" };
const FULLNESS = { plush: 0.22, medium: 0.42, firm: 0.64, xfirm: 0.82, cover: 0.06 };   // the cover is a thin clear sheet

/** Which layers a sleeper has earned so far: 0 none, 1 support, 2 support and comfort, 3 with the cover. */
export function layersEarned(flow, sideIndex) {
  if (flow.skipped || ["result", "tune"].includes(flow.screen)) return 3;
  const answers = flow.answers[sideIndex];
  if ("sits" in answers) return (answers.sits ? 1 : 0) + (answers.feel ? 1 : 0);   // shape brings the support, feel the comfort
  return (answers.pose ? 1 : 0) + (answers.build ? 1 : 0);
}

let shown = [0, 0];

/**
 * @param flow   the Sleep Fit flow
 * @param bed    the finished bed from buildBed()
 * @param cover  "performance" or "naturals"
 * @param names  the label for each side, for example ["You", "Your partner"]
 */
export function glassBedHtml(flow, bed, cover = "performance", names = []) {
  const sides = flow.solo ? [0] : [0, 1];
  const earned = sides.map(index => layersEarned(flow, index));
  const cells = [0, 1, 2].map(zone => sides.map(sideIndex => {
    const side = bed.sides[sideIndex];
    const layers = [
      { color: "#E4C9D6", feel: FEEL_BY_NAME[side.support[zone]] },   // coil support: Pearl, a shade deeper so it reads on linen
      { color: MATERIALS[COMFORT_MATERIAL[sideIndex]].color, feel: FEEL_BY_NAME[side.comfort[zone]] },
      { color: COVER[cover] || COVER.performance, feel: "cover" }
    ];
    const panes = layers.slice(0, earned[sideIndex]).map((layer, z) => {
      const isNew = z >= shown[sideIndex];
      return `<i class="pane sq${z === 0 ? " is-coil" : ""}${isNew ? " is-new" : ""}${layer.feel === "cover" ? " is-cover" : ""}" style="--c:${layer.color};--a:${FULLNESS[layer.feel] ?? 0.42};--z:${z};--n:${zone}"></i>`;
    }).join("");
    return `<span class="bed-cell${earned[sideIndex] ? "" : " is-empty"}">${panes}</span>`;
  }).join("")).join("");
  shown = [...earned, earned[0]].slice(0, 2);   // one sleeper: both halves of the memory follow them
  const labels = sides.map(index => `<span class="glass-bed-name" data-sleeper="${index}">${names[index] || ""}</span>`).join("");
  return `<div class="glass-bed${flow.solo ? " is-solo" : ""}">
      <div class="bed3d" style="--cols:${sides.length}"><div class="bed-plane">${cells}</div></div>
      <p class="glass-bed-names">${labels}</p>
    </div>`;
}

/** Forget what was on screen, so everything drops in again (a fresh start). */
export function resetGlassBed() { shown = [0, 0]; }
