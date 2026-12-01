/**
 * The Sleep Fit build sheet (js/shared/fit-sheet.js): what the saved PDF may and may not say,
 * and that the pattern printed on it is the bed drawn on it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sheetHtml, WORDS, MODEL_LAYERS as SHEET_LAYERS, FULLNESS as SHEET_FULLNESS } from "../js/shared/fit-sheet.js";
import { encodeBed, decodeBed } from "../js/shared/bed-code.js";
import { MODEL_LAYERS, fitToModel } from "../js/fit/model-fit.js";
import { FULLNESS } from "../js/shared/block-bed.js";

const copy = JSON.parse(fs.readFileSync(new URL("../data/copy.json", import.meta.url), "utf8"));
const own = [
  { comfort: ["Plush", "Medium", "Plush"], support: ["Medium", "Firm", "Medium"], weight: 128 },
  { comfort: ["Firm", "Firm", "Firm"], support: ["Firm", "Extra Firm", "Firm"], weight: 245 }
];
const foams = [["memory", "memory", "memory"], ["hybrid", "hybrid", "hybrid"]];

function buildFor(model, solo = false) {
  const people = solo ? [own[0]] : own, fitted = fitToModel(people, model).sides;
  const sides = (solo ? [fitted[0], fitted[0]] : fitted).map((side, index) => ({ ...side, foams: model === 2 ? foams[0] : foams[solo ? 0 : index] }));
  const code = encodeBed({ sides, cover: "performance", size: "Q", line: model, foams: sides.map(side => side.foams) });
  return { names: solo ? ["Elena"] : ["Elena", "Nico"], solo, sleeps: solo ? ["side"] : ["side", "back"], model, cover: "performance", size: "Q", sides, code, store: null, date: "December 1, 2026" };
}

test("the sheet never shows model numbers or words we do not use", () => {
  for (const model of [1, 2, 3]) for (const solo of [false, true]) {
    const html = sheetHtml(buildFor(model, solo), copy.fit.sheet), text = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ");
    for (const banned of [/\b1[.·]6[.·]1\b/, /\b6[.·]1[.·]1\b/, /\b6[.·]6[.·]6\b/, /\b161\b/, /\b611\b/, /\b666\b/, /toGether/, /compromise/i, /\bsettle/i, /meet in the middle/i, /undefined/, /\{\w+\}/])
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

test("a couple's one-piece layers say they are shared; one sleeper's do not", () => {
  assert.ok(sheetHtml(buildFor(1), copy.fit.sheet).includes(copy.fit.sheet.layerHow.shared));
  assert.ok(!sheetHtml(buildFor(1, true), copy.fit.sheet).includes(copy.fit.sheet.layerHow.shared));
  assert.ok(!sheetHtml(buildFor(3), copy.fit.sheet).includes(copy.fit.sheet.layerHow.shared));
});

test("a sheet made from a pattern alone carries no 'Made for' line", () => {
  const html = sheetHtml({ ...buildFor(3), names: ["Left side", "Right side"], anonymous: true, sleeps: [] }, copy.fit.sheet);
  assert.ok(!html.includes("Made for"));
  assert.ok(html.includes(copy.fit.sheet.privacyAnonymous));
});

test("the sheet agrees with the site: same layers per model, same fullness, and copy.json holds its words", () => {
  assert.deepEqual(SHEET_LAYERS, MODEL_LAYERS);
  assert.deepEqual(SHEET_FULLNESS, FULLNESS);
  assert.deepEqual(copy.fit.sheet, WORDS);
});
