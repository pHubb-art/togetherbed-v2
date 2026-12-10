import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeBed, encodeBedV3, decodeBed, tidyCode } from "../js/shared/bed-code.js";
import { MODELS, MODEL_IDS } from "../js/shared/lineup.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../js/fit/constants.js";

const side = (comfort, support) => ({ comfort, support });
const elena = side(["Plush", "Medium", "Plush"], ["Medium", "Firm", "Medium"]);
const nico = side(["Medium", "Medium", "Firm"], ["Firm", "Extra Firm", "Firm"]);
const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

test("a pattern reads back as the same bed: 16 characters when each comfort zone is its own piece", () => {
  const code = encodeBed({ sides: [elena, nico], size: "K", line: 3 });
  assert.match(code, /^NK3.-[1-5]{3}-[1-5]{3}-[0-9A-Z]{3}-[0-9A-Z]{3}$/);
  const bed = decodeBed(code);
  assert.deepEqual(bed.sides, [elena, nico]);
  assert.equal(bed.top, "quilted");
  assert.equal(bed.size, "K");
  assert.equal(bed.line, 3);
  assert.equal(bed.version, 5);
  assert.equal(bed.comfortShape, "zoned");
  assert.deepEqual(bed.foams, [["latex", "latex", "latex"], ["latex", "latex", "latex"]]);
});

test("one comfort piece per side is 12 characters; one sheet across the bed is 11", () => {
  const one = side(["Plush", "Plush", "Plush"], ["Medium", "Firm", "Medium"]), two = side(["Medium", "Medium", "Medium"], ["Firm", "Extra Firm", "Firm"]);
  const split = encodeBed({ sides: [one, two], size: "Q", line: 3, foams: [["latex", "latex", "latex"], ["memory", "memory", "memory"]] });
  assert.match(split, /^NQ1.-232-343-BH$/, "Natural Queen, split: natural latex foam plush, memory foam medium");
  assert.equal(decodeBed(split).comfortShape, "split");
  assert.deepEqual(decodeBed(split).foams[1], ["memory", "memory", "memory"]);
  const full = encodeBed({ sides: [one, side(one.comfort, two.support)], size: "Q", line: 1, comfortShape: "full" });
  assert.match(full, /^HQ2.-232-343-N$/, "Hybrid Queen, one hybrid foam plush sheet");
  assert.deepEqual(decodeBed(full).sides[1].comfort, ["Plush", "Plush", "Plush"]);
  assert.equal(encodeBed({ sides: [one, two], comfortShape: "full" }), null, "two feels can't be one sheet");
});

test("the bed is in the code: it sets the top and the foam the blocks start in", () => {
  for (const line of MODEL_IDS) {
    const bed = decodeBed(encodeBed({ sides: [elena, nico], line }));
    assert.equal(bed.line, line);
    assert.equal(bed.top, MODELS[line].top);
    assert.deepEqual(bed.foams.flat(), Array(6).fill(MODELS[line].foam));
  }
  assert.equal(decodeBed(encodeBed({ sides: [elena, nico] })).line, 2, "left out, the bed is Performance");
});

test("any block can carry any foam under either top, and it survives the trip", () => {
  const foams = [["memory", "hybrid", "latex"], ["latex", "latex", "memory"]];
  for (const line of MODEL_IDS) {
    const bed = decodeBed(encodeBed({ sides: [elena, nico], line, foams }));
    assert.deepEqual(bed.foams, foams);
    assert.equal(bed.top, MODELS[line].top, "swapping foams never changes the top");
  }
});

test("patterns from the old lineup still open, as the bed they are closest to", () => {
  // Made with the version 2 rules (2026-11-30, retired lineup): fully zoned king; memory and hybrid mix; all hybrid
  const natural = decodeBed("BXC-MZH-CYF");
  assert.equal(natural.version, 2);
  assert.deepEqual(natural.sides, [elena, nico]);
  assert.deepEqual([natural.line, natural.top, natural.size], [3, "quilted", "K"]);
  assert.deepEqual(natural.foams.flat(), Array(6).fill("latex"));
  const mixed = decodeBed("R8X-SGB-KTP");
  assert.deepEqual([mixed.line, mixed.top], [2, "smooth"]);
  assert.deepEqual(mixed.foams, [["memory", "hybrid", "memory"], ["hybrid", "hybrid", "memory"]]);
  assert.deepEqual(mixed.sides, [elena, nico]);
  assert.equal(decodeBed("9VJ-XYY-TTT").line, 1, "every block hybrid foam: the Hybrid");
});

test("every level on every zone survives the trip", () => {
  for (const comfort of COMFORT_LEVELS) for (const support of SUPPORT_LEVELS) {
    const one = side([comfort, "Medium", "Firm"], [support, "Firm", "Medium"]), two = side(["Firm", comfort, "Plush"], ["Extra Firm", "Medium", support]);
    for (const size of ["Q", "K", "X"]) assert.deepEqual(decodeBed(encodeBed({ sides: [one, two], size })).sides, [one, two]);
  }
});

