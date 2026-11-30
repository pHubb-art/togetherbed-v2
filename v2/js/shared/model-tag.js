/**
 * How a model is named on the site (Patrick 2026-11-30): plain words plus a small layer icon,
 * never the old 1.6.1 / 6.1.1 / 6.6.6 numbers.
 *   Fit      "Zoned comfort"   one-piece support, zoned comfort, one-piece top
 *   Tailored "Zoned support"   zoned support, one-piece comfort and top
 *   Bespoke  "Fully zoned"     every layer zoned
 * The icon is three bars, bottom layer at the bottom: a solid bar is one piece, a bar split in
 * three is zoned blocks. Plain strings, so the build tools (Node) and the pages share it.
 * The words themselves live in data/pages.json (beds[].code) and data/copy.json (fit.model.codes).
 */

/** "SZS"-style layers for a model, from its line id or its per-layer piece counts ([1, 6, 1]). */
export function layersOf(model) {
  if (Array.isArray(model)) return model.map(count => (count > 1 ? "Z" : "S")).join("");
  return { 1: "SZS", 2: "ZSS", 3: "ZZZ" }[model] || "SZS";
}

/** The layer icon as inline SVG, colored by the text around it. */
export function layerIconSvg(model) {
  const layers = layersOf(model);
  const rows = [...layers].reverse().map((form, row) => {
    const y = 1 + row * 7;
    if (form === "S") return `<rect x="1" y="${y}" width="22" height="5" rx="1.6"/>`;
    return [0, 1, 2].map(block => `<rect x="${1 + block * 7.67}" y="${y}" width="6.67" height="5" rx="1.6"/>`).join("");
  }).join("");
  return `<svg class="model-icon" viewBox="0 0 24 22" width="24" height="22" fill="currentColor" aria-hidden="true" focusable="false">${rows}</svg>`;
}

const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/** The words with their icon: <span class="model-tag">[icon] Zoned comfort</span> */
export const modelTagHtml = (words, model) => `<span class="model-tag">${layerIconSvg(model)}<span>${escape(words)}</span></span>`;
