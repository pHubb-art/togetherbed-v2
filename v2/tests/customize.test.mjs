/**
 * Customize your own (configure/): the build made by hand, its price and its pattern.
 *   npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { newBuild, validBuild, withStart, withTop, withSize, withFoam, withLevel, withPartner, withStep, stepsFor, lineOf, priceOf, patternOf, supportNote } from "../js/configure/builder.js";
import { decodeBed } from "../js/shared/bed-code.js";

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const beds = JSON.parse(read("data/beds.json")), pages = JSON.parse(read("data/pages.json"));
const pricing = { ...beds.pricing, base: beds.lines.find(line => line.id === 1).fromPrice };
const price = build => priceOf(build, pricing, beds.sizes).price;
const started = () => withStart(newBuild(), 0, { from: "fresh" });

test("the three beds, built by hand, cost what their pages say", () => {
  for (const line of beds.lines) {
    const build = withTop(started(), line.id);
    assert.equal(build.sides[0].foams[0], line.foam, `${line.name}: the foam follows the top until one is picked`);
    assert.equal(price(build), line.fromPrice, line.name);
    assert.equal(lineOf(build), line.id);
  }
  assert.deepEqual(beds.lines.map(line => line.fromPrice), [2999, 3499, 3999]);
});

test("the price follows every pick: the top by the bed, the foam by the zone", () => {
  let build = withTop(started(), 1);                        // Hybrid top, hybrid foam everywhere
  assert.equal(price(build), 2999);
  build = withFoam(build, 0, "memory", 1);                  // one sleeper: one zone is that zone on both sides
  assert.equal(price(build), 2999 + 2 * 50);
  build = withFoam(build, 0, "latex");                      // the whole bed in latex
  assert.equal(price(build), 2999 + 6 * 100);
  build = withTop(build, 3);                                // a picked foam stays when the top changes
  assert.equal(build.sides[0].foams[0], "latex");
  assert.equal(price(build), 3999);
  build = withFoam(withPartner(build, true), 1, "hybrid");  // a partner takes hybrid foam on their side
  assert.equal(price(build), 3999 - 3 * 100);
  build = withFoam(build, 1, "memory", 0);                  // and memory foam under their shoulders only
  assert.equal(price(build), 3999 - 300 + 50);
  assert.equal(price(withSize(withPartner(build, false), "K")), 4999);   // a King Natural: $800 more for the bed, and every step up costs 1.2 times the queen step
});

test("one sleeper changes the whole bed; a partner's side is their own", () => {
  let build = withLevel(started(), 0, "support", null, "Extra Firm");
  assert.deepEqual(build.sides[1].support, ["Extra Firm", "Extra Firm", "Extra Firm"]);
  build = withPartner(build, true);
  assert.equal(build.showing, 1);
  assert.equal(build.started[1], false, "the partner starts with their own first card");
  build = withLevel(withStart(build, 1, { from: "fresh" }), 1, "comfort", 0, "Plush");
  assert.deepEqual(build.sides[1].comfort, ["Plush", "Medium", "Medium"]);
  assert.deepEqual(build.sides[0].comfort, ["Medium", "Medium", "Medium"], "the first side is untouched");
  assert.equal(withSize(build, "X").size, "Q", "Twin XL is a bed for one");
  assert.deepEqual(withPartner(build, false).sides[1].comfort, build.sides[0].comfort, "back to one sleeper: one build again");
});

test("the cards go top, foam, support, firmness, done; the partner skips the top", () => {
  assert.deepEqual(stepsFor(0), ["top", "foam", "support", "firmness", "done"]);
  assert.deepEqual(stepsFor(1), ["foam", "support", "firmness", "done"]);
  let build = started();
  assert.equal(build.step[0], "top");
  build = withStep(withStep(build, 0, 1), 0, 1);
  assert.equal(build.step[0], "support");
  assert.equal(withStep(build, 0, -1).step[0], "foam");
  assert.equal(withStep(build, 0, "done").step[0], "done");
  assert.equal(withStep(withStep(build, 0, "done"), 0, 1).step[0], "done", "nothing after done");
  assert.equal(withStep(build, 1, "top").step[1], build.step[1], "the top is not the partner's card");
});

test("the pattern opens the same bed again", () => {
  let build = withFoam(withTop(started(), 3), 0, "memory", 2);
  build = withLevel(withStart(withPartner(build, true), 1, { from: "fresh" }), 1, "support", 1, "Extra Firm");
  const bed = decodeBed(patternOf(build));
  assert.equal(bed.line, 3);
  for (const side of [0, 1]) {
    assert.deepEqual(bed.sides[side].comfort, build.sides[side].comfort);
    assert.deepEqual(bed.sides[side].support, build.sides[side].support);
    assert.deepEqual(bed.foams[side], build.sides[side].foams);
  }
});

test("starting from a fitting or a person keeps what was recommended, and only softer support is called out", () => {
  const levels = { support: ["Firm", "Extra Firm", "Firm"], comfort: ["Plush", "Medium", "Medium"] };
  let build = withStart(newBuild(), 0, { from: "preset", levels });
  assert.deepEqual(build.sides[0].support, levels.support);
  assert.deepEqual(build.sides[0].fit, levels);
  assert.equal(supportNote(build.sides[0]), null);
  build = withLevel(build, 0, "comfort", null, "Firm");
  assert.equal(supportNote(build.sides[0]), null, "comfort is preference");
  assert.equal(supportNote(withLevel(build, 0, "support", 1, "Medium").sides[0]), "softer");
  assert.equal(supportNote(started().sides[0]), null, "started fresh: nothing was recommended");
});

test("a saved build is only reused if it has today's shape", () => {
  assert.ok(validBuild(JSON.parse(JSON.stringify(started()))));
  assert.equal(validBuild({ ...started(), top: "smooth" }), false);
  assert.equal(validBuild(null), false);
});

test("the page's words are customer words: both ways in are named, nothing internal shows", () => {
  const text = JSON.stringify(pages.customizePage), html = read("configure/index.html"), copy = JSON.parse(read("data/copy.json"));
  assert.equal(copy.nav.manual, "Customize your own");
  assert.equal(copy.nav.build, "Get fitted");
  assert.match(html, /Get fitted/);
  for (const banned of [/compromise/i, /\bsettle\b/i, /\b(666|161|611)\b/, /Build it yourself/, /Build your bed/]) { assert.doesNotMatch(text, banned); assert.doesNotMatch(html, banned); }
  for (const id of [1, 2, 3]) assert.ok(pages.customizePage.top.options[id], `top ${id} has its words`);
});
