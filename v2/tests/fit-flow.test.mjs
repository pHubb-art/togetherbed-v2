import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { newFlow, nextScreen, previousScreen, withAnswer, skipToResult, continueSolo, progress } from "../js/fit-page/flow.js";
import { buildBed } from "../js/fit-page/build-bed.js";

const beds = JSON.parse(fs.readFileSync(new URL("../data/beds.json", import.meta.url), "utf8"));

test("the full two-person path visits every screen in order", () => {
  let flow = newFlow();
  const seen = [];
  for (let step = 0; step < 40 && flow.screen !== "result"; step++) { seen.push(`${flow.screen}${flow.sleeper}`); flow = nextScreen(flow); }
  const each = ["how", "body", "shape", "match", "sleep", "feel", "care", "allergy"];
  assert.deepEqual(seen, ["intro0", "who0", "bed0", ...each.map(screen => screen + 0), "partner0", ...each.map(screen => screen + 1), "materials1", "comfort1"]);
  assert.equal(flow.screen, "result");
});

test("back from every screen returns to the screen before it", () => {
  let flow = newFlow();
  while (flow.screen !== "result") {
    const next = nextScreen(flow), back = previousScreen(next);
    assert.equal(back.screen, flow.screen);
    assert.equal(back.sleeper, flow.sleeper);
    flow = next;
  }
});

test("progress only ever moves forward", () => {
  let flow = newFlow(), last = -1;
  while (flow.screen !== "result") { assert.ok(progress(flow) > last); last = progress(flow); flow = nextScreen(flow); }
  assert.equal(progress(flow), 1);
});

test("answers are stored for the sleeper on screen only", () => {
  let flow = withAnswer({ ...newFlow(), screen: "sleep", sleeper: 1 }, "usual", "side");
  assert.equal(flow.answers[1].usual, "side");
  assert.equal(flow.answers[0].usual, null);
});

test("two different sleepers get two different sides", () => {
  let flow = newFlow();
  flow.answers = [{ pose: "side", build: "lighter", pain: ["shoulders"] }, { pose: "stomach", build: "heavier", pain: ["back"] }];
  const bed = buildBed({ ...flow, screen: "result" }, beds);
  assert.equal(bed.sameBothSides, false);
  assert.ok(bed.line.name);
  bed.sides.forEach(side => assert.ok(side.prebuild.name));
});

test("skip and solo give a mirrored bed", () => {
  assert.equal(buildBed(skipToResult(newFlow()), beds).sameBothSides, true);
  const solo = continueSolo(withAnswer({ ...newFlow(), screen: "pose" }, "pose", "side"));
  assert.equal(buildBed(solo, beds).sameBothSides, true);
});

test("engineer path: questions end on the tuning screen, then the result", async () => {
  const { startEngineer } = await import("../js/fit-page/flow.js");
  let flow = startEngineer(newFlow());
  assert.equal(flow.screen, "who");
  for (let step = 0; step < 40 && flow.screen !== "tune"; step++) flow = nextScreen(flow);
  assert.equal(flow.screen, "tune");
  assert.equal(nextScreen(flow).screen, "result");
  assert.equal(previousScreen(flow).screen, "result");
});

test("changing one block by hand changes only that block and can be undone", async () => {
  const { openTuning, withZoneLevel, resetTuning } = await import("../js/fit-page/flow.js");
  let flow = newFlow();
  flow.answers = [{ pose: "side", build: "lighter", pain: [] }, { pose: "back", build: "average", pain: [] }];
  flow = openTuning({ ...flow, screen: "result" });
  const before = buildBed(flow, beds);
  const other = before.sides[0].comfort[1] === "Firm" ? "Plush" : "Firm";
  flow = withZoneLevel(flow, 0, "comfort", 1, other, before.sides[0]);
  const after = buildBed(flow, beds);
  assert.equal(after.sides[0].comfort[1], other);
  assert.equal(after.sides[0].comfort[0], before.sides[0].comfort[0]);
  assert.deepEqual(after.sides[0].support, before.sides[0].support);
  assert.deepEqual(after.sides[1].comfort, before.sides[1].comfort);
  assert.equal(after.sides[0].isTuned, true);
  assert.ok(after.sides[0].hint);
  assert.deepEqual(buildBed(resetTuning(flow, 0), beds).sides[0].comfort, before.sides[0].comfort);
});

