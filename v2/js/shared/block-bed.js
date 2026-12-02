/**
 * The block bed: the whole bed in our cube style, built in HTML and CSS (no 3D files, no canvas).
 * Two sides across, three zones head to foot, true to size: each block is 30 inches wide and a third of
 * 80 long. Bottom up: a thin gray base, six 8 inch coil blocks, six 4 inch comfort blocks (half the coils).
 *
 * Every block is a closed glass cube you can see through, and so is the top when a build names one: where
 * they overlap, the colors mix (Patrick, 2026-12-02). Sleep Fit shows the two layers a person can change;
 * Customize your own adds the top and opens the layers up while each one is set.
 *
 * Color says what a piece is (js/shared/lineup.js). Gray is the base of every build: the coils come in
 * three grays, one per support level. A comfort block takes its foam's color, orchid for hybrid foam, sky
 * for memory foam, apricot for natural latex foam, in a deeper tint the firmer it is.
 *
 * The bed is drawn once and then only updated, so changes animate. Styles: css/pages/fit.css (.block-bed).
 */
import { COLORS, coilColor, foamColor, FOAM_FULLNESS } from "./lineup.js";

/** Inches. The comfort layer is half the height of the coils (Patrick, 2026-12-01). */
export const BED = { sideWidth: 30, zoneLength: 80 / 3, base: 1, support: 8, comfort: 4, top: 2, layerGap: 2.6 };

const LAYERS = ["support", "comfort"];   // bottom up, above the base
const FACES = ["top", "front", "back", "left", "right"];
/* Where each block flies in from, in inches of the bed's own space (across, up, along), and how far it is turned:
   like a brick dropped into place from somewhere around the bed, never twice from the same side in a row.
   Used when the bed is drawn with `flights` (Customize your own); Sleep Fit lowers its pieces straight down. */
const FLIGHTS = [[-34, -30, 18, -40], [30, -38, -22, 35], [-8, -46, -36, 25], [38, -20, 26, -30], [-28, -42, -28, 45], [12, -34, 38, -25], [-40, -18, -10, 30], [24, -48, 8, -45]];
const flight = n => { const [x, y, z, turn] = FLIGHTS[n % FLIGHTS.length]; return `--fx:${x};--fy:${y};--fz:${z};--fr:${turn}deg`; };
const facesHtml = etched => FACES.map(face => `<i class="bb-face bb-f-${face}${etched && face !== "top" ? " is-coil" : ""}"></i>`).join("");

function skeletonHtml() {
  let y = BED.base + BED.layerGap;
  const layers = LAYERS.map((layer, index) => {
    const blocks = [0, 1].flatMap(side => [0, 1, 2].map(zone =>
      `<div class="bb-box bb-blk" data-side="${side}" data-zone="${zone}" style="--sx:${side ? 1 : -1};--zi:${zone - 1};--n:${zone * 2 + side};${flight(index * 6 + zone * 2 + side)}">${facesHtml(layer === "support")}</div>`)).join("");
    const html = `<div class="bb-layer bb-${layer}" data-layer="${layer}" style="--y:${y.toFixed(2)};--h:${BED[layer]};--l:${index}">${blocks}</div>`;
    y += BED[layer] + BED.layerGap;
    return html;
  }).join("");
  // The one-piece top. Only drawn when a build names its top (state.top); it can sit on the bed or hover above it.
  const top = `<div class="bb-layer bb-top" data-layer="top" style="--y:${y.toFixed(2)};--h:${BED.top};--l:2"><div class="bb-box bb-sheet">${facesHtml(false)}</div></div>`;
  const legend = [...LAYERS].reverse().map(layer =>
    `<li data-layer="${layer}"><i class="bb-key" aria-hidden="true"><b></b><b></b><b></b></i><span class="bb-legend-name"></span><span class="bb-legend-how"></span></li>`).join("");
  return `<div class="bb-stage"><div class="bb-rig"><div class="bb-layer bb-base" style="--y:0;--h:${BED.base};--c:${COLORS.base}"><div class="bb-box bb-sheet is-in">${facesHtml(false)}</div></div>${layers}${top}</div></div>
    <p class="bb-names"></p><ol class="bb-legend">${legend}</ol><p class="bb-top-note"></p>`;
}

const setPiece = (box, color, fullness) => { box.style.setProperty("--c", color); box.style.setProperty("--a", fullness.toFixed(2)); };
const listed = values => [...new Set(values)];

