/* The cube bed (Patrick, 2026-11-30; lineup of 2026-12-02): one side of the bed, true to size, in glass.
   30 inches wide, three zones of 27 head to foot. Bottom up: a 1 inch gray base, three 8 inch quad pocket coil
   blocks, three 4 inch comfort blocks and, when asked for, the one-piece top.
   Color says what a block is made of: coils are gray (light, medium, heavier: one gray per support level),
   comfort blocks take their foam's color (latex oat, memory foam blue, hybrid foam purple) and are fuller the
   firmer they are. The top is one solid piece; builders leave it off, because it is not a choice.
   Styles: css/components.css (.cube3d). Runs in the browser and in the build tools (no DOM). */
import { COLORS, coilColor, foamColor } from "./lineup.js";
export const FIRMNESS = { Plush: 0.2, Medium: 0.45, Firm: 0.72, "Extra Firm": 0.92 };
const GAP = 0.8, MIN = 1.5;   // inches between layers; thinnest a layer is drawn
/* Where each block flies in from (cqi, in the bed's own space) and how far it is turned: like a brick
   dropped into place from somewhere around the bed, never twice from the same side in a row. */
const FLIGHTS = [[-34, -30, 18, -40], [30, -38, -22, 35], [-8, -46, -36, 25], [38, -20, 26, -30], [-28, -42, -28, 45], [12, -34, 38, -25], [-40, -18, -10, 30], [24, -48, 8, -45]];
const flight = n => { const [x, y, z, turn] = FLIGHTS[n % FLIGHTS.length]; return `--fx:${x}cqi;--fy:${y}cqi;--fz:${z}cqi;--fr:${turn}deg`; };

const faces = coil => ["front", "back", "left", "right", "top", "bottom"].map(face =>
  `<i class="face face-${face}${coil && face !== "top" && face !== "bottom" ? " is-coil" : ""}"></i>`).join("");

/**
 * side: { support: [3 levels], comfort: [3 levels] } (levels are words: Plush ... Extra Firm)
 * options: foam (one foam for the side, or a list of three, head to foot), top ("smooth" or "quilted": draws
 *          the one-piece top; leave out for a builder), blocks (each block starts hidden and drops in with
 *          .is-in), upTo (how many layers, bottom up, are there yet: 1 base, 2 support, 3 comfort, 4 top)
 */
export function cubeSlabsHtml(side, { foam = "memory", top = null, blocks = false, upTo = 4 } = {}) {
  const foams = Array.isArray(foam) ? foam : [foam, foam, foam];
  const layers = [
    { name: "base", inches: 1, whole: true, colors: [COLORS.base], alphas: [0.8] },
    { name: "support", inches: 8, colors: side.support.map(coilColor), alphas: side.support.map(level => 0.55 + (FIRMNESS[level] ?? 0.5) * 0.35) },
    { name: "comfort", inches: 4, colors: foams.map(foamColor), alphas: side.comfort.map(level => FIRMNESS[level] ?? 0.5) },
    ...(top ? [{ name: "top", inches: 2, whole: true, colors: [COLORS.top[top] || COLORS.top.smooth], alphas: [0.85] }] : [])
  ];
  let y = 0;
  return layers.slice(0, upTo).map((layer, index) => {
    const height = Math.max(MIN, layer.inches), zones = layer.whole ? [1] : [0, 1, 2];
    const html = `<div class="slab slab-${layer.name}${layer.whole ? " is-whole" : ""}" style="--y:calc(${y.toFixed(2)} * var(--in));--sh:calc(${height.toFixed(2)} * var(--in));--z:${index}">${zones.map(zone => {
      const at = layer.whole ? 0 : zone;
      return `<div class="zone${blocks ? " blk" : ""}" style="--i:${zone - 1};--c:${layer.colors[at]};--a:${layer.alphas[at].toFixed(2)}${blocks ? `;${flight(index * 3 + zone)}` : ""}">${faces(layer.name === "support")}</div>`;
    }).join("")}</div>`;
    y += height + GAP;
    return html;
  }).join("");
}

/** A whole cube bed box. extra: more classes (is-mirrored turns it to face the other way). */
export const cubeSideHtml = (side, options = {}) =>
  `<div class="cube3d${options.extra ? ` ${options.extra}` : ""}" aria-hidden="true"${options.inch ? ` style="--in:${options.inch}cqi"` : ""}><div class="block-rig">${cubeSlabsHtml(side, options)}</div></div>`;

/** Drop the blocks in one at a time, bottom up, head to foot. Layers below `from` are simply there. */
export function dropBlocks(root, { from = 0, gap = 90, quiet = false } = {}) {
  let delay = 0;
  root.querySelectorAll(".slab").forEach((slab, layer) => slab.querySelectorAll(".blk").forEach(block => {
    if (quiet || layer < from) { block.classList.add("is-in"); return; }
    setTimeout(() => block.classList.add("is-in"), 40 + delay);
    delay += gap;
  }));
}
