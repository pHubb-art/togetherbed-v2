import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeBed, decodeBed, tidyCode } from "../js/shared/bed-code.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../js/fit/constants.js";

const side = (comfort, support) => ({ comfort, support });
const elena = side(["Plush", "Medium", "Plush"], ["Medium", "Firm", "Medium"]);
const nico = side(["Medium", "Medium", "Firm"], ["Firm", "Extra Firm", "Firm"]);

test("a bed code reads back as the same bed", () => {
  const code = encodeBed({ sides: [elena, nico], cover: "naturals", size: "K" });
  assert.match(code, /^[0-9A-Z]{3}-[0-9A-Z]{3}$/);
  const bed = decodeBed(code);
  assert.deepEqual(bed.sides, [elena, nico]);
  assert.equal(bed.cover, "naturals");
  assert.equal(bed.size, "K");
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

test("typed loosely, it still reads: lower case, spaces, O for 0, I or L for 1", () => {
  const code = encodeBed({ sides: [elena, nico] });
  const loose = code.toLowerCase().replace("-", " ").replace(/0/g, "o").replace(/1/g, "l");
  assert.equal(decodeBed(loose)?.code, code);
  assert.equal(tidyCode(" k7m-4q2 "), "K7M4Q2");
});

test("a one-character typo almost never reads as another bed", () => {
  const code = encodeBed({ sides: [elena, nico] }).replace("-", "");
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let typos = 0, accepted = 0;
  for (let index = 0; index < 6; index++) for (const char of alphabet) {
    if (char === code[index]) continue;
    typos++;
    if (decodeBed(code.slice(0, index) + char + code.slice(index + 1))) accepted++;
  }
  assert.ok(accepted / typos < 0.05, `${accepted} of ${typos} typos read as a bed`);
});

test("nonsense is not a bed", () => {
  for (const typed of ["", "ABC", "ABCDEFG", "!!!-???", "UUU-UUU"]) assert.equal(decodeBed(typed), null);
  assert.equal(encodeBed({ sides: [side(["Soft", "Medium", "Firm"], ["Medium", "Firm", "Firm"])] }), null);
});
