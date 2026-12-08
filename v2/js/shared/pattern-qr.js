import { siteUrl } from "./paths.js";
/**
 * A QR code for a pattern, as inline SVG: it opens build/?code=… so a store (or a phone) lands on the
 * same bed. The QR library (js/lib/qrcode.js, ~55 KB) loads only when a QR is first shown.
 */
let library;

/** @returns SVG markup for the link to this pattern, drawn in currentColor on a clear ground */
export async function patternQrSvg(code, { toRoot = "../", label = "" } = {}) {
  library ||= import("../lib/qrcode.js").then(module => module.default);
  const qrcode = await library;
  const link = new URL(siteUrl(`build/?code=${encodeURIComponent(code)}`), location.href).href;
  const qr = qrcode(0, "M");
  qr.addData(link);
  qr.make();
  const count = qr.getModuleCount(), quiet = 2, size = count + quiet * 2;
  let path = "";
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) path += `M${col + quiet} ${row + quiet}h1v1h-1z`;
  return `<svg class="pattern-qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label.replace(/"/g, "&quot;")}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#231F20"/></svg>`;
}