test("changing a block by hand never changes which bed it is", async () => {
  const { withZoneLevel, withBedPick } = await import("../js/fit-page/flow.js");
  let flow = withBedPick(skipToResult(newFlow()), "natural");
  const side = buildBed(flow, beds).sides[0];
  flow = withZoneLevel(flow, 0, "support", 0, side.support[0] === "Medium" ? "Extra Firm" : "Medium", side);
  const bed = buildBed(flow, beds);
  assert.equal(bed.line.slug, "natural");
  assert.equal(bed.sides[0].isTuned, true);
});

test("height and weight sharpen the sleeper, and old saved flows still build", async () => {
  const { withBody } = await import("../js/fit-page/flow.js");
  let flow = { ...newFlow(), screen: "result" };
  flow.answers = [{ pose: "side", build: "average", pain: [] }, { pose: "side", build: "average", pain: [] }];
  flow = withBody(flow, 0, { height: 74, weight: 260 });
  const bed = buildBed(flow, beds);
  assert.deepEqual(bed.sides[0].sleeper, { height: 74, weight: 260 });
  assert.notDeepEqual(bed.sides[1].sleeper, bed.sides[0].sleeper);
  assert.equal(withBody(flow, 0, { height: null, weight: null }).body[0], null);
  const { body, tuned, engineer, ...oldFlow } = flow;
  assert.ok(buildBed(oldFlow, beds).line.name);
});

test("counts how many blocks the ready-made bed changes", async () => {
  const { blocksDifferent } = await import("../js/fit/bed-lines.js");
  const prebuild = { contour: "medium", support: "F" };
  assert.equal(blocksDifferent({ comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] }, prebuild), 0);
  assert.equal(blocksDifferent({ comfort: ["Plush", "Medium", "Medium"], support: ["Firm", "Extra Firm", "Firm"] }, prebuild), 2);
});

test("body-type answers pick the closest body type and its builds, blend positions and move only the top layer for feel", async () => {
  const { profileSide, matchBody, positionWeights } = await import("../js/fit-page/fit-profile.js");
  const { bodies } = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  assert.equal(bodies.length, 13);   // 13 (Leila and Ben) joined on 2026-12-08
  for (const body of bodies) for (const pose of ["side", "back", "stomach"]) assert.equal(body.levels[pose].length, 3);
  assert.equal(matchBody(bodies, { height: 64, weight: 166, sits: "Hips" }).people.w.name, "Elena");
  assert.equal(matchBody(bodies, { height: 69, weight: 202, sits: "Middle" }).people.m.name, "Nico");
  const elena = bodies.find(body => body.people.w.name === "Elena");
  const side = profileSide(bodies, { height: 64, weight: 165, sits: "Hips", usual: "side" });
  assert.deepEqual(side.comfort, elena.levels.side.map(([top]) => top));
  assert.deepEqual(side.support, elena.levels.side.map(([, support]) => support));
  const firmer = profileSide(bodies, { height: 64, weight: 165, sits: "Hips", usual: "side", feel: "firmer" });
  assert.deepEqual(firmer.support, side.support, "feel never moves the support");
  assert.deepEqual(positionWeights({ usual: "side", also: ["back", "side"] }), { side: 1, back: 0.5 });
  assert.equal(profileSide(bodies, { height: 64, weight: 165, sits: "Hips", usual: "side", also: ["stomach"] }).combination, true);

  let flow = { ...newFlow(), screen: "result" };
  flow.answers = [{ ...flow.answers[0], figure: "w", height: 64, weight: 165, sits: "Hips", usual: "side", feel: "between" },
    { ...flow.answers[1], figure: "m", height: 75, weight: 300, sits: "All over", usual: "back", feel: "firmer", allergies: ["latex"] }];
  const bed = buildBed(flow, { ...beds, bodies });
  assert.equal(bed.sides[0].profile.character.name, "Elena");
  assert.equal(bed.sides[1].profile.character.name, "Andre");
  assert.deepEqual(bed.sides[1].profile.allergies, ["latex"]);
  assert.equal(bed.sameBothSides, false);
});

