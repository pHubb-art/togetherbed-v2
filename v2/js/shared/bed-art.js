/**
 * A bed in glass: two sides by three zones (shoulders, hips, legs) on a soft base plate, seen from
 * above at an angle. Each zone stacks the two layers you can change: its coil support (gray, darker when
 * firmer, etched with coils) and its comfort block (the foam's color, fuller when firmer). The one-piece top
 * is left off so the build underneath shows. Styles: css/components.css (.bed-art).
 * Used by Enter your pattern.
 */
import { coilColor, foamColor, FOAM_FULLNESS } from "./lineup.js";
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/**
 * @param sides   [left, right]: each { comfort: [3 levels], support: [3 levels], foams: [3 foams] }, or null for an empty side
 * @param layers  how many layers are down: 0 base only, 1 support, 2 comfort
 * @param fresh   layers at or above this number drop in (animate); use `layers` for none
 * @param names   a label under each side; a side marked { muted: true } reads quieter
 * @param baseNew the base plate itself drops in
 */
export function bedArtHtml({ sides, layers = 2, fresh = layers, names = [], baseNew = false }) {
  const cells = [0, 1, 2].map(zone => sides.map(side => {
    if (!side || !layers) return `<span class="bed-cell is-empty"></span>`;
    const stack = [
      { color: coilColor(side.support[zone]), a: 0.9, coil: true },
      { color: foamColor(side.foams?.[zone], side.comfort[zone]), a: FOAM_FULLNESS[side.comfort[zone]] ?? 0.66 }
    ].slice(0, layers);
    return `<span class="bed-cell">${stack.map((layer, z) =>
      `<i class="pane sq${layer.coil ? " is-coil" : ""}${z >= fresh ? " is-new" : ""}" style="--c:${layer.color};--a:${layer.a};--z:${z};--n:${zone}"></i>`).join("")}</span>`;
  }).join("")).join("");
  const labels = names.length ? `<p class="bed-art-names">${names.map((name, index) => `<span class="${name.muted ? "is-partner" : ""}" data-side="${index}">${escape(name.text ?? name)}</span>`).join("")}</p>` : "";
  return `<div class="bed3d" style="--cols:${sides.length}"><div class="bed-plane${baseNew ? " is-base-new" : ""}">${cells}</div></div>${labels}`;
}
