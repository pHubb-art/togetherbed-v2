/**
 * How a bed is named on the site (lineup of 2026-12-02): its name, then plain words for what it is made of,
 * with a small icon. The three beds share one build, so the icon shows that build with the bed's own color:
 * the one-piece top as a thin bar, three comfort blocks in the foam's color, three coil blocks in gray.
 *   Hybrid       "Hybrid foam, quilted top"       orchid
 *   Performance  "Memory foam, quilted top"       sky
 *   Natural      "Natural latex foam, quilted wool top"   apricot
 * Plain strings, so the build tools (Node) and the pages share it.
 * The words themselves live in data/pages.json (beds[].code) and data/copy.json (fit.model.codes).
 */
import { modelOf, COLORS } from "./lineup.js";

/** The layer icon as inline SVG. `model` is the bed's number (1 Hybrid, 2 Performance, 3 Natural). */
export function layerIconSvg(model) {
  const foam = COLORS.foam[modelOf(model).foam];
  const row = (y, fill) => [0, 1, 2].map(block => `<rect x="${1 + block * 7.67}" y="${y}" width="6.67" height="6" rx="1.6" fill="${fill}"/>`).join("");
  return `<svg class="model-icon" viewBox="0 0 24 22" width="24" height="22" aria-hidden="true" focusable="false"><rect x="1" y="1" width="22" height="3" rx="1.5" fill="currentColor"/>${row(6, foam)}${row(14, COLORS.coil.Firm)}</svg>`;
}

const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/** The words with their icon: <span class="model-tag">[icon] Latex, quilted wool top</span> */
export const modelTagHtml = (words, model) => `<span class="model-tag">${layerIconSvg(model)}<span>${escape(words)}</span></span>`;
