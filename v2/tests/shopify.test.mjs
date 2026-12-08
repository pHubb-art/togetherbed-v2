/* The Shopify theme's cart and addresses: a bed's Shopify lines cost exactly what the site says it costs,
   the cart groups a bed with its foams, and every site path lands on its Shopify address. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { encodeBed } from "../js/shared/bed-code.js";
import { bedPrice, FOAMS, MODEL_IDS } from "../js/shared/lineup.js";
import { bedCartItems, itemsTotal } from "../shopify/js/bed-cart.js";
import { linesFrom } from "../shopify/js/cart-store.js";
import { mapPath } from "../shopify/js/routes.js";
import { bedCatalog } from "../tools/build-shopify-import.mjs";

const beds = JSON.parse(await readFile(new URL("../data/beds.json", import.meta.url), "utf8"));
const catalog = Object.fromEntries(Object.entries(bedCatalog(beds)).map(([sku, variant], index) => [sku, { ...variant, id: 1000 + index }]));
const LEVELS = ["Plush", "Medium", "Firm"], SUPPORTS = ["Medium", "Firm", "Extra Firm"];
const pick = (list, seed) => list[seed % list.length];

test("every bed's Shopify lines add up to the site's price, in every size", () => {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647);
  for (let round = 0; round < 400; round++) {
    const line = pick(MODEL_IDS, next()), size = pick(beds.sizes, next());
    const foams = [0, 1].map(() => [0, 1, 2].map(() => pick(FOAMS, next())));
    const sides = [0, 1].map(() => ({ comfort: [0, 1, 2].map(() => pick(LEVELS, next())), support: [0, 1, 2].map(() => pick(SUPPORTS, next())) }));
    const code = encodeBed({ sides, size: size.id, line, foams });
    const base = beds.lines.find(each => each.id === 1).fromPrice;
    const expected = Math.round(bedPrice(line, foams, beds.pricing, base, size) * 100);
    assert.equal(itemsTotal(bedCartItems(code, catalog), catalog), expected, `${code} ${size.id}`);
  }
});

test("the bed line carries the pattern; foam lines carry it hidden; hybrid foam adds nothing", () => {
  const sides = [0, 1].map(() => ({ comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] }));
  const code = encodeBed({ sides, size: "Q", line: 1, foams: [["hybrid", "hybrid", "hybrid"], ["hybrid", "hybrid", "hybrid"]] });
  const items = bedCartItems(code, catalog);
  assert.equal(items.length, 1);
  assert.equal(items[0].properties.Pattern, code);
  const natural = bedCartItems(encodeBed({ sides, size: "X", line: 3, foams: [["latex", "latex", "memory"], ["memory", "memory", "memory"]] }), catalog);
  assert.deepEqual(natural.map(item => item.quantity), [1, 1, 2]);   // Twin XL: one side only
  assert.ok(natural.slice(1).every(item => item.properties._for_pattern === natural[0].properties.Pattern));
  assert.throws(() => bedCartItems("NOT-A-BED", catalog));
});

test("the cart shows a bed and its foams as one line", () => {
  const cart = { items: [
    { key: "a", product_title: "Natural bed", variant_title: "Queen", quantity: 1, final_line_price: 339900, final_price: 339900, url: "/products/natural-bed", properties: { Pattern: "M1J-TQ7-PVC" } },
    { key: "b", product_title: "Comfort foam", variant_title: "Natural latex foam / Queen", quantity: 6, final_line_price: 60000, final_price: 10000, url: "/products/comfort-foam", properties: { _for_pattern: "M1J-TQ7-PVC" } },
    { key: "c", product_title: "Recovery Sheet Set", variant_title: "Queen / Sand", quantity: 2, final_line_price: 29994, final_price: 14997, url: "/products/recovery-sheet-set", image: "https://x/y.jpg", properties: {} }
  ] };
  const lines = linesFrom(cart);
  assert.equal(lines.length, 2);
  assert.deepEqual([lines[0].kind, lines[0].price, lines[0].code, lines[0].keys], ["bed", 3999, "M1J-TQ7-PVC", ["a", "b"]]);
  assert.deepEqual([lines[1].kind, lines[1].price, lines[1].quantity], ["purecare", 149.97, 2]);
});

test("site paths land on their Shopify addresses", () => {
  const cases = {
    "fit/?bed=natural&size=K": "/pages/sleep-fit?bed=natural&size=K",
    "build/?code=": "/pages/your-bed?code=",
    "beds/natural/index.html#specs": "/products/natural-bed#specs",
    "sheets/recovery-sheet-set/": "/products/recovery-sheet-set",
    "sheets/": "/collections/sheets",
    "help/faq/": "/pages/help-faq",
    "cart/index.html": "/cart",
    "": "/",
    "#beds": "/#beds"
  };
  for (const [path, url] of Object.entries(cases)) assert.equal(mapPath(path).value, url, path);
  assert.deepEqual(mapPath("img/characters/03w.webp"), { kind: "file", value: "characters-03w.webp" });
  // clips and 3D models can't be found in Shopify Files by name: they are theme assets
  assert.deepEqual(mapPath("img/characters/idle/08m.mp4"), { kind: "media", value: "tb-media-characters-idle-08m.mp4" });
  assert.deepEqual(mapPath("models/base.glb"), { kind: "media", value: "tb-media-base.glb" });
  assert.deepEqual(mapPath("data/beds.json"), { kind: "data", value: "tb-data-beds.json" });
});
