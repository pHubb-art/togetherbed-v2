/**
 * One place that turns a site path into a real address, so the same pages run on the concept site
 * (folders under v2/) and in the Shopify theme (flat theme assets, Shopify Files, /pages/... routes).
 *
 *   siteUrl("img/characters/03w.webp")   a picture, clip or model
 *   siteUrl("data/beds.json")            a content file
 *   siteUrl("build/?code=K7M-4Q2-X9B")   a page, with its query
 *
 * Paths are written from the v2 folder, never with "../". Here, on the concept site, they resolve against
 * that folder. The Shopify theme swaps this file for shopify/js/paths.js, which maps the same paths to
 * the theme's addresses. Prefixes work too: siteUrl("img/icons/icon_") + name + ".svg".
 */
const ROOT = new URL("../../", import.meta.url);

export const siteUrl = path => new URL(path, ROOT).href;