test("'Just me' on the first card skips the partner screen and mirrors the bed", async () => {
  const { withWho } = await import("../js/fit-page/flow.js");
  let flow = withWho(nextScreen(newFlow()), { names: ["  Sam  ", ""], together: false });
  assert.equal(flow.names[0], "Sam");
  const seen = [];
  let last = -1;
  for (let step = 0; step < 20 && flow.screen !== "result"; step++) {
    seen.push(flow.screen);
    assert.ok(progress(flow) > last); last = progress(flow);
    const next = nextScreen(flow);
    if (next.screen !== "result") assert.equal(previousScreen(next).screen, flow.screen);
    flow = next;
  }
  assert.ok(!seen.includes("partner"));
  assert.equal(flow.solo, true);
  assert.deepEqual(seen.slice(-2), ["materials", "comfort"]);
  assert.equal(previousScreen(flow).screen, "comfort");
  const beforeMaterials = previousScreen(previousScreen(previousScreen(flow)));
  assert.equal(beforeMaterials.screen, "allergy");
  assert.equal(beforeMaterials.solo, false);
  assert.equal(buildBed(flow, beds).sameBothSides, true);
});

test("the bed we suggest follows the answers", async () => {
  const { suggestedBed } = await import("../js/fit-page/foams.js");
  const flow = newFlow();
  assert.deepEqual(suggestedBed(flow), { line: 1, bed: "hybrid", reason: "between" });
  flow.answers[0].feel = "softer";
  assert.deepEqual(suggestedBed(flow), { line: 2, bed: "performance", reason: "softer" });
  flow.answers[0].feel = "firmer"; flow.answers[1].feel = "firmer";
  assert.deepEqual(suggestedBed(flow), { line: 3, bed: "natural", reason: "firmer" });
  flow.answers[1].care = ["hips"];
  assert.equal(suggestedBed(flow).reason, "firmer", "a care point changes zones, never the whole bed (Patrick 2026-12-02)");
  assert.deepEqual(suggestedBed({ ...flow, solo: true }), { line: 3, bed: "natural", reason: "firmer" });   // just me: the partner's answers do not count
  flow.answers[1].allergies = ["wool"];
  assert.deepEqual(suggestedBed(flow), { line: 2, bed: "performance", reason: "wool" });
  flow.answers[1].allergies = ["latex"];
  assert.deepEqual(suggestedBed(flow), { line: 2, bed: "performance", reason: "latex" });
  // arriving from a bed page keeps that bed unless an answer speaks against it
  const fromPage = { ...newFlow(), fromBedPage: true, model: { bed: "natural", size: "Q" } };
  assert.deepEqual(suggestedBed(fromPage), { line: 3, bed: "natural", reason: "started" });
});

test("foams can be swapped across beds, and a new bed puts every block back on its own foam", async () => {
  const { withBedPick } = await import("../js/fit-page/flow.js");
  const { foamsFor, withFoam, withSideFoam, hasSwappedFoam, topOf, careFoams } = await import("../js/fit-page/foams.js");
  let flow = withBedPick(newFlow(), "natural");
  assert.deepEqual(foamsFor(flow, 0), ["latex", "latex", "latex"]);
  assert.equal(topOf(flow), "quilted");
  assert.equal(hasSwappedFoam(flow), false);
  flow = withFoam(flow, 0, 0, "memory");                       // memory foam at her shoulders, under the quilted wool top
  assert.deepEqual(foamsFor(flow, 0), ["memory", "latex", "latex"]);
  assert.deepEqual(foamsFor(flow, 1), ["latex", "latex", "latex"]);
  assert.equal(topOf(flow), "quilted");
  assert.equal(hasSwappedFoam(flow), true);
  assert.deepEqual(foamsFor(withSideFoam(flow, 1, "hybrid"), 1), ["hybrid", "hybrid", "hybrid"]);
  assert.equal(withBedPick(flow, "natural").foams, flow.foams, "picking the same bed again keeps the swaps");
  assert.deepEqual(foamsFor(withBedPick(flow, "hybrid"), 0), ["hybrid", "hybrid", "hybrid"]);
  // a sleeper who asked for no latex never starts on it, even on the Natural
  const allergic = withBedPick(newFlow(), "natural");
  allergic.answers[1].allergies = ["latex"];
  assert.deepEqual(foamsFor(allergic, 1), ["memory", "memory", "memory"]);
  assert.deepEqual(foamsFor(allergic, 0), ["latex", "latex", "latex"]);
  // a care point suggests a foam for its own zone only, and only when that block is not already on it
  const sore = withBedPick(newFlow(), "natural");
  sore.answers[0].care = ["shoulders"];
  assert.deepEqual(careFoams(sore, 0), ["memory", null, null]);
  assert.deepEqual(careFoams(sore, 1), [null, null, null]);
  assert.deepEqual(careFoams(withBedPick(sore, "performance"), 0), [null, null, null]);
  sore.answers[0].care = ["joints"];
  assert.deepEqual(careFoams(withFoam(sore, 0, 1, "memory"), 0), ["memory", null, "memory"]);
});

