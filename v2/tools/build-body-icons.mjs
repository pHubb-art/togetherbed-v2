/**
 * Writes the four "Where does your weight sit?" icons (Patrick, 2026-12-01): simple line drawings of a body,
 * each one a cut-out of the part that answer is about, over the usual two glass squircles.
 *   icon_sits_upper.svg   shoulders and chest
 *   icon_sits_middle.svg  the belly
 *   icon_sits_lower.svg   hips, seat and thighs
 *   icon_sits_full.svg    the whole body (evenly, all over)
 * One figure is drawn in a 40 x 100 box (front view). Each icon frames a window of it, so the line
 * stays 1.5 wide at icon size whatever the crop. Run: node tools/build-body-icons.mjs (part of npm run build).
 */
import fs from "node:fs";

/** Half the outline (the left side), as [x, y, corner?]. Corners break the curve; the rest is smoothed. */
function leftHalf({ s, c, w, h, t, arms = true }) {
  const arm = arms ? [
    [s - 0.5, 32], [s - 2, 42], [s - 3.5, 50], [s - 2.6, 53.6, 1], [s - 0.6, 50.4], // outer arm down to the hand
    [s + 0.9, 42], [s + 2.2, 33], [s + 3.6, 27.5, 1]                                 // inner arm up to the armpit
  ] : [];
  return [
    [17, 14.6, 1], [17.2, 17.2], [13, 19.2], [s + 1.2, 21.2], [s, 25],               // neck, shoulder slope, shoulder
    ...arm,
    [c, 32], [w, 42], [h, 53], [t, 62], [13.2, 76], [13.6, 85], [15, 95],            // chest, waist, hips, thigh, knee, calf
    [14, 98.4, 1], [18.6, 98.4, 1], [18.4, 94], [18.5, 84], [18.8, 74], [19.4, 63], [20, 58.5, 1]   // foot, inner leg, crotch
  ];
}

/** Catmull-Rom through the points, as cubic Beziers; a corner point starts a fresh run. */
function smooth(points) {
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1];
    const p0 = p1[2] || i === 0 ? p1 : points[i - 1];
    const p3 = p2[2] || i + 2 >= points.length ? p2 : points[i + 2];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1.map(n => n.toFixed(2)).join(" ")} ${c2.map(n => n.toFixed(2)).join(" ")} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

function figure(shape, extra = "") {
  const left = leftHalf(shape);
  const right = left.map(([x, y, corner]) => [40 - x, y, corner]);
  return `${smooth(left)}${smooth(right)}M25.6 9a5.6 5.6 0 1 0 -11.2 0a5.6 5.6 0 1 0 11.2 0Z${extra}`;
}

/* s shoulder tip, c chest, w waist, h hips, t thigh (x on the left side: smaller is wider) */
const ICONS = {
  sits_upper: { shape: { s: 4.4, c: 9.8, w: 12.8, h: 12, t: 12.3 }, view: [2, 2, 36], extra: "M15.6 31.4Q17.8 33.4 20 32.2Q22.2 33.4 24.4 31.4" },
  sits_middle: { shape: { s: 8, c: 11.6, w: 5.6, h: 10, t: 11.2, arms: false }, view: [1, 22, 38], extra: "M20 43.4v.1" },
  sits_lower: { shape: { s: 9, c: 12, w: 12.8, h: 6.4, t: 8, arms: false }, view: [1, 38, 38], extra: "" }
};

/** The whole body, drawn at icon size: a plain person outline, arms along the body, a line between the legs. */
const FULL_LEFT = [[11.1, 6.5, 1], [11.1, 7.3], [8.9, 7.9], [7.4, 9.1], [6.9, 12], [6.9, 15.7, 1], [8.3, 15.9, 1], [8.8, 12.4], [9.3, 16.4], [9.8, 21.3, 1], [12, 21.3, 1]];
const fullBody = () => `${smooth(FULL_LEFT)}${smooth(FULL_LEFT.map(([x, y, c]) => [24 - x, y, c]))}M12 15.4V21.3M14.1 4.3a2.1 2.1 0 1 0 -4.2 0a2.1 2.1 0 1 0 4.2 0Z`;

const glass = id => `<defs><linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="16" y2="16"><stop stop-color="#f9cddb"/><stop offset="1" stop-color="#eb86a6"/></linearGradient><linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="8" y1="8" x2="22" y2="22"><stop stop-color="#e2d8f2"/><stop offset="1" stop-color="#b7a3d9"/></linearGradient><clipPath id="${id}c"><path d="M7 2H11C15 2 16 3 16 7V11C16 15 15 16 11 16H7C3 16 2 15 2 11V7C2 3 3 2 7 2Z"/></clipPath><clipPath id="${id}f"><path d="M8 1.6H16C21.4 1.6 22.4 2.6 22.4 8V16C22.4 21.4 21.4 22.4 16 22.4H8C2.6 22.4 1.6 21.4 1.6 16V8C1.6 2.6 2.6 1.6 8 1.6Z"/></clipPath></defs><g class="tb-glass" opacity=".6"><path d="M7 2H11C15 2 16 3 16 7V11C16 15 15 16 11 16H7C3 16 2 15 2 11V7C2 3 3 2 7 2Z" fill="url(#${id}a)"/><path d="M13 8H17C21 8 22 9 22 13V17C22 21 21 22 17 22H13C9 22 8 21 8 17V13C8 9 9 8 13 8Z" fill="url(#${id}b)"/><path d="M13 8H17C21 8 22 9 22 13V17C22 21 21 22 17 22H13C9 22 8 21 8 17V13C8 9 9 8 13 8Z" clip-path="url(#${id}c)" fill="#7d4a9c" opacity=".3"/></g>`;

const root = new URL("../", import.meta.url);
const FULL = `<path class="tb-line" d="${fullBody()}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
fs.writeFileSync(new URL("img/icons/icon_sits_full.svg", root), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${glass("tbs9")}${FULL}</svg>\n`);
Object.entries(ICONS).forEach(([name, { shape, view: [x, y, size], extra }], index) => {
  const scale = 20.8 / size, id = `tbs${index}`;
  const line = `<g clip-path="url(#${id}f)"><path class="tb-line" transform="translate(1.6 1.6) scale(${scale.toFixed(4)}) translate(${-x} ${-y})" d="${figure(shape, extra)}" stroke="currentColor" stroke-width="${(1.5 / scale).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${glass(id)}${line}</svg>\n`;
  fs.writeFileSync(new URL(`img/icons/icon_${name}.svg`, root), svg);
});
console.log(`img/icons: ${Object.keys(ICONS).length + 1} body icons written`);
