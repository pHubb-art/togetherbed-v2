/**
 * One recommendation, three beds: Fit and Tailored are worked out from the fully zoned (Bespoke) recommendation.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitToModel, sharedLevel, sideScore, layersOf, ZONE_WEIGHT } from "../js/fit/model-fit.js";
import { buildBed } from "../js/fit-page/build-bed.js";
import { newFlow } from "../js/fit-page/flow.js";

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const bedData = { ...read("data/beds.json"), bodies: read("data/fit-presets.json").bodies };

const light = { comfort: ["Plush", "Plush", "Medium"], support: ["Medium", "Medium", "Medium"], weight: 120 };
const heavy = { comfort: ["Firm", "Firm", "Firm"], support: ["Extra Firm", "Extra Firm", "Firm"], weight: 250 };

test("the zone weights of each layer add up to one", () => {
  for (const weights of Object.values(ZONE_WEIGHT)) assert.ok(Math.abs(weights.reduce((sum, each) => sum + each, 0) - 1) < 1e-9);
});

test("Bespoke keeps every sleeper's own blocks", () => {
  const { sides, shared } = fitToModel([light, heavy], 3);
  assert.deepEqual(sides[0], { comfort: light.comfort, support: light.support });
  assert.deepEqual(sides[1], { comfort: heavy.comfort, support: heavy.support });
  assert.deepEqual(shared, {});
});

test("Fit: one support sheet for the whole bed, comfort stays each sleeper's own", () => {
  const { sides, shared } = fitToModel([light, heavy], 1);
  assert.deepEqual(sides[0].support, sides[1].support);
  assert.equal(new Set(sides[0].support).size, 1);
  assert.deepEqual(sides[0].comfort, light.comfort);
  assert.deepEqual(sides[1].comfort, heavy.comfort);
  // light alone: Medium (0). heavy alone: 0.25*2 + 0.5*2 + 0.25*1 = 1.75. By weight: (0*120 + 1.75*250) / 370 = 1.18 -> Firm
  assert.equal(shared.support.level, "Firm");
  assert.deepEqual(shared.support.each, ["Medium", "Extra Firm"]);
  assert.ok(shared.support.share[1] > shared.support.share[0], "the heavier body counts for more");
});

test("Tailored: one comfort sheet, each sleeper counting the same; support stays each sleeper's own", () => {
  const { sides, shared } = fitToModel([light, heavy], 2);
  assert.deepEqual(sides[0].support, light.support);
  assert.deepEqual(sides[1].support, heavy.support);
  // light alone: 0.2 (Plush). heavy alone: 2 (Firm). The plain middle: 1.1 -> Medium
  assert.equal(shared.comfort.level, "Medium");
  assert.deepEqual(shared.comfort.share, [0.5, 0.5]);
  assert.deepEqual(sides[0].comfort, ["Medium", "Medium", "Medium"]);
  assert.deepEqual(sides[1].comfort, sides[0].comfort);
});

test("exactly half way goes firmer for support and softer for comfort", () => {
  const mixed = { comfort: ["Plush", "Medium", "Plush"], support: ["Medium", "Firm", "Medium"], weight: 160 };
  assert.equal(sideScore(mixed.support, "support"), 0.5);
  assert.equal(sharedLevel([{ levels: mixed.support, weight: 160 }], "support").level, "Firm");
  const even = [{ levels: ["Plush", "Plush", "Plush"] }, { levels: ["Medium", "Medium", "Medium"] }];
  assert.equal(sharedLevel(even, "comfort").level, "Plush");
});

test("a sleeper on their own: the sheet comes from their three zones", () => {
  const { sides, shared } = fitToModel([heavy], 1);
  assert.equal(sides.length, 1);
  assert.equal(shared.support.level, "Extra Firm");
  assert.equal(shared.support.each.length, 1);
});

test("a sheet picked by hand wins, and says so", () => {
  const { sides, shared } = fitToModel([light, heavy], 1, { support: "Extra Firm" });
  assert.equal(sides[0].support[0], "Extra Firm");
  assert.equal(shared.support.byHand, true);
  assert.equal(shared.support.recommended, "Firm");
  assert.equal(fitToModel([light, heavy], 1, { support: "Firm" }).shared.support.byHand, false);
});

test("the model says which layers are sheets", () => {
  assert.deepEqual(layersOf(1), { support: "sheet", comfort: "zones", top: "sheet" });
  assert.deepEqual(layersOf(2), { support: "zones", comfort: "sheet", top: "sheet" });
  assert.deepEqual(layersOf(3), { support: "zones", comfort: "zones", top: "zones" });
});

/* ---------- Through the fitting: the same answers on all three beds ---------- */

const couple = bed => ({ ...newFlow(), screen: "result", together: true, picked: bed, model: { bed, size: "Q" },
  answers: [
    { how: "details", figure: "w", height: 64, weight: 128, sits: "Hips", usual: "side", also: [], feel: "softer", allergies: [] },
    { how: "details", figure: "m", height: 73, weight: 245, sits: "Middle", usual: "back", also: [], feel: "firmer", allergies: [] }
  ] });

test("the fitting: Fit and Tailored are worked out from the Bespoke recommendation", () => {
  const bespoke = buildBed(couple("bespoke"), bedData), fit = buildBed(couple("fit"), bedData), tailored = buildBed(couple("tailored"), bedData);
  for (const index of [0, 1]) {
    assert.deepEqual(fit.sides[index].comfort, bespoke.sides[index].comfort, "Fit keeps each sleeper's comfort blocks");
    assert.deepEqual(tailored.sides[index].support, bespoke.sides[index].support, "Tailored keeps each sleeper's support blocks");
    assert.deepEqual(fit.sides[index].own, { comfort: bespoke.sides[index].comfort, support: bespoke.sides[index].support });
  }
  assert.deepEqual(fit.sides[0].support, fit.sides[1].support);
  assert.deepEqual(tailored.sides[0].comfort, tailored.sides[1].comfort);
  assert.ok(fit.shared.support && !fit.shared.comfort);
  assert.ok(tailored.shared.comfort && !tailored.shared.support);
  assert.deepEqual(bespoke.shared, {});
});

test("the fitting: changing the table changes all three beds", () => {
  const firmer = structuredClone(bedData);
  for (const body of firmer.bodies) for (const pose of Object.values(body.levels)) for (const zone of pose) zone[1] = "Extra Firm";
  for (const bed of ["fit", "tailored", "bespoke"]) {
    const built = buildBed(couple(bed), firmer);
    assert.deepEqual(built.sides.map(side => side.support), [["Extra Firm", "Extra Firm", "Extra Firm"], ["Extra Firm", "Extra Firm", "Extra Firm"]], bed);
  }
});

test("the fitting: a shared sheet changed by hand moves both sides and leaves each sleeper's own blocks alone", () => {
  const before = buildBed(couple("fit"), bedData);
  const after = buildBed({ ...couple("fit"), shared: { support: "Medium" } }, bedData);
  assert.deepEqual(after.sides.map(side => side.support[1]), ["Medium", "Medium"]);
  assert.deepEqual(after.sides.map(side => side.comfort), before.sides.map(side => side.comfort));
  assert.equal(after.shared.support.recommended, before.shared.support.level);
});

test("the fitting: just me fills both sides with one build", () => {
  const solo = buildBed({ ...couple("fit"), together: false, solo: true }, bedData);
  assert.deepEqual(solo.sides[0].support, solo.sides[1].support);
  assert.deepEqual(solo.sides[0].comfort, solo.sides[1].comfort);
  assert.equal(solo.shared.support.each.length, 1);
});