test("every bed is built the same way: picking one never changes a level", async () => {
  const { withBedPick } = await import("../js/fit-page/flow.js");
  const presets = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  const data = { ...beds, bodies: presets.bodies };
  let flow = newFlow();
  flow.answers[0] = { ...flow.answers[0], figure: "w", height: 64, weight: 230, sits: "Hips", usual: "side", feel: "softer" };
  flow.answers[1] = { ...flow.answers[1], figure: "m", height: 70, weight: 150, sits: "Shoulders", usual: "back", feel: "firmer" };
  const free = buildBed(flow, data);
  assert.equal(free.picked, false);
  assert.equal(free.line.id, free.answersLine.id);
  for (const line of beds.lines) {
    const bed = buildBed(withBedPick(flow, line.slug), data);
    assert.equal(bed.picked, true);
    assert.equal(bed.line.id, line.id);
    assert.equal(bed.answersLine.id, free.line.id);
    bed.sides.forEach((side, index) => { assert.deepEqual(side.comfort, free.sides[index].comfort); assert.deepEqual(side.support, free.sides[index].support); });
  }
  assert.equal(buildBed(withBedPick(withBedPick(flow, "hybrid"), "auto"), data).line.id, free.line.id);
  assert.equal(buildBed(withBedPick(flow, "tailored"), data).picked, false, "an old bed name is no bed");
});

test("care points adjust one sleeper's side and are remembered on the profile", async () => {
  const presets = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  const data = { ...beds, bodies: presets.bodies };
  const answers = { figure: "m", height: 69, weight: 202, sits: "Middle", usual: "back", feel: "between" };
  let flow = { ...newFlow(), screen: "result" };
  flow.answers = [{ ...flow.answers[0], ...answers }, { ...flow.answers[1], ...answers, care: ["back"] }];
  const bed = buildBed(flow, data), [plain, sore] = bed.sides;
  assert.deepEqual(sore.profile.care.points, ["back"]);
  assert.deepEqual(plain.profile.care.points, []);
  const rank = level => ["Medium", "Firm", "Extra Firm"].indexOf(level);
  assert.ok(rank(sore.support[1]) >= rank(plain.support[1]), "a sore lower back never gets softer support under the hips");
  assert.notEqual(sore.comfort[1], "Plush");
  assert.deepEqual([sore.support[0], sore.support[2]], [plain.support[0], plain.support[2]]);
});

test("'Evenly' and 'All over' are one answer", async () => {
  const { matchBody } = await import("../js/fit-page/fit-profile.js");
  const presets = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  const broad = presets.bodies.find(body => body.sits === "All over");
  assert.equal(matchBody(presets.bodies, { height: broad.height, weight: broad.weight, sits: "Even" }).id, broad.id);
});

test("picking a character skips body and shape and lands on the match", async () => {
  const { newFlow, nextScreen, previousScreen, withAnswer } = await import("../js/fit-page/flow.js");
  let flow = { ...newFlow(), screen: "how" };
  flow = withAnswer(withAnswer(flow, "how", "character"), "pick", "9");
  assert.equal(nextScreen(flow).screen, "match");
  assert.equal(previousScreen({ ...flow, screen: "match" }).screen, "how");
  // typed details still go through body and shape
  const typed = withAnswer({ ...newFlow(), screen: "how" }, "how", "details");
  assert.equal(nextScreen(typed).screen, "body");
  assert.equal(previousScreen({ ...typed, screen: "match" }).screen, "shape");
});

