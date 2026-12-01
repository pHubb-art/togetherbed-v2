/**
 * The glass bed beside the Sleep Fit questions: the same perspective bed as the homepage story.
 * Two sides by three zones (shoulders, hips, legs), each zone a loose stack of glass layers,
 * support at the bottom, comfort above, the cover on top once the bed is finished.
 * Every answer lays layers down: a sleep position brings that sleeper's support, a build brings
 * their comfort. Firmer layers are fuller in color, so the stacks visibly differ zone by zone.
 * Only layers that are new since the last screen drop in; the rest stay still.
 */
import { FEEL_BY_NAME } from "../fit/build-color.js";
import { foamsFor, foamColor } from "./foams.js";
import { isSolo } from "./flow.js";
import { wholeLayer } from "../fit/bed-lines.js";

const COVER = { performance: "#B9A6DE", naturals: "#EBCB8B" };
const FULLNESS = { plush: 0.12, medium: 0.38, firm: 0.7, xfirm: 0.94, cover: 0.06 };   // the cover is a thin clear sheet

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
  // "Just me" still builds the whole bed: both sides take that one sleeper's build (Patrick, 2026-12-01)
  const solo = isSolo(flow), sides = [0, 1], from = index => (solo ? 0 : index);
  const earned = sides.map(index => layersEarned(flow, from(index)));
  // The model decides which layers are one piece per side (drawn as one sheet) and which are three blocks. The cover is always one piece.
  const one = wholeLayer(bed.line?.id), wholeAt = [2, ...(one === "support" ? [0] : one === "comfort" ? [1] : [])];
  const cells = [0, 1, 2].map(zone => sides.map(sideIndex => {
    const side = bed.sides[from(sideIndex)];
    const layers = [
      { color: "#E4C9D6", feel: FEEL_BY_NAME[side.support[zone]] },   // coil support: Pearl, a shade deeper so it reads on linen
      { color: foamColor(foamsFor(flow, from(sideIndex))[zone]), feel: FEEL_BY_NAME[side.comfort[zone]] },   // the foam picked for this block
      { color: COVER[cover] || COVER.performance, feel: "cover" }
    ];
    const panes = layers.slice(0, earned[sideIndex]).map((layer, z) => {
      const isNew = z >= shown[sideIndex], whole = wholeAt.includes(z);
      return `<i class="pane sq${z === 0 ? " is-coil" : ""}${isNew ? " is-new" : ""}${layer.feel === "cover" ? " is-cover" : ""}${whole ? ` is-whole whole-${zone}` : ""}" style="--c:${layer.color};--a:${FULLNESS[layer.feel] ?? 0.42};--z:${z};--n:${whole ? 0 : zone}"></i>`;
    }).join("");
    return `<span class="bed-cell${earned[sideIndex] ? "" : " is-empty"}">${panes}</span>`;
  }).join("")).join("");
  shown = [...earned, earned[0]].slice(0, 2);   // one sleeper: both halves of the memory follow them
  const labels = (solo ? [0] : sides).map(index => `<span class="glass-bed-name" data-sleeper="${index}">${names[index] || ""}</span>`).join("");
  return `<div class="glass-bed${solo ? " is-solo" : ""}">
      <div class="bed3d" style="--cols:${sides.length}"><div class="bed-plane">${cells}</div></div>
      <p class="glass-bed-names">${labels}</p>
    </div>`;
}

/** Forget what was on screen, so everything drops in again (a fresh start). */
export function resetGlassBed() { shown = [0, 0]; }
