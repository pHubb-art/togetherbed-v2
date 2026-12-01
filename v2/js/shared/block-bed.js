/**
 * The block bed: the whole bed in our cube style, built in HTML and CSS (no 3D files, no canvas).
 * Two sides across, three zones head to foot, true to size: each block is 30 inches wide and a third of
 * 80 long. Bottom up: a thin base, 8 inch coil support, a 4 inch comfort layer (half the coils), a 2 inch top.
 *
 * Every layer exists twice in the page: once as ONE sheet across the whole bed and once as SIX blocks.
 * The model decides which one shows (js/fit/model-fit.js, MODEL_LAYERS), so switching between Fit, Tailored
 * and Bespoke shows a sheet pull apart into blocks, or six blocks close up into one sheet.
 *
 * Color says what a piece is made of (the material colors of the design system); how full the color is says
 * how firm it is. A shared sheet has one color and one fullness. Blocks carry their own, side by side.
 *
 * The bed is drawn once and then only updated, so changes animate. Styles: css/pages/fit.css (.block-bed).
 */
import { layersOf } from "../fit/model-fit.js";

/** Inches. The comfort layer is half the height of the coils (Patrick, 2026-12-01). */
export const BED = { sideWidth: 30, zoneLength: 80 / 3, base: 1, support: 8, comfort: 4, top: 2, layerGap: 2.6 };

/** Material colors, from design-system/color-glass.js. The coil is Pearl a shade deeper, so it reads on linen. */
export const BLOCK_COLORS = {
  coil: "#E4C9D6", latex: "#F7D774", memory: "#F7A980", hybrid: "#F09BB8",
  cover: { naturals: "#EBCB8B", performance: "#B9A6DE" }
};
/** How full a piece's color is for each level: firmer is fuller. */
export const FULLNESS = { Plush: 0.34, Medium: 0.6, Firm: 0.82, "Extra Firm": 0.98 };
/** The top is thin and clear, so the comfort colors under it still read. */
const TOP_FULLNESS = 0.12;

const LAYERS = ["support", "comfort", "top"];   // bottom up, above the base
const FACES = ["top", "front", "back", "left", "right"];
const facesHtml = etched => FACES.map(face => `<i class="bb-face bb-f-${face}${etched && face !== "top" ? " is-coil" : ""}"></i>`).join("");

function skeletonHtml() {
  let y = BED.base + BED.layerGap;
  const layers = LAYERS.map((layer, index) => {
    const blocks = [0, 1].flatMap(side => [0, 1, 2].map(zone =>
      `<div class="bb-box bb-blk" data-side="${side}" data-zone="${zone}" style="--sx:${side ? 1 : -1};--zi:${zone - 1};--n:${zone * 2 + side}">${facesHtml(layer === "support")}</div>`)).join("");
    const html = `<div class="bb-layer bb-${layer}" data-layer="${layer}" style="--y:${y.toFixed(2)};--h:${BED[layer]};--l:${index}"><div class="bb-box bb-sheet">${facesHtml(layer === "support")}</div>${blocks}</div>`;
    y += BED[layer] + BED.layerGap;
    return html;
  }).join("");
  const legend = [...LAYERS].reverse().map(layer =>
    `<li data-layer="${layer}"><i class="bb-key" aria-hidden="true"><b></b><b></b><b></b></i><span class="bb-legend-name"></span><span class="bb-legend-how"></span></li>`).join("");
  return `<div class="bb-stage"><div class="bb-rig"><div class="bb-layer bb-base" style="--y:0;--h:${BED.base}"><div class="bb-box bb-sheet is-in">${facesHtml(false)}</div></div>${layers}</div></div>
    <p class="bb-names"></p><ol class="bb-legend">${legend}</ol>`;
}

const setPiece = (box, color, fullness) => { box.style.setProperty("--c", color); box.style.setProperty("--a", fullness.toFixed(2)); };
/** A box is there (is-in), folded into the other form of its layer (is-away), or not laid down yet (neither). */
function setPresence(box, there, earned) {
  box.classList.toggle("is-in", there && earned);
  box.classList.toggle("is-away", !there && earned);
}

