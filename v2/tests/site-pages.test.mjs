/**
 * The generated pages: every photo a page asks for exists, and every bed page
 * leads to Sleep Fit with a "Get fitted for your bed" button (there is no Add to cart).
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const pages = JSON.parse(read("data/pages.json"));
const photos = JSON.parse(read("data/photos.json"));

// Collects every value stored under a "photo", "photoPhone", "photoWide" or "tile" key, and every gallery list
function photoKeys(node, found = []) {
  if (Array.isArray(node)) node.forEach(each => photoKeys(each, found));
  else if (node && typeof node === "object") {
    for (const [name, value] of Object.entries(node)) {
      if (["photo", "photoPhone", "photoWide", "tile"].includes(name) && typeof value === "string") found.push(value);
      else if (name === "gallery") Object.values(value).flat().filter(key => !key.startsWith("art:")).forEach(key => found.push(key));   // "art:" = a glass drawing made in code
      else photoKeys(value, found);
    }
  }
  return found;
}

test("every photo a page asks for is in data/photos.json and on disk", () => {
  const keys = photoKeys(pages);
  assert.ok(keys.length > 20, "expected the pages to use photos");
  for (const key of keys) {
    assert.ok(photos[key], `photo "${key}" is missing from data/photos.json`);
    for (const file of Object.values(photos[key].files)) assert.ok(fs.existsSync(new URL(file, root)), `${file} is missing`);
    assert.ok(photos[key].alt, `photo "${key}" has no alt text`);
  }
});

test("each bed page has a buying box whose button opens Sleep Fit", () => {
  for (const bed of pages.beds) {
    const html = read(`beds/${bed.slug}/index.html`);
    assert.match(html, /<form[^>]+action="\.\.\/\.\.\/fit\/"/, `${bed.slug}: the form should open Sleep Fit`);
    assert.match(html, /<button class="btn"[^>]* type="submit"[^>]*>Get fitted for your bed<\/button>/);
    assert.doesNotMatch(html, /<(button|a)[^>]*>\s*add to cart/i, `${bed.slug}: no Add to cart button`);
    assert.match(html, new RegExp(`name="bed" value="${bed.slug}"`));
  }
});

test("the homepage links to all three bed pages", () => {
  const html = read("index.html");
  for (const bed of pages.beds) assert.ok(html.includes(`href="beds/${bed.slug}/"`), `no link to ${bed.slug}`);
});
