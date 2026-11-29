/**
 * Checks added with the November QA pass: things that were found broken by hand and should stay fixed.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { filterStores } from "../js/stores/handoff.js";
import { screenReady, weightOutOfRange } from "../js/fit-page/views.js";

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a city and a state typed together still find the store", () => {
  const stores = [{ id: "a", city: "Chicago", region: "IL", zip: "60607" }, { id: "b", city: "Austin", region: "TX", zip: "78701" }];
  assert.deepEqual(filterStores(stores, "chicago il").map(store => store.id), ["a"]);
  assert.deepEqual(filterStores(stores, "tx austin").map(store => store.id), ["b"]);
  assert.deepEqual(filterStores(stores, "chicago tx"), []);
});

test("the body screen needs a figure, a height and a weight in range", () => {
  const body = { figure: "w", height: 64, weight: 168 };
  assert.equal(screenReady("body", body), true);
  assert.equal(screenReady("body", { ...body, figure: null }), false);
  assert.equal(screenReady("body", { ...body, weight: 900 }), false);
  assert.equal(weightOutOfRange(900), true);
  assert.equal(weightOutOfRange(0), true);
  assert.equal(weightOutOfRange(168), false);
  assert.equal(weightOutOfRange(null), false);   // nothing typed yet: no warning
});

test("the brand is written lowercase, as two words, in every page and in the copy", () => {
  const pages = ["index.html", "fit/index.html", "shop/index.html", "cart/index.html", "stores/index.html", "data/copy.json", "data/products.json"];
  for (const page of pages) assert.doesNotMatch(read(page), /TogetherBed|Together Bed/, page);
});

test("the story's first frames are asked for from the page, not from the stylesheet's folder", () => {
  assert.doesNotMatch(read("index.html"), /--poster:url/);
  assert.match(read("index.html"), /class="clip-box" style="[^"]*background-image:url\('\.\/media\/story\//);
});
