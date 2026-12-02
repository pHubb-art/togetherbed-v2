/**
 * The Sleep Fit build sheet (js/shared/fit-sheet.js): what the saved PDF may and may not say,
 * and that the pattern printed on it is the bed drawn on it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sheetHtml, WORDS, FULLNESS as SHEET_FULLNESS } from "../js/shared/fit-sheet.js";
import { encodeBed, decodeBed } from "../js/shared/bed-code.js";
import { MODELS, FOAM_FULLNESS } from "../js/shared/lineup.js";

const copy = JSON.parse(fs.readFileSync(new URL("../data/copy.json", import.meta.url), "utf8"));
const people = [
  { comfort: ["Plush", "Medium", "Plush"], support: ["Medium", "Firm", "Medium"], weight: 128 },
  { comfort: ["Firm", "Firm", "Firm"], support: ["Firm", "Extra Firm", "Firm"], weight: 245 }
];
/* A mixed build: her side on the bed's own foam, his shoulders swapped to memory foam */
function buildFor(model, solo = false) {
  const own = MODELS[model].foam, swapped = ["memory", own, own];
  const sides = (solo ? [people[0], people[0]] : people).map((side, index) => ({ comfort: side.comfort, support: side.support, foams: index && !solo ? swapped : [own, own, own] }));
  const code = encodeBed({ sides, size: "Q", line: model, foams: sides.map(side => side.foams) });
  return { names: solo ? ["Elena"] : ["Elena", "Nico"], solo, sleeps: solo ? ["side"] : ["side", "back"], model, top: MODELS[model].top, size: "Q", sides, code, store: null, date: "December 2, 2026" };
}

test("the sheet never shows model numbers or words we do not use", () => {
  for (const model of [1, 2, 3]) for (const solo of [false, true]) {
    const html = sheetHtml(buildFor(model, solo), copy.fit.sheet), text = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ");
    for (const banned of [/\b1[.·]6[.·]1\b/, /\b6[.·]1[.·]1\b/, /\b6[.·]6[.·]6\b/, /\b161\b/, /\b611\b/, /\b666\b/, /\bTailored\b/, /\bBespoke\b/, /Naturals/, /toGether/, /compromise/i, /\bsettle/i, /meet in the middle/i, /undefined/, /\{\w+\}/])
      assert.doesNotMatch(text, banned, `model ${model}${solo ? " solo" : ""}`);
    assert.match(text, new RegExp(WORDS.models[model][1]));
  }
});

test("the pattern printed on the sheet decodes to the build it draws", () => {
  for (const model of [1, 2, 3]) {
    const build = buildFor(model), html = sheetHtml(build, copy.fit.sheet), bed = decodeBed(build.code);
    assert.ok(html.includes(build.code));
    assert.equal(bed.line, model);
    bed.sides.forEach((side, index) => { assert.deepEqual(side.comfort, build.sides[index].comfort); assert.deepEqual(side.support, build.sides[index].support); });
    // every level of the drawn build is written on the layer maps
    for (const side of build.sides) for (const level of [...side.comfort, ...side.support]) assert.ok(html.includes(`<b>${level}</b>`), level);
  }
});

test("the sheet names the bed's top and every foam in the build", () => {
  for (const model of [1, 2, 3]) {
    const build = buildFor(model), html = sheetHtml(build, copy.fit.sheet), bed = decodeBed(build.code);
    assert.ok(html.includes(copy.fit.sheet.tops[MODELS[model].top]), `model ${model}: its top`);
    assert.deepEqual(bed.foams, build.sides.map(side => side.foams));
    for (const foam of new Set(build.sides.flatMap(side => side.foams))) assert.ok(html.includes(copy.fit.sheet.materials[foam]), `model ${model}: ${foam}`);
  }
});

test("a sheet made from a pattern alone carries no 'Made for' line", () => {
  const html = sheetHtml({ ...buildFor(3), names: ["Left side", "Right side"], anonymous: true, sleeps: [] }, copy.fit.sheet);
  assert.ok(!html.includes("Made for"));
  assert.ok(html.includes(copy.fit.sheet.privacyAnonymous));
});

test("the sheet agrees with the site: same fullness, and copy.json holds its words", () => {
  assert.deepEqual(SHEET_FULLNESS, FOAM_FULLNESS);
  assert.deepEqual(copy.fit.sheet, WORDS);
});
