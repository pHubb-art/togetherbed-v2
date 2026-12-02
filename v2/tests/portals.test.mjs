/**
 * The sign-in screen and the two portals, checked on the built pages and their data.
 *   node --test tests/
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const desk = JSON.parse(read("data/store-desk.json")), pages = JSON.parse(read("data/pages.json"));
const account = read("account/index.html"), associate = read("associate/index.html");

test("the sign-in screen offers exactly two ways in: customer and associate", () => {
  assert.equal(pages.accountPage.who.shopper.title, "Sign in as a customer");
  assert.equal(pages.accountPage.who.staff.title, "Sign in as an associate");
  assert.equal((account.match(/name="who" value="/g) || []).length, 2);
});

test("the store only gets a copy on the customer's own yes, and the yes names their associate", () => {
  const yes = associate.match(/<input type="checkbox" name="storeEmail"([^>]*)>/);
  assert.ok(yes, "the share box is on the hand-off card");
  assert.ok(!/checked/.test(yes[1]), "the share box starts unticked");
  assert.ok(!/checked/.test(associate.match(/<input type="checkbox" name="storePhone"([^>]*)>/)[1]), "the phone box starts unticked");
  assert.ok(associate.includes(`Share this with my sales associate, ${desk.associate}`));
});

test("training has both tracks, and every lesson has points, a line to say and a check question", () => {
  assert.deepEqual([...new Set(desk.training.map(module => module.track))].sort(), Object.keys(desk.words.training.tracks).sort());
  const ids = desk.training.map(module => module.id);
  assert.equal(new Set(ids).size, ids.length, "module ids are unique");
  for (const module of desk.training) {
    assert.ok(module.lessons.length > 0, module.id);
    assert.equal(module.minutes, module.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0), `${module.id}: minutes add up`);
    for (const lesson of module.lessons) {
      assert.ok(lesson.points.length >= 2 && lesson.say && lesson.check.length === 2, `${module.id}: ${lesson.title}`);
    }
  }
  const lessons = desk.training.reduce((sum, module) => sum + module.lessons.length, 0);
  assert.equal((associate.match(/data-lesson="/g) || []).length, lessons);
});

test("the store desk has a tab and a panel for each section", () => {
  for (const id of Object.keys(desk.words.tabs)) {
    assert.ok(associate.includes(`name="desk-tab" value="${id}"`), `${id} tab`);
    assert.ok(associate.includes(`data-panel="${id}"`), `${id} panel`);
  }
});

test("the camera asks on our own screen first, says the photo stays on the device, and offers a way without it", () => {
  const camera = JSON.parse(read("data/copy.json")).fit.v2.camera, code = read("js/fit-page/camera.js");
  assert.ok(camera.how.length >= 3 && camera.private.includes("never uploaded") && camera.choose && camera.denied);
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(code), "the photo is never sent or stored");
  assert.ok(code.indexOf("data-cam-allow") < code.indexOf("getUserMedia"), "the browser is only asked after our own button");
});

test("a showroom fitting opens on a privacy card and may use the camera", () => {
  assert.ok(associate.includes("data-welcome-go") && associate.includes('allow="camera; fullscreen"'));
  assert.ok(desk.words.welcome.lines.some(([, line]) => /never uploaded/.test(line)));
});
