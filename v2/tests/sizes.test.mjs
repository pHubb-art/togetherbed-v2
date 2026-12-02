/**
 * Sizes and the price that follows them (Patrick, 2026-12-02): four sizes, three beds, one price function.
 *   node --test tests/
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bedPrice, topStep, foamStep } from "../js/shared/lineup.js";
import { encodeBed, decodeBed } from "../js/shared/bed-code.js";
import { newBuild, withStart, withSize, withFoam, withTop, priceOf } from "../js/configure/builder.js";

const beds = JSON.parse(readFileSync(new URL("../data/beds.json", import.meta.url), "utf8"));
const base = beds.lines.find(line => line.id === 1).fromPrice, size = id => beds.sizes.find(each => each.id === id);
const price = (line, id) => bedPrice(line, null, beds.pricing, base, size(id));

test("the price table: three beds in four sizes", () => {
  assert.deepEqual([1, 2, 3].map(line => price(line, "Q")), [2999, 3499, 3999]);
  assert.deepEqual([1, 2, 3].map(line => price(line, "K")), [3799, 4399, 4999]);
  assert.deepEqual([1, 2, 3].map(line => price(line, "C")), [3799, 4399, 4999]);
  assert.deepEqual([1, 2, 3].map(line => price(line, "X")), [2099, 2399, 2699]);
});

test("a Twin XL is half of a King plus $400, for every bed", () => {
  for (const line of [1, 2, 3]) assert.equal(price(line, "X"), Math.floor((price(line, "K") + 400) / 2));
});

test("the upgrade steps follow the size: wider blocks cost more, a one-sided bed has half a top", () => {
  assert.deepEqual(["Q", "K", "C", "X"].map(id => topStep(2, beds.pricing, size(id))), [200, 240, 240, 120]);
  assert.deepEqual(["Q", "K", "C", "X"].map(id => foamStep("memory", beds.pricing, size(id))), [50, 60, 60, 60]);
  assert.deepEqual(["Q", "K", "C", "X"].map(id => foamStep("latex", beds.pricing, size(id))), [100, 120, 120, 120]);
});

test("the builder prices a King and a Twin XL by their own steps", () => {
  let build = withTop(withStart(newBuild(), 0, { from: "fresh" }), 1);
  build = withFoam(withSize(build, "K"), 0, "memory", 1);                          // one sleeper, one zone: both sides
  assert.equal(priceOf(build, { ...beds.pricing, base }, beds.sizes).price, 3799 + 2 * 60);
  build = withSize(build, "X");                                                    // a Twin XL has that zone once
  assert.equal(priceOf(build, { ...beds.pricing, base }, beds.sizes).price, 2099 + 60);
});

test("every size fits in a pattern and comes back out", () => {
  const side = { comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] };
  for (const each of beds.sizes) assert.equal(decodeBed(encodeBed({ sides: [side, side], size: each.id, line: 2 }))?.size, each.id);
});
