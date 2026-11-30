/* The cube bed (Patrick, 2026-11-30): one side of the bed, true to size, in glass. 30 inches wide, three
   zones of 27 head to foot; bottom up a 1 inch base, 8 inch coils, a 3 inch comfort layer and a 3 inch top.
   Firmer = fuller, darker glass, so a soft side and a firm side read as different builds at a glance.
   A layer that is one piece for the whole side (the base always; support on Fit; the comfort layers on
   Tailored; the top on Fit and Tailored) is drawn as one long block. Styles: css/components.css (.cube3d).
   Runs in the browser and in the build tools (no DOM). */
export const FIRMNESS = { Plush: 0.2, Medium: 0.45, Firm: 0.72, "Extra Firm": 0.92 };
const GAP = 0.8, MIN = 1.5;   // inches between layers; thinnest a layer is drawn
/* Where each block flies in from (cqi, in the bed's own space) and how far it is turned: like a brick
   dropped into place from somewhere around the bed, never twice from the same side in a row. */
const FLIGHTS = [[-34, -30, 18, -40], [30, -38, -22, 35], [-8, -46, -36, 25], [38, -20, 26, -30], [-28, -42, -28, 45], [12, -34, 38, -25], [-40, -18, -10, 30], [24, -48, 8, -45]];
const flight = n => { const [x, y, z, turn] = FLIGHTS[n % FLIGHTS.length]; return `--fx:${x}cqi;--fy:${y}cqi;--fz:${z}cqi;--fr:${turn}deg`; };

const faces = coil => ["front", "back", "left", "right", "top", "bottom"].map(face =>
  `<i class="face face-${face}${coil && face !== "top" && face !== "bottom" ? " is-coil" : ""}"></i>`).join("");

/**
 * side: { support: [3 levels], comfort: [3 levels], top: [3 levels] } (levels are words: Plush ... Extra Firm)
 * options: comfortColor (a palette name), blocks (each block starts hidden and drops in with .is-in),
 *          upTo (how many layers, bottom up, are there yet: 1 base ... 4 top),
 *          whole: { support, comfort, top } (true = one piece for the side)
 */
export function cubeSlabsHtml(side, { comfortColor = "rose", blocks = false, whole = {}, upTo = 4 } = {}) {
  const layers = [
    ["base", "#bdb4ae", [0.7, 0.7, 0.7], 1, true],
    ["support", "var(--color-honey)", side.support.map(level => FIRMNESS[level] ?? 0.5), 8, Boolean(whole.support)],
    ["comfort", `var(--color-${comfortColor})`, side.comfort.map(level => FIRMNESS[level] ?? 0.5), 3, Boolean(whole.comfort)],
    ["top", "var(--color-lilac)", (side.top || side.comfort).map(level => FIRMNESS[level] ?? 0.5), 3, Boolean(whole.top)]
  ];
  let y = 0;
  return layers.slice(0, upTo).map(([name, color, alphas, inches, isWhole], index) => {
    const height = Math.max(MIN, inches), zones = isWhole ? [1] : [0, 1, 2];
    const html = `<div class="slab slab-${name}${isWhole ? " is-whole" : ""}" style="--c:${color};--y:calc(${y.toFixed(2)} * var(--in));--sh:calc(${height.toFixed(2)} * var(--in));--z:${index}">${zones.map(zone =>
      `<div class="zone${blocks ? " blk" : ""}" style="--i:${zone - 1};--a:${alphas[zone].toFixed(2)}${blocks ? `;${flight(index * 3 + zone)}` : ""}">${faces(name === "support")}</div>`).join("")}</div>`;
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
