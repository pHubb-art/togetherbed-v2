/**
 * Build color: every material has its own color, every feel its own strength.
 * Stacked like panes of glass, the layers of a bed mix into one color that
 * belongs to that build, with a number that reads like a paint chip.
 *
 * Values are copied from the design system (design-system/color-glass.js) and
 * checked against it in the tests. Change them there first, then here.
 */

/**
 * Material colors, with the digit each one adds to the build number (changed 2026-12-02 with the lineup, colors from the approved color system).
 * The coil is gray, the base of every build; each foam has the color of its bed. Latex core and fiber are
 * not in the lineup today, and keep their numbers.
 */
export const MATERIALS = {
  coil:      { color: "#9F9E9E", name: "Gray",   digit: 1 },
  latexcore: { color: "#F2C14E", name: "Honey",  digit: 2 },
  latex:     { color: "#E8A875", name: "Apricot", digit: 3 },
  memory:    { color: "#78C2E8", name: "Sky",    digit: 4 },
  hybrid:    { color: "#D199CC", name: "Orchid", digit: 5 },
  fiber:     { color: "#E3A6D6", name: "Orchid", digit: 6 }
};

/** How see-through a pane is: firmer means fuller color. The digit runs from 1 (firmest) to 4. */
export const FEELS = {
  xfirm:  { opacity: 0.95, digit: 1 },
  firm:   { opacity: 0.9,  digit: 2 },
  medium: { opacity: 0.75, digit: 3 },
  plush:  { opacity: 0.57, digit: 4 }
};

/** Sleep Fit feel names and the feel ids used here. */
export const FEEL_BY_NAME = { Plush: "plush", Medium: "medium", Firm: "firm", "Extra Firm": "xfirm" };

const channels = hex => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
const toHex = rgb => "#" + rgb.map(value => Math.round(value).toString(16).padStart(2, "0")).join("").toUpperCase();

/** The approved color system (2026-12-02): coils are three neutral grays, and each foam is its brand color in
 *  three tints, lighter = softer. Firmness is the tint, not the glass's opacity. The same table as
 *  /mnt/project-files/design-system/color-glass.js and css/tokens.css. */
export const COIL_GRAYS = { medium: "#E4E2E2", firm: "#9F9E9E", xfirm: "#595959" };
export const FOAM_TINTS = {
  latex:  { plush: "#F7DBB7", medium: "#E8A875", firm: "#D16F6C" },
  hybrid: { plush: "#F3C8EF", medium: "#D199CC", firm: "#8070A7" },
  memory: { plush: "#D6FCFF", medium: "#78C2E8", firm: "#6185AB" }
};
const tintOf = pane => (pane.material === "coil" ? COIL_GRAYS[pane.feel] || COIL_GRAYS.firm : FOAM_TINTS[pane.material]?.[pane.feel]);
/** A foam tint seen over a coil gray: per channel, tint - 0.35 * (255 - gray), never below 0. */
export const foamOverCoil = (foam, feel, coilFeel) => toHex(channels(FOAM_TINTS[foam][feel]).map((value, index) => Math.max(0, value - 0.35 * (255 - channels(COIL_GRAYS[coilFeel] || COIL_GRAYS.firm)[index]))));

/** The color one pane shows over white. */
function paneOverWhite(pane) {
  const tint = tintOf(pane);
  if (tint) return channels(tint);
  const opacity = FEELS[pane.feel]?.opacity ?? 0.7;
  return channels(MATERIALS[pane.material].color).map(value => 255 - (255 - value) * opacity);
}

/**
 * The single color a stack of panes blends into (each pane multiplies the ones below).
 * @param panes [{ material, feel }, ...] bottom to top
 */
export function mixPanes(panes) {
  let color = [255, 255, 255];
  for (const pane of panes) color = color.map((value, index) => value * paneOverWhite(pane)[index] / 255);
  return toHex(color);
}

/** Two digits for one pane: material, then feel. "42" is firm memory foam. */
export function paneCode(pane) {
  return `${MATERIALS[pane.material].digit}${FEELS[pane.feel]?.digit ?? 3}`;
}

/** The build number: pane codes bottom to top, joined by middle dots. */
export function buildCode(panes) {
  return panes.map(paneCode).join("·");
}
