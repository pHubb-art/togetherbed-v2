/**
 * Writes js/fit-page/icon-data.js: the icons the fitting's screens draw, packed into one script.
 * Why: those screens are built in the browser, and each icon used to be its own little file.
 * A preview or host that leaves an icon file out shows an empty square. Packed like this, the
 * icons arrive with the script and cannot go missing. Run by "npm run build".
 * Add a name to NAMES when a fitting screen needs a new icon (files live in img/icons/icon_<name>.svg).
 */
import fs from "node:fs";

const NAMES = ["height", "weight", "scan", "sits_upper", "sits_middle", "sits_lower", "sits_full", "shoulders", "hips", "legs", "side", "back", "combo",
  "plush", "medium", "firm", "cover_naturals", "cover_performance", "email", "minus", "plus", "pillow", "body"];
const root = new URL("../", import.meta.url);
const entries = NAMES.map(name => {
  const svg = fs.readFileSync(new URL(`img/icons/icon_${name}.svg`, root), "utf8").replace(/\s*\n\s*/g, "").trim();
  return `  ${JSON.stringify(name)}: ${JSON.stringify("data:image/svg+xml," + encodeURIComponent(svg))}`;
});
fs.writeFileSync(new URL("js/fit-page/icon-data.js", root), `/* Made by tools/build-fit-icons.mjs from img/icons. Do not edit by hand. */
export const ICONS = {
${entries.join(",\n")}
};
`);
console.log(`js/fit-page/icon-data.js written (${NAMES.length} icons)`);
