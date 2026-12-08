/**
 * Where each concept-site path lives in the Shopify theme. Shared by the browser (shopify/js/paths.js)
 * and the theme generator (tools/build-shopify-theme.mjs), so a link written in a page and a link
 * made by a script always land in the same place.
 *
 *   pictures                     img/a/b.webp  -> Shopify Files, flattened:  a-b.webp
 *   clips and 3D models          media/a/b.mp4 -> theme asset tb-media-a-b.mp4 (Shopify Files gives a video its own
 *                                address, not its name, so a clip can't be found there by name; an address from
 *                                shopify-setup/media-urls.json wins when one is given)
 *   content files                data/beds.json -> theme asset              tb-data-beds.json
 *   pages                        fit/?bed=natural -> /pages/sleep-fit?bed=natural
 *
 * Page handles below are the handles the pages get in Shopify admin (see shopify/README.md).
 */
export const PAGES = {
  "": "/",
  "fit": "/pages/sleep-fit",
  "configure": "/pages/customize",
  "build": "/pages/your-bed",
  "presets": "/pages/presets",
  "compare": "/pages/compare",
  "inside": "/pages/inside",
  "stores": "/pages/stores",
  "how-to-build": "/pages/how-to-build",
  "about": "/pages/about",
  "help": "/pages/help",
  "associate": "/pages/associate",
  "cart": "/cart",
  "checkout": "/checkout",
  "account": "/account",
  "shop": "/collections/all",
  "beds": "/collections/beds",
  "sheets": "/collections/sheets",
  "pillows": "/collections/pillows",
  "protectors": "/collections/protectors"
};

/** The Shopify Files name for a picture, clip or model: its path under img/, media/ or models/, with dashes. */
export const fileName = path => path.replace(/^(img|media|models)\//, "").replace(/\//g, "-");
/** Clips and 3D models: served as theme assets (or from an address in media-urls.json). */
export const isMedia = path => /\.(mp4|webm|glb)$/i.test(path);
export const mediaAsset = path => `tb-media-${fileName(path)}`;
/** The theme asset name for a content file. */
export const dataAsset = path => path === "js/shared/search-index.json" ? "tb-search-index.json" : `tb-data-${path.replace(/^data\//, "").replace(/\//g, "-")}`;

/**
 * @param path a path written from the v2 folder ("fit/", "beds/natural/index.html#specs", "img/x.webp")
 * @returns { kind: "file" | "media" | "data" | "page" | "other", value } where value is a file name, asset name or URL path
 */
export function mapPath(path) {
  const cut = path.search(/[?#]/), bare = cut < 0 ? path : path.slice(0, cut), tail = cut < 0 ? "" : path.slice(cut);
  if (/^(img|media|models)\//.test(bare)) return isMedia(bare) ? { kind: "media", value: mediaAsset(bare) + tail } : { kind: "file", value: fileName(bare) + tail };
  if (/^data\/|^js\/shared\/search-index\.json$/.test(bare)) return { kind: "data", value: dataAsset(bare) + tail };
  const parts = bare.replace(/index\.html$/, "").split("/").filter(Boolean);
  const [first = "", second] = parts;
  if (second && first === "beds") return { kind: "page", value: `/products/${second}-bed${tail}` };
  if (second && ["sheets", "pillows", "protectors"].includes(first)) return { kind: "page", value: `/products/${second}${tail}` };
  if (second && first === "help") return { kind: "page", value: `/pages/help-${second}${tail}` };
  if (first in PAGES && !second) return { kind: "page", value: PAGES[first] + tail };
  return { kind: "other", value: path };
}
