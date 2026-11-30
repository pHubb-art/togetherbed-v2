import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeBed, decodeBed, tidyCode, MODEL_LAYERS } from "../js/shared/bed-code.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../js/fit/constants.js";

const side = (comfort, support) => ({ comfort, support });
const elena = side(["Plush", "Medium", "Plush"], ["Medium", "Firm", "Medium"]);
const nico = side(["Medium", "Medium", "Firm"], ["Firm", "Extra Firm", "Firm"]);
const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

test("a pattern is nine characters in three groups and reads back as the same bed", () => {
  const code = encodeBed({ sides: [elena, nico], cover: "naturals", size: "K", line: 3 });
  assert.match(code, /^[0-9A-Z]{3}-[0-9A-Z]{3}-[0-9A-Z]{3}$/);
  const bed = decodeBed(code);
  assert.deepEqual(bed.sides, [elena, nico]);
  assert.equal(bed.cover, "naturals");
  assert.equal(bed.size, "K");
  assert.equal(bed.line, 3);
  assert.equal(bed.layers, "ZZZ");
  assert.equal(bed.version, 2);
  assert.deepEqual(bed.foams, [["latex", "latex", "latex"], ["latex", "latex", "latex"]]);
});

test("the model is in the code: which layers are one piece and which are zoned", () => {
  assert.deepEqual(MODEL_LAYERS, { 1: "SZS", 2: "ZSS", 3: "ZZZ" });
  for (const line of [1, 2, 3]) assert.equal(decodeBed(encodeBed({ sides: [elena, nico], line })).line, line);
  // left out, the model is worked out from the levels
  const fit = side(["Plush", "Medium", "Plush"], ["Firm", "Firm", "Firm"]);
  assert.equal(decodeBed(encodeBed({ sides: [fit, fit] })).line, 1);
  assert.equal(decodeBed(encodeBed({ sides: [elena, nico] })).line, 3);
});

test("each block's foam survives the trip", () => {
  const foams = [["memory", "hybrid", "memory"], ["hybrid", "hybrid", "memory"]];
  assert.deepEqual(decodeBed(encodeBed({ sides: [elena, nico], cover: "performance", foams })).foams, foams);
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

test("codes don't all start the same way", () => {
  const starts = new Set();
  for (const comfort of COMFORT_LEVELS) for (const support of SUPPORT_LEVELS) starts.add(encodeBed({ sides: [side([comfort, comfort, comfort], [support, support, support])] }).slice(0, 3));
  assert.ok(starts.size >= 8, `${starts.size} different starts for 9 beds`);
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
  assert.equal(read.cover, "naturals");
  assert.equal(read.size, "K");
  assert.equal(read.version, 1);
  assert.equal(read.line, 3);
});

test("nonsense is not a bed", () => {
  for (const typed of ["", "ABC", "ABCDEFG", "!!!-???", "UUU-UUU", "UUU-UUU-UUU", "ABCD-EFGH"]) assert.equal(decodeBed(typed), null);
  assert.equal(encodeBed({ sides: [side(["Soft", "Medium", "Firm"], ["Medium", "Firm", "Firm"])] }), null);
});