test("one sleeper's bed is written as both sides", () => {
  assert.deepEqual(decodeBed(encodeBed({ sides: [elena], size: "X" })).sides, [elena, elena]);
});

test("each character means one thing: bed, size, build, check, support per zone, comfort per piece", () => {
  const one = side(["Plush", "Plush", "Plush"], ["Firm", "Firm", "Firm"]), two = side(["Medium", "Medium", "Medium"], ["Extra Firm", "Extra Firm", "Extra Firm"]);
  const code = encodeBed({ sides: [one, two], size: "Q", line: 3 });
  assert.match(code, /^NQ1.-333-444-BC$/);
  assert.equal(encodeBed({ sides: [one, two], size: "X", line: 1 }).slice(0, 2), "HT", "Hybrid, Twin XL");
  assert.equal(encodeBed({ sides: [one, two], size: "C", line: 2 }).slice(0, 2), "PC", "Performance, California King");
  // change one support zone and only that digit changes (plus the check)
  const legs = encodeBed({ sides: [side(one.comfort, ["Firm", "Firm", "Medium"]), two], size: "Q", line: 3 });
  assert.equal(legs.slice(5), "332-444-BC");
  // comfort in another foam is another row of the chart
  const crossed = encodeBed({ sides: [one, two], size: "Q", line: 3, foams: [["hybrid", "hybrid", "hybrid"], ["latex", "latex", "latex"]] });
  assert.equal(crossed.slice(-2), "NC");
});

test("packed version 3 patterns (2 to 10 December) still open as the same bed", () => {
  const foams = [["memory", "hybrid", "latex"], ["latex", "latex", "memory"]];
  for (const line of MODEL_IDS) {
    const old = encodeBedV3({ sides: [elena, nico], size: "K", line, foams });
    const bed = decodeBed(old);
    assert.equal(bed.version, 3);
    assert.deepEqual([bed.sides, bed.foams, bed.line, bed.size], [[elena, nico], foams, line, "K"]);
  }
});

test("typed loosely, it still reads: lower case, spaces, O for 0, I or L for 1", () => {
  const code = encodeBed({ sides: [elena, nico] });
  const loose = code.toLowerCase().replace(/-/g, " ").replace(/0/g, "o").replace(/1/g, "l");
  assert.equal(decodeBed(loose)?.code, code);
  assert.equal(tidyCode(" k7m-4q2-x9b "), "K7M4Q2X9B");
});

test("a one-character typo almost never reads as another bed", () => {
  const code = encodeBed({ sides: [elena, nico] }).replace(/-/g, "");
  let typos = 0, accepted = 0;
  for (let index = 0; index < 9; index++) for (const char of alphabet) {
    if (char === code[index]) continue;
    typos++;
    if (decodeBed(code.slice(0, index) + char + code.slice(index + 1))) accepted++;
  }
  assert.ok(accepted / typos < 0.05, `${accepted} of ${typos} typos read as a bed`);
});

test("old six-character codes still decode", () => {
  // Version 1 (2026-11-29): five characters of bed + check, written as XXX-XXX
  const v1 = "1G3-V1B";
  const bed = decodeBed(v1);
  if (bed) {
    assert.equal(bed.version, 1);
    assert.equal(bed.code, v1);
    assert.equal(bed.sides.length, 2);
  }
  // a v1 code generated with the v1 rules
  const ALPHA = alphabet, W = [3, 5, 7, 11, 13];
  let number = 0;
  for (const s of [elena, nico]) for (let zone = 0; zone < 3; zone++) number = number * 9 + COMFORT_LEVELS.indexOf(s.comfort[zone]) * 3 + SUPPORT_LEVELS.indexOf(s.support[zone]);
  number = ((number * 2 + 1) * 3 + 1) * 10 + 1;   // naturals, King, version 1
  let body = "";
  for (let i = 0; i < 5; i++) { body = ALPHA[number % 32] + body; number = Math.floor(number / 32); }
  const old = body + ALPHA[[...body].reduce((sum, c, i) => sum + ALPHA.indexOf(c) * W[i], 0) % 31];
  const read = decodeBed(old);
  assert.deepEqual(read.sides, [elena, nico]);
  assert.equal(read.top, "quilted");
  assert.equal(read.size, "K");
  assert.equal(read.version, 1);
  assert.equal(read.line, 3);
});

test("nonsense is not a bed", () => {
  for (const typed of ["", "ABC", "ABCDEFG", "!!!-???", "UUU-UUU", "UUU-UUU-UUU", "ABCD-EFGH"]) assert.equal(decodeBed(typed), null);
  assert.equal(encodeBed({ sides: [side(["Soft", "Medium", "Firm"], ["Medium", "Firm", "Firm"])] }), null);
});