/**
 * Draw or update the bed inside `holder`.
 * @param state {
 *   model    1 Hybrid, 2 Performance, 3 Natural (kept on the bed for styling; the pieces come from `sides`)
 *   sides    [{ support: [3 levels], comfort: [3 levels], foams: [3 of latex | memory | hybrid] }, the same for side two]
 *   earned   [n, n] how many layers each side has so far, bottom up (0 to 2); left out = both
 *   shown    { support: [bool, bool], comfort: [bool, bool] } instead of earned, when the layers do not
 *            arrive bottom up (Customize your own sets the feel before the support)
 *   topColor a color for the top instead of its own; etched: true draws the lightning lines across it, side to side
 *   waiting  true: a piece not earned yet sits in its place as a clear block, so the whole bed always shows
 *            (the fitting). Left out, it waits out of sight above the bed.
 *   solo     one sleeper: both sides are theirs
 *   size     one of data/beds.json "sizes" ({ sides, wide, long }); left out, a queen. A one-sided size
 *            (Twin XL) draws only side one: three blocks.
 *   focus    the side being changed (0 or 1), or null
 *   zone     the zone being changed (0 to 2), or null
 *   pop      { side, zone, layer, both } a piece that just changed and should lift out and settle back
 *            (zone left out: all three of that side; both: the same pieces on the two sides)
 *   names    a label for each side
 *   top      "smooth" or "quilted": draws the one-piece top (left out: no top, as in Sleep Fit)
 *   open     "top", "comfort" or "support": the layers lift apart so that layer is in clear view (see fit.css);
 *            left out, the bed is closed
 *   topUp    true: the top hovers above the bed, see-through, so the blocks under it stay in view
 *   flights  true: pieces fly in from around the bed instead of lowering straight down
 *   words    { layers: { comfort, support }, foams: { latex, memory, hybrid }, coils, topNote } for the legend
 * }
 */
export function showBlockBed(holder, state) {
  let bed = holder.querySelector(":scope > .block-bed");
  if (!bed) {
    holder.innerHTML = `<div class="block-bed">${skeletonHtml()}</div>`;
    bed = holder.firstElementChild;
    bed.getBoundingClientRect();   // the starting look is painted first, so the first pieces drop in
  }
  const earned = state.earned || [2, 2], sides = state.sides;
  bed.dataset.model = state.model;
  bed.classList.toggle("is-solo", Boolean(state.solo));
  bed.classList.toggle("shows-waiting", Boolean(state.waiting));
  const size = state.size || {};
  bed.classList.toggle("is-single", size.sides === 1);
  bed.style.setProperty("--bw", size.wide || 60);
  bed.style.setProperty("--bl", size.long || 80);
  if (state.focus === 0 || state.focus === 1) bed.dataset.focus = state.focus; else delete bed.dataset.focus;
  if (state.zone === 0 || state.zone === 1 || state.zone === 2) bed.dataset.zone = state.zone; else delete bed.dataset.zone;

  LAYERS.forEach((layer, index) => {
    const el = bed.querySelector(`.bb-layer[data-layer="${layer}"]`);
    for (const block of el.querySelectorAll(".bb-blk")) {
      const side = Number(block.dataset.side), zone = Number(block.dataset.zone);
      if (layer === "support") setPiece(block, coilColor(sides[side].support[zone]), 0.9);
      else setPiece(block, foamColor(sides[side].foams?.[zone], sides[side].comfort[zone]), FOAM_FULLNESS[sides[side].comfort[zone]] ?? 0.6);
      block.classList.toggle("is-in", state.shown ? Boolean(state.shown[layer]?.[side]) : earned[side] > index);
    }
    const row = bed.querySelector(`.bb-legend [data-layer="${layer}"]`);
    row.hidden = state.shown ? !state.shown[layer]?.some(Boolean) : Math.max(...earned) <= index;
    if (state.words) {
      row.querySelector(".bb-legend-name").textContent = state.words.layers[layer];
      row.querySelector(".bb-legend-how").textContent = layer === "support" ? state.words.coils
        : listed(sides.flatMap(side => side.foams || [])).map(foam => state.words.foams[foam]).join(" + ");
      const colors = layer === "support" ? listed(sides.flatMap(side => side.support)).map(coilColor) : listed(sides.flatMap(side => side.foams || [])).map(foamColor);
      row.querySelectorAll(".bb-key b").forEach((bar, at) => { bar.style.background = colors[Math.min(at, colors.length - 1)] || ""; });
    }
  });
  const topSheet = bed.querySelector(".bb-top .bb-sheet");
  if (state.top) setPiece(topSheet, state.topColor || COLORS.top[state.top] || COLORS.top.smooth, 0.92);
  topSheet.classList.toggle("is-in", Boolean(state.top) && (Boolean(state.shown) || Math.min(...earned) >= LAYERS.length));
  bed.classList.toggle("has-etched-top", Boolean(state.etched));
  bed.dataset.top = state.top || "";
  bed.classList.toggle("is-top-up", Boolean(state.topUp));
  bed.classList.toggle("has-flights", Boolean(state.flights));
  if (state.open) bed.dataset.open = state.open; else delete bed.dataset.open;
  bed.querySelector(".bb-top-note").textContent = Math.min(...earned) >= LAYERS.length ? state.words?.topNote || "" : "";

  if (state.pop) {
    const sides = state.pop.both ? [0, 1] : [state.pop.side], zones = state.pop.zone === null || state.pop.zone === undefined ? [0, 1, 2] : [state.pop.zone];
    for (const side of sides) for (const zone of zones) {
      const piece = bed.querySelector(`.bb-layer[data-layer="${state.pop.layer || "comfort"}"] .bb-blk[data-side="${side}"][data-zone="${zone}"]`);
      if (piece) { piece.classList.remove("is-pop"); piece.getBoundingClientRect(); piece.classList.add("is-pop"); }
    }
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
