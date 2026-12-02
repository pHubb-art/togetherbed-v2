import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { MATERIALS, FEELS, mixPanes, buildCode } from "../js/fit/build-color.js";
import { panesForSide, zoneColors, buildColor } from "../js/fit-page/build-panes.js";
import { buildBed } from "../js/fit-page/build-bed.js";
import { newFlow, withBedPick } from "../js/fit-page/flow.js";
import { withFoam } from "../js/fit-page/foams.js";

const beds = JSON.parse(fs.readFileSync(new URL("../data/beds.json", import.meta.url), "utf8"));

test("mixes panes into the paint-chip color and number", () => {
  const panes = [{ material: "coil", feel: "firm" }, { material: "latex", feel: "medium" }, { material: "memory", feel: "plush" }];
  assert.equal(buildCode(panes), "12·33·44");
  assert.match(mixPanes(panes), /^#[0-9A-F]{6}$/);
  assert.equal(mixPanes([]), "#FFFFFF");
});

test("matches the design system library when it is available", t => {
  const library = "/mnt/project-files/design-system/color-glass.js";
  if (!fs.existsSync(library)) return t.skip("design system file not on this machine");
  const sandbox = { window: {}, document: undefined }; sandbox.self = sandbox.window;
  vm.runInNewContext(fs.readFileSync(library, "utf8"), sandbox);
  const TBColor = sandbox.window.TBColor || sandbox.TBColor;
  for (const material of Object.keys(MATERIALS)) for (const feel of Object.keys(FEELS)) {
    const panes = [{ material: "coil", feel: "firm" }, { material, feel }];
    assert.equal(mixPanes(panes), TBColor.mix(panes), `${material} ${feel}`);
    assert.equal(buildCode(panes), TBColor.code(panes), `${material} ${feel}`);
  }
});

test("a side is two panes, gray coils under the comfort foam, and the build number follows the foam", () => {
  let flow = { ...withBedPick(newFlow(), "natural"), screen: "result" };
  const bed = buildBed(flow, beds);
  const panes = panesForSide(bed.sides[0], 0, ["latex", "latex", "latex"]);
  assert.deepEqual(panes.map(pane => pane.material), ["coil", "latex"]);
  const latex = buildColor(flow, bed);
  assert.match(latex.number, /^1\d·3\d \/ 1\d·3\d$/);          // coil then latex, one number per side
  assert.match(latex.hex, /^#[0-9A-F]{6}$/);
  flow = withBedPick(flow, "performance");
  assert.match(buildColor(flow, buildBed(flow, beds)).number, /^1\d·4\d \/ 1\d·4\d$/);
  // swap one sleeper's hips to hybrid foam: two of three blocks are still memory foam, so the side stays memory
  assert.equal(buildColor(withFoam(flow, 0, 1, "hybrid"), bed).number, buildColor(flow, bed).number);
  zoneColors(bed.sides[0], ["latex", "memory", "hybrid"]).forEach(hex => assert.match(hex, /^#[0-9A-F]{6}$/));
  assert.equal(new Set(zoneColors({ comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] }, ["latex", "memory", "hybrid"])).size, 3, "each foam has its own color");
  assert.equal(buildColor({ ...flow, solo: true }, bed).number.includes("/"), false, "one sleeper, one number");
});

test("every reason the explanation can give has a sentence in the copy", async () => {
  const { reasonsFor, EXPLAIN_ZONES } = await import("../js/fit/explain.js");
  const copy = JSON.parse(fs.readFileSync(new URL("../data/copy.json", import.meta.url), "utf8"));
  const pains = ["neck", "shoulders", "back", "hips", "knees"];
  for (const pose of [undefined, "back", "side", "stomach"]) for (const build of [undefined, "lighter", "average", "heavier"]) {
    const reasons = reasonsFor({ pose, build, pain: pains });
    for (const zone of EXPLAIN_ZONES) {
      assert.ok(reasons[zone].length > 0);
      for (const id of reasons[zone]) assert.ok(copy.fit.explain[zone][id], `${zone} ${id}`);
    }
  }
  assert.deepEqual(reasonsFor({}), { shoulders: ["start"], hips: ["start"], legs: ["start"] });
  assert.ok(reasonsFor({ pose: "side", pain: ["shoulders"] }).shoulders.includes("pain-shoulders"));
});
