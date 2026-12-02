/**
 * The lineup (2026-12-02): three beds by foam, one build. The code (js/shared/lineup.js), the data
 * (data/beds.json, data/pages.json), the copy and the generated pages must all name the same three beds.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { MODELS, MODEL_IDS, FOAMS, MODEL_OF_FOAM, COLORS, TOPS } from "../js/shared/lineup.js";
import { CARE_RULES, CARE_POINTS, applyCare, knownCare } from "../js/fit/care.js";
import { cubeSlabsHtml } from "../js/shared/cube-bed.js";

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const beds = JSON.parse(read("data/beds.json")), pages = JSON.parse(read("data/pages.json")), copy = JSON.parse(read("data/copy.json"));

test("the three beds are the same in the code, the data and the pages", () => {
  assert.deepEqual(beds.lines.map(line => line.id), MODEL_IDS);
  for (const line of beds.lines) {
    assert.deepEqual({ slug: line.slug, foam: line.foam, top: line.top }, MODELS[line.id]);
    assert.equal(MODEL_OF_FOAM[line.foam], line.id);
    const page = pages.beds.find(bed => bed.line === line.id);
    assert.equal(page.slug, line.slug);
    assert.ok(fs.existsSync(new URL(`../beds/${line.slug}/index.html`, import.meta.url)), `beds/${line.slug}/ is built`);
    assert.ok(copy.nav[`bed-${line.slug}`] === line.name);
    assert.ok(copy.fit.model.codes[line.id] && copy.fit.sheet.models[line.id]);
  }
  assert.deepEqual(beds.materials.map(material => material.id).sort(), [...FOAMS].sort());
  assert.deepEqual(beds.tops.map(top => top.id), TOPS);
  for (const old of ["fit", "tailored", "bespoke"]) assert.equal(fs.existsSync(new URL(`../beds/${old}/index.html`, import.meta.url)), false, `beds/${old}/ is gone`);
});

test("every color in the scheme is set, and the three foams and three grays are all different", () => {
  const all = [COLORS.base, ...Object.values(COLORS.coil), ...Object.values(COLORS.foam), ...Object.values(COLORS.top)];
  for (const hex of all) assert.match(hex, /^#[0-9A-F]{6}$/);
  assert.equal(new Set(all).size, all.length);
  const tokens = read("css/tokens.css").toUpperCase();
  for (const hex of [...Object.values(COLORS.coil), ...Object.values(COLORS.foam)]) assert.ok(tokens.includes(hex), `${hex} is a design token`);
  const gray = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b) < 16; };
  for (const hex of Object.values(COLORS.coil)) assert.ok(gray(hex), `${hex} is a gray`);
});

test("no page or copy still names the old lineup", () => {
  const files = ["data/pages.json", "data/copy.json", "data/support.json", "data/store-desk.json", "index.html", "compare/index.html", "inside/index.html", "presets/index.html", "build/index.html", "shop/index.html", "help/faq/index.html", "how-to-build/index.html", "fit/index.html", "configure/index.html", ...beds.lines.map(line => `beds/${line.slug}/index.html`)];
  for (const file of files) {
    const text = read(file).replace(/img\/photos\/[\w.-]+/g, "");   // photo file names keep their old words
    for (const banned of [/\bTailored\b/, /\bBespoke\b/, /\bThe Fit\b/, /Naturals/, /Zoned comfort|Zoned support|Fully zoned/i, /comfort layer (one|two|1|2)/i, /beds\/(fit|tailored|bespoke)\//])
      assert.doesNotMatch(text, banned, file);
  }
});

test("the side drawn in blocks: gray coils, comfort in the foam's color, the top only when asked for", () => {
  const side = { support: ["Medium", "Firm", "Extra Firm"], comfort: ["Plush", "Medium", "Firm"] };
  const builder = cubeSlabsHtml(side, { foam: "latex" });
  assert.equal((builder.match(/class="slab /g) || []).length, 3, "base, support, comfort");
  assert.ok(!builder.includes("slab-top"), "a builder never shows the top");
  for (const gray of Object.values(COLORS.coil)) assert.ok(builder.includes(gray));
  assert.ok(builder.includes(COLORS.foam.latex));
  const finished = cubeSlabsHtml(side, { foam: ["latex", "memory", "hybrid"], top: "quilted" });
  assert.ok(finished.includes("slab-top is-whole") && finished.includes(COLORS.top.quilted));
  for (const foam of FOAMS) assert.ok(finished.includes(COLORS.foam[foam]));
});

test("care rules: each point changes what it says and nothing else", () => {
  const start = { comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] };
  assert.deepEqual(applyCare(start, []).changed, [[], [], []]);
  assert.deepEqual(applyCare(start, ["shoulders"]).comfort, ["Plush", "Medium", "Medium"]);
  assert.deepEqual(applyCare(start, ["hips"]).comfort, ["Medium", "Plush", "Medium"]);
  assert.deepEqual(applyCare(start, ["legs"]).comfort, ["Medium", "Medium", "Plush"]);
  assert.deepEqual(applyCare(start, ["joints"]).comfort, ["Plush", "Plush", "Plush"]);
  const back = applyCare(start, ["back"]);
  assert.deepEqual(back.support, ["Firm", "Extra Firm", "Firm"]);
  assert.deepEqual(back.comfort, start.comfort);
  assert.deepEqual(back.changed, [[], ["back"], []]);
  // a sore lower back wins over "softer at the hips": the hip block never ends on plush
  assert.equal(applyCare(start, ["hips", "back"]).comfort[1], "Medium");
  assert.equal(applyCare(start, ["joints", "back"]).comfort[1], "Medium");
  // neck: nothing firmer than medium at the shoulders, and the pillow matters
  const neck = applyCare({ comfort: ["Firm", "Firm", "Firm"], support: start.support }, ["neck"]);
  assert.deepEqual(neck.comfort, ["Medium", "Firm", "Firm"]);
  assert.equal(neck.pillow, true);
  // levels never leave the range we make, and unknown points are ignored
  assert.deepEqual(applyCare({ comfort: ["Plush", "Plush", "Plush"], support: ["Extra Firm", "Extra Firm", "Extra Firm"] }, CARE_POINTS).support, ["Extra Firm", "Extra Firm", "Extra Firm"]);
  assert.deepEqual(knownCare(["teeth", "back", "back"]), ["back"]);
  assert.deepEqual(applyCare(start, ["shoulders"]).foams, ["memory", null, null], "a care point suggests a foam for its own zone only");
  assert.equal(applyCare(start, ["injury"]).flag, true);
  assert.deepEqual(applyCare(start, ["injury"]).comfort, start.comfort);
});

test("every care point has its words on the screen, and the screen says it is not medical advice", () => {
  const care = copy.fit.v2.care;
  for (const point of CARE_POINTS) {
    assert.match(CARE_RULES[point].id, /^CARE-0\d$/);
    assert.ok(JSON.stringify(care).includes(`"${point}"`), `${point} is an answer on the care screen`);
  }
  assert.match(JSON.stringify(care), /not medical advice/i);
});
