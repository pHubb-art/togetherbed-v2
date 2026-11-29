/**
 * A bed in glass: two sides by three zones (shoulders, hips, legs) on a soft base plate, seen from
 * above at an angle. Each zone stacks its support (etched with coils), its comfort and the clear cover.
 * Firmer layers are fuller in color. Styles: css/components.css (.bed-art).
 * Used by Explore our presets (one side built, the partner's side empty) and Enter your code (both).
 */
const FULLNESS = { Plush: 0.22, Medium: 0.42, Firm: 0.64, "Extra Firm": 0.82 };
const COLORS = { support: "#E4C9D6", comfort: ["#F7A980", "#F09BB8"], cover: "#FFFFFF" };
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/**
 * @param sides   [left, right]: each { comfort: [3 levels], support: [3 levels] }, or null for an empty side
 * @param layers  how many layers are down: 0 base only, 1 support, 2 comfort, 3 cover
 * @param fresh   layers at or above this number drop in (animate); use `layers` for none
 * @param names   a label under each side; a side marked { muted: true } reads quieter
 * @param baseNew the base plate itself drops in
 */
export function bedArtHtml({ sides, layers = 3, fresh = layers, names = [], baseNew = false }) {
  const cells = [0, 1, 2].map(zone => sides.map((side, sideIndex) => {
    if (!side || !layers) return `<span class="bed-cell is-empty"></span>`;
    const stack = [
      { color: COLORS.support, a: FULLNESS[side.support[zone]], coil: true },
      { color: COLORS.comfort[sideIndex] || COLORS.comfort[0], a: FULLNESS[side.comfort[zone]] },
      { color: COLORS.cover, a: 0.06, cover: true }
    ].slice(0, layers);
    return `<span class="bed-cell">${stack.map((layer, z) =>
      `<i class="pane sq${layer.coil ? " is-coil" : ""}${layer.cover ? " is-cover" : ""}${z >= fresh ? " is-new" : ""}" style="--c:${layer.color};--a:${layer.a ?? 0.42};--z:${z};--n:${zone}"></i>`).join("")}</span>`;
  }).join("")).join("");
  const labels = names.length ? `<p class="bed-art-names">${names.map((name, index) => `<span class="${name.muted ? "is-partner" : ""}" data-side="${index}">${escape(name.text ?? name)}</span>`).join("")}</p>` : "";
  return `<div class="bed3d" style="--cols:${sides.length}"><div class="bed-plane${baseNew ? " is-base-new" : ""}">${cells}</div></div>${labels}`;
}