test("shape comes first, then weight; height never changes the shape; a flipped shape keeps the sleeper's own weight", async () => {
  const { profileSide, matchBody, supportShift } = await import("../js/fit-page/fit-profile.js");
  const { bodies } = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  const name = answers => matchBody(bodies, answers).people.m.name;
  assert.equal(name({ height: 74, weight: 215, sits: "Middle" }), "Nico", "6 ft 2 in with Nico's shape is Nico");
  assert.equal(name({ height: 70, weight: 255, sits: "Middle" }), "Ben");
  assert.equal(name({ height: 70, weight: 185, sits: "Shoulders" }), "Jun");
  assert.equal(name({ height: 64, weight: 250, sits: "Shoulders", shape: 8 }), "Nico", "a flipped shape wins");
  for (const body of bodies) assert.equal(matchBody(bodies, { height: body.height, weight: body.weight, sits: body.sits }).id, body.id, `${body.type} matches itself`);
  const nico = bodies.find(body => body.id === 8);
  assert.equal(supportShift(nico, { weight: 210 }), 0, "a few pounds over a band's edge changes nothing");
  assert.equal(supportShift(nico, { weight: 260 }), 1);
  assert.equal(supportShift(nico, { weight: 120 }), -1);
  const rank = level => ["Medium", "Firm", "Extra Firm"].indexOf(level);
  const own = profileSide(bodies, { height: 69, weight: 200, sits: "Middle", usual: "side" });
  const heavier = profileSide(bodies, { height: 69, weight: 260, sits: "Middle", usual: "side", shape: 8 });
  assert.equal(heavier.body.id, 8);
  assert.deepEqual(heavier.comfort, own.comfort, "comfort stays with the shape");
  heavier.support.forEach((level, zone) => assert.equal(rank(level), Math.min(2, rank(own.support[zone]) + 1), "support follows the real weight"));
});

test("time spent in each position weights the blend; 'only one' settles a tie", async () => {
  const { profileSide, positionWeights, sleepAnswers, rebalance, evenSplit } = await import("../js/fit-page/fit-profile.js");
  const { bodies } = JSON.parse(fs.readFileSync(new URL("../data/fit-presets.json", import.meta.url), "utf8"));
  assert.deepEqual(evenSplit(["side", "back", "stomach"]), { side: 40, back: 30, stomach: 30 });
  let split = rebalance(evenSplit(["side", "back", "stomach"]), "side", 50);
  split = rebalance(split, "back", 20, "side");
  assert.deepEqual(split, { side: 50, back: 20, stomach: 30 });
  for (const value of [0, 5, 35, 90, 100]) assert.equal(Object.values(rebalance(split, "stomach", value, "back")).reduce((sum, each) => sum + each, 0), 100);
  assert.deepEqual(positionWeights({ poses: ["side", "back", "stomach"], split }), { side: 0.5, back: 0.2, stomach: 0.3 });
  const one = sleepAnswers({ poses: ["back"] });
  assert.deepEqual([one.usual, one.also, one.split], ["back", [], null]);
  const tie = sleepAnswers({ poses: ["side", "back"], one: "back" });
  assert.deepEqual([tie.split, tie.usual, tie.also], [{ side: 50, back: 50 }, "back", ["side"]]);
  assert.equal(sleepAnswers({ poses: ["side", "back"], split: { side: 70, back: 30 }, one: "back" }).usual, "side", "the most time wins over 'only one'");
  const body = { height: 64, weight: 165, sits: "Hips" };
  const allSide = profileSide(bodies, { ...body, usual: "side" }), allStomach = profileSide(bodies, { ...body, usual: "stomach" });
  const mostlySide = profileSide(bodies, { ...body, ...sleepAnswers({ poses: ["side", "stomach"], split: { side: 95, stomach: 5 }, one: "side" }) });
  const mostlyStomach = profileSide(bodies, { ...body, ...sleepAnswers({ poses: ["side", "stomach"], split: { side: 5, stomach: 95 }, one: "side" }) });
  assert.deepEqual(mostlySide.comfort, allSide.comfort);
  assert.deepEqual(mostlyStomach.comfort, allStomach.comfort);
  assert.deepEqual(mostlySide.split, { side: 95, stomach: 5 });
  assert.equal(mostlyStomach.pose, "stomach");
});