/**
 * Draw or update the bed inside `holder`.
 * @param state {
 *   model    1 Fit, 2 Tailored, 3 Bespoke
 *   sides    [{ support: [3 levels], comfort: [3 levels], foams: [3 of latex | memory | hybrid] }, the same for side two]
 *   cover    "naturals" or "performance"
 *   earned   [n, n] how many layers each side has so far, bottom up (0 to 3); left out = all of them
 *   solo     one sleeper: both sides are theirs
 *   focus    the side being changed (0 or 1), or null
 *   zone     the zone being changed (0 to 2), or null
 *   pop      { side, zone, layer } a piece that just changed and should lift out and settle back
 *   names    a label for each side
 *   words    { layers: { top, comfort, support }, sheet, zones, level: "{level}" } for the legend
 * }
 */
export function showBlockBed(holder, state) {
  let bed = holder.querySelector(":scope > .block-bed");
  if (!bed) {
    holder.innerHTML = `<div class="block-bed">${skeletonHtml()}</div>`;
    bed = holder.firstElementChild;
    bed.getBoundingClientRect();   // the starting look is painted first, so the first pieces drop in
  }
  const model = layersOf(state.model), earned = state.earned || [3, 3], sides = state.sides;
  bed.dataset.model = state.model;
  bed.classList.toggle("is-solo", Boolean(state.solo));
  if (state.focus === 0 || state.focus === 1) bed.dataset.focus = state.focus; else delete bed.dataset.focus;
  if (state.zone === 0 || state.zone === 1 || state.zone === 2) bed.dataset.zone = state.zone; else delete bed.dataset.zone;

  LAYERS.forEach((layer, index) => {
    const el = bed.querySelector(`.bb-layer[data-layer="${layer}"]`), isSheet = model[layer] === "sheet";
    el.classList.toggle("is-sheet", isSheet);
    const colorOf = (side, zone) => layer === "support" ? BLOCK_COLORS.coil
      : layer === "comfort" ? BLOCK_COLORS[sides[side].foams?.[zone]] || BLOCK_COLORS.memory
      : BLOCK_COLORS.cover[state.cover] || BLOCK_COLORS.cover.performance;
    const fullOf = (side, zone) => layer === "top" ? TOP_FULLNESS : FULLNESS[sides[side][layer][zone]] ?? 0.45;
    const sheet = el.querySelector(".bb-sheet");
    setPiece(sheet, colorOf(0, 1), fullOf(0, 1));
    setPresence(sheet, isSheet, Math.max(...earned) > index);
    for (const block of el.querySelectorAll(".bb-blk")) {
      const side = Number(block.dataset.side), zone = Number(block.dataset.zone);
      setPiece(block, colorOf(side, zone), fullOf(side, zone));
      setPresence(block, !isSheet, earned[side] > index);
    }
    const row = bed.querySelector(`.bb-legend [data-layer="${layer}"]`);
    row.classList.toggle("is-sheet", isSheet);
    row.hidden = Math.max(...earned) <= index;
    if (state.words) {
      row.querySelector(".bb-legend-name").textContent = state.words.layers[layer];
      const level = isSheet && layer !== "top" ? ` · ${sides[0][layer][0]}` : "";
      row.querySelector(".bb-legend-how").textContent = (isSheet ? state.words.sheet : state.words.zones) + level;
    }
  });

  if (state.pop) {
    const layer = bed.querySelector(`.bb-layer[data-layer="${state.pop.layer || "comfort"}"]`);
    const piece = layer.classList.contains("is-sheet") ? layer.querySelector(".bb-sheet") : layer.querySelector(`.bb-blk[data-side="${state.pop.side}"][data-zone="${state.pop.zone}"]`);
    if (piece) { piece.classList.remove("is-pop"); piece.getBoundingClientRect(); piece.classList.add("is-pop"); }
  }
  const names = bed.querySelector(".bb-names");
  const shown = (state.solo ? [0] : [0, 1]).map(index => `<span class="bb-name" data-sleeper="${index}"></span>`).join("");
  if (names.dataset.count !== String(state.solo ? 1 : 2)) { names.innerHTML = shown; names.dataset.count = state.solo ? 1 : 2; }
  names.querySelectorAll(".bb-name").forEach((label, index) => { label.textContent = state.names?.[index] || ""; });
  return bed;
}

/** Forget the bed in `holder`, so the next one drops in piece by piece again (a fresh start). */
export function clearBlockBed(holder) {
  holder.querySelector(":scope > .block-bed")?.remove();
}
