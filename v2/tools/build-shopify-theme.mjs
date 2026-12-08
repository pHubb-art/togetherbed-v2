/**
 * Builds the Shopify theme (Online Store 2.0) from the concept site, into ../shopify-theme/.
 *
 *   node tools/build-shopify-theme.mjs [--files-out <folder>]
 *
 * What it does
 *   - copies the hand-written theme parts in shopify/ (layout, config, locales, small sections, snippets)
 *   - turns each concept page into a theme section, with every link and picture pointed at its Shopify address
 *     (shopify/js/routes.js): pages become /pages/..., /products/..., /collections/...; pictures, clips and
 *     3D models come from Shopify Files under flattened names; content files are theme assets
 *   - bed pages get their prices from the store's variants (snippets/tb-bed-price.liquid), so admin is the source
 *   - bundles each page's scripts with esbuild into flat theme assets; js/shared/paths.js and cart-store.js are
 *     swapped for shopify/js/ versions (Shopify addresses, Shopify cart)
 *   - copies the CSS, the font and the content files; lists every file to upload to Shopify Files
 *     (shopify-setup/files-manifest.txt); --files-out copies them, flattened, into a folder ready to upload
 *
 * Run "npm run build" first so the concept pages are current. Nothing here changes the concept site.
 */
import { readFile, writeFile, mkdir, rm, cp, readdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mapPath, fileName, dataAsset, isMedia, mediaAsset } from "../shopify/js/routes.js";

const V2 = fileURLToPath(new URL("../", import.meta.url));
const OUT = path.join(V2, "..", "shopify-theme");
const SETUP = path.join(V2, "..", "shopify-setup");
const SRC = path.join(V2, "shopify");
const read = file => readFile(path.join(V2, file), "utf8");
const write = async (file, text) => { await mkdir(path.dirname(path.join(OUT, file)), { recursive: true }); await writeFile(path.join(OUT, file), text); };
const warnings = new Set();

/* ---------- Which concept page becomes which theme template ---------- */
const PAGE_TEMPLATES = [
  ["index.html", "index", "home"],
  ["fit/index.html", "page.sleep-fit", "fit"],
  ["configure/index.html", "page.customize", "customize"],
  ["build/index.html", "page.your-bed", "your-bed"],
  ["presets/index.html", "page.presets", "presets"],
  ["compare/index.html", "page.compare", "compare"],
  ["inside/index.html", "page.inside", "inside"],
  ["stores/index.html", "page.stores", "stores"],
  ["how-to-build/index.html", "page.how-to-build", "how-to-build"],
  ["about/index.html", "page.about", "about"],
  ["help/index.html", "page.help", "help"],
  ...["delivery", "faq", "trial", "warranty"].map(name => [`help/${name}/index.html`, `page.help-${name}`, `help-${name}`]),
  ["cart/index.html", "cart", "cart"]
];
const PRODUCT_FOLDERS = ["beds", "sheets", "pillows", "protectors"];
const COLLECTIONS = [["sheets/index.html", "sheets"], ["pillows/index.html", "pillows"], ["protectors/index.html", "protectors"], ["shop/index.html", "all"]];
const BED_MODEL = { hybrid: 1, performance: 2, natural: 3 };
const BASE_CSS = ["tokens", "mold", "base", "components"];

/* ---------- Links and pictures ---------- */

/** A link or picture as the theme writes it. `from` is the concept page's file, relative to v2. */
function address(value, from) {
  if (!value || /^(#|https?:|\/\/|data:|mailto:|tel:|javascript:|\{\{)/.test(value)) return value;
  if (!/^\.{1,2}\//.test(value) && !/^(img|media|models)\//.test(value)) return value;
  const resolved = /^\.{1,2}\//.test(value) ? path.posix.normalize(path.posix.join(path.posix.dirname(from), value)) : value;
  if (resolved.startsWith("..")) { warnings.add(`outside the site: ${value} in ${from}`); return value; }
  const target = mapPath(resolved === "." ? "" : resolved.replace(/^\.\//, ""));
  if (target.kind === "file") { usedFiles.add(target.value.replace(/[?#].*$/, "")); return `{{ tb_files }}${target.value}`; }
  if (target.kind === "media") return mediaUrls[target.value] || `{{ '${target.value}' | asset_url }}`;
  if (target.kind === "data") return `{{ '${target.value}' | asset_url }}`;
  if (target.kind === "page") return routeLiquid(target.value);
  warnings.add(`no Shopify address for ${resolved} (in ${from})`);
  return value;
}
const usedFiles = new Set();
/** Clips or models served from somewhere other than the theme: { "tb-media-<name>": "https://..." } (optional file). */
const mediaUrlsFile = path.join(SETUP, "media-urls.json");
const mediaUrls = existsSync(mediaUrlsFile) ? JSON.parse(await readFile(mediaUrlsFile, "utf8")) : {};

/** Shopify's routes object for the addresses it has one for, so the theme follows the store's language and market. */
const ROUTES = [["/collections/all", "all_products_collection_url"], ["/collections", "collections_url"], ["/cart", "cart_url"], ["/account", "account_url"], ["/search", "search_url"]];
function routeLiquid(url) {
  const cut = url.search(/[?#]/), bare = cut < 0 ? url : url.slice(0, cut), tail = cut < 0 ? "" : url.slice(cut);
  if (bare === "/") return `{{ routes.root_url }}${tail}`;
  for (const [prefix, name] of ROUTES) if (bare === prefix || bare.startsWith(prefix + "/")) return `{{ routes.${name} }}${bare.slice(prefix.length)}${tail}`;
  return url;
}

const ATTRS = /\b(src|href|poster|action|srcset|data-[\w-]+)=("([^"]*)"|'([^']*)')/g;
function rewrite(html, from) {
  html = html.replace(ATTRS, (whole, name, quoted, double, single) => {
    const value = double ?? single, quote = double != null ? '"' : "'";
    const next = name === "srcset" || (name.startsWith("data-") && /\s\d+w(,|$)/.test(value))
      ? value.split(",").map(part => part.trim().replace(/^(\S+)/, url => address(url, from))).join(", ")
      : address(value, from);
    return `${name}=${quote}${next}${quote}`;
  });
  return html.replace(/url\((["']?)(\.{1,2}\/[^"')]+)\1\)/g, (whole, quote, url) => `url(${quote}${address(url, from)}${quote})`);
}

/** Liquid would read {{ or {% in page text as code: show it as text instead. */
const liquidSafe = html => html.replace(/\{\{|\{%/g, match => `{{ '${match}' }}`);

/* ---------- Reading a concept page ---------- */
async function readPage(file) {
  const html = await read(file);
  const head = html.slice(0, html.indexOf("<body"));
  const bodyTag = html.match(/<body([^>]*)>/);
  let body = html.slice(html.indexOf(bodyTag[0]) + bodyTag[0].length, html.lastIndexOf("</body>"));
  const bodyClass = (bodyTag[1].match(/class="([^"]*)"/) || [])[1] || "";
  body = body.replace(/<!-- site-header:start -->[\s\S]*?<!-- site-header:end -->/, "").replace(/<header class="site-header"[\s\S]*?<\/header>/, "");
  const hasFooter = /<footer class="site-footer"/.test(body);
  body = body.replace(/<footer class="site-footer"[\s\S]*?<\/footer>/, "");
  const scripts = [];
  body = body.replace(/\s*<script type="module" src="([^"]+)"><\/script>/g, (whole, src) => {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), src.replace(/\?.*$/, "")));
    if (!resolved.endsWith("js/shared/menu.js")) scripts.push(resolved);
    return "";
  });
  const css = [...head.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(match => path.posix.basename(match[1].replace(/\?.*$/, ""), ".css"))
    .filter(name => !BASE_CSS.includes(name));
  const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const description = (head.match(/<meta name="description" content="([^"]*)">/) || [])[1] || "";
  return { file, body: rewrite(liquidSafe(body), file).trim(), bodyClass, hasFooter, scripts, css, title, description };
}

const entryName = script => `tb-${script.replace(/^js\//, "").replace(/\.js$/, "").replace(/\//g, "-")}`;
const entries = new Map([["tb-shared-menu", "js/shared/menu.js"]]);

/** The section (or snippet) body for one page: its CSS, body class, content and scripts. */
function pageMarkup(page) {
  for (const script of page.scripts) entries.set(entryName(script), script);
  return [
    bases(page.body),
    ...page.css.map(name => `{{ 'tb-page-${name}.css' | asset_url | stylesheet_tag }}`),
    page.bodyClass ? `<script>document.body.className += ${JSON.stringify(" " + page.bodyClass)};</script>` : "",
    page.body,
    ...page.scripts.map(script => `<script type="module" src="{{ '${entryName(script)}.js' | asset_url }}"></script>`)
  ].filter(Boolean).join("\n");
}
/** The Shopify Files and theme-asset base addresses, only where the markup uses them. */
function bases(markup) {
  const lines = [];
  if (markup.includes("{{ tb_files }}")) lines.push("  assign tb_files = 'tb-base' | file_url | split: 'tb-base' | first");
  return lines.length ? ["{%- liquid", ...lines, "-%}"].join("\n") : "";
}
const schema = name => `\n{% schema %}\n${JSON.stringify({ name: name.length > 25 ? name.slice(0, 25).replace(/[\s:,]+\S*$/, "") : name, tag: "div", class: "tb-section" }, null, 2)}\n{% endschema %}\n`;
const template = section => JSON.stringify({ sections: { main: { type: section } }, order: ["main"] }, null, 2) + "\n";

/* ---------- Bed pages: prices from the store ---------- */
function bedPrices(markup, slug) {
  const model = BED_MODEL[slug];
  const sizes = ["Q", "K", "C", "X"];
  const captures = sizes.map(size => `{%- capture tb_std_${size.toLowerCase()} -%}{%- render 'tb-bed-price', bed: product, model: ${model}, size: '${size}' -%}{%- endcapture -%}{%- assign tb_std_${size.toLowerCase()} = tb_std_${size.toLowerCase()} | plus: 0 -%}`).join("\n");
  let patched = markup
    .replace(/data-base="\d+">\$[\d,]+</, `data-base="{{ tb_std_q | divided_by: 100 }}">{{ tb_std_q | money_without_trailing_zeros }}<`)
    .replace(/(<input type="radio" name="size" value="([QKCX])") data-add="-?\d+"/g, (whole, start, size) => `${start} data-add="{{ tb_std_${size.toLowerCase()} | minus: tb_std_q | divided_by: 100 }}"`);
  if (patched === markup) warnings.add(`bed page ${slug}: no price found to connect`);
  const ld = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":{{ product.title | json }},"description":{{ product.description | strip_html | json }},"brand":{"@type":"Brand","name":"together bed"},"url":{{ canonical_url | json }},"offers":{"@type":"AggregateOffer","priceCurrency":{{ cart.currency.iso_code | json }},"lowPrice":{{ tb_std_x | divided_by: 100.0 | json }},"highPrice":{{ tb_std_k | divided_by: 100.0 | json }},"availability":"https://schema.org/InStock"}}</script>`;
  return `${captures}\n${patched}\n${ld}`;
}

/**
 * Sheets, pillows and protectors: the page's prices come from the store's variants (keyed the way
 * js/purecare/pdp.js looks them up: the size, or "size|fill"), and so does the product data for search engines.
 */
const STORE_PRICES = `<script>window.tbVariantPrices = { {%- for variant in product.variants -%}{%- assign tb_key = variant.option1 -%}{%- if product.options[1] == 'Fill' -%}{%- assign tb_key = variant.option1 | append: '|' | append: variant.option2 -%}{%- endif -%}{{ tb_key | json }}: {{ variant.price | divided_by: 100.0 }}{%- unless forloop.last -%},{%- endunless -%}{%- endfor -%} };</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":{{ product.title | json }},"description":{{ product.description | strip_html | json }},"brand":{"@type":"Brand","name":{{ product.vendor | json }}},"url":{{ canonical_url | json }},"offers":{"@type":"AggregateOffer","priceCurrency":{{ cart.currency.iso_code | json }},"lowPrice":{{ product.price_min | divided_by: 100.0 | json }},"highPrice":{{ product.price_max | divided_by: 100.0 | json }},"availability":"https://schema.org/{% if product.available %}InStock{% else %}OutOfStock{% endif %}"}}</script>`;

/* ---------- Build ---------- */
await rm(OUT, { recursive: true, force: true });
await cp(SRC, OUT, { recursive: true });
await rm(path.join(OUT, "js"), { recursive: true, force: true });
await rm(path.join(OUT, "README.md"), { force: true });

const noFooter = [];
for (const [file, name, slug] of PAGE_TEMPLATES) {
  if (!existsSync(path.join(V2, file))) { warnings.add(`missing concept page ${file}`); continue; }
  const page = await readPage(file);
  await write(`sections/tb-page-${slug}.liquid`, pageMarkup(page) + schema(page.title.split("|")[0].trim() || slug));
  await write(`templates/${name}.json`, template(`tb-page-${slug}`));
  if (!page.hasFooter) noFooter.push(name);
}

/* Products: one template; each concept product page is a snippet, chosen by the product's handle. */
const productCases = [];
for (const folder of PRODUCT_FOLDERS) {
  for (const entry of await readdir(path.join(V2, folder), { withFileTypes: true })) {
    if (!entry.isDirectory() || !existsSync(path.join(V2, folder, entry.name, "index.html"))) continue;
    const page = await readPage(`${folder}/${entry.name}/index.html`);
    const handle = folder === "beds" ? `${entry.name}-bed` : entry.name;
    let markup = pageMarkup(page);
    if (folder === "beds") markup = bedPrices(markup, entry.name);
    else markup += "\n" + STORE_PRICES;
    await write(`snippets/tb-product-${handle}.liquid`, markup + "\n");
    productCases.push(handle);
  }
}
await write("sections/tb-product.liquid", [
  `{%- comment -%} Product pages: the concept site's page for this product, or a plain product page for anything new. {%- endcomment -%}`,
  `{%- case product.handle -%}`,
  ...productCases.map(handle => `  {%- when '${handle}' -%}{%- render 'tb-product-${handle}', product: product -%}`),
  `  {%- else -%}{%- render 'tb-product-plain', product: product -%}`,
  `{%- endcase -%}`
].join("\n") + schema("Product"));
await write("templates/product.json", template("tb-product"));

/* Collections the same way, by handle. */
const collectionCases = [];
for (const [file, handle] of COLLECTIONS) {
  if (!existsSync(path.join(V2, file))) continue;
  const page = await readPage(file);
  await write(`snippets/tb-collection-${handle}.liquid`, pageMarkup(page) + "\n");
  collectionCases.push(handle);
}
await write("sections/tb-collection.liquid", [
  `{%- case collection.handle -%}`,
  ...collectionCases.map(handle => `  {%- when '${handle}' -%}{%- render 'tb-collection-${handle}' -%}`),
  `  {%- else -%}{%- render 'tb-collection-plain', collection: collection -%}`,
  `{%- endcase -%}`
].join("\n") + schema("Collection"));
await write("templates/collection.json", template("tb-collection"));

/* Header and footer, from the concept pages. */
const fitHtml = await read("fit/index.html"), buildHtml = await read("build/index.html");
const header = fitHtml.match(/<!-- site-header:start -->([\s\S]*?)<!-- site-header:end -->/)[1];
const footer = buildHtml.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)[0];
const headerMarkup = rewrite(liquidSafe(header.replace(/\s*<script type="module" src="[^"]*"><\/script>/g, "").trim()), "fit/index.html");
const footerMarkup = rewrite(liquidSafe(footer), "build/index.html");
await write("sections/tb-header.liquid", bases(headerMarkup) + "\n" + headerMarkup + schema("Header"));
await write("sections/tb-footer.liquid", bases(footerMarkup) + "\n" + footerMarkup + schema("Footer"));

const layout = await readFile(path.join(OUT, "layout/theme.liquid"), "utf8");
await write("layout/theme.liquid", layout.replace("/*NO_FOOTER*/", noFooter.length ? noFooter.map(name => `template == '${name}'`).join(" or ") : "false"));

/* CSS, font, favicon, content files. */
for (const name of BASE_CSS) await write(`assets/tb-${name}.css`, (await read(`css/${name}.css`)).replace(/url\("?\.\.\/fonts\/([^")]+)"?\)/g, 'url("tb-$1")'));
for (const name of await readdir(path.join(V2, "css/pages"))) {
  await write(`assets/tb-page-${name}`, (await read(`css/pages/${name}`)).replace(/url\("?\.\.\/\.\.\/fonts\/([^")]+)"?\)/g, 'url("tb-$1")'));
}
await copyFile(path.join(V2, "fonts/albert-sans-latin.woff2"), path.join(OUT, "assets/tb-albert-sans-latin.woff2"));
await copyFile(path.join(V2, "img/favicon.svg"), path.join(OUT, "assets/tb-favicon.svg"));
await write("assets/tb-base.txt", "Marks where this theme's assets live (snippets/tb-globals.liquid).\n");
for (const name of await readdir(path.join(V2, "data"))) if (name.endsWith(".json")) await copyFile(path.join(V2, "data", name), path.join(OUT, "assets", dataAsset(`data/${name}`)));
await copyFile(path.join(V2, "js/shared/search-index.json"), path.join(OUT, "assets", dataAsset("js/shared/search-index.json")));

/* Scripts: one bundle per page script, shared code split into chunks, the two Shopify swaps. */
const esbuild = await import("esbuild").catch(() => null);
if (!esbuild) throw new Error("esbuild is missing: run npm install in v2/ first");
const SWAPS = { [path.join(V2, "js/shared/paths.js")]: path.join(SRC, "js/paths.js"), [path.join(V2, "js/shared/cart-store.js")]: path.join(SRC, "js/cart-store.js") };
await esbuild.build({
  entryPoints: Object.fromEntries([...entries].map(([name, script]) => [name, path.join(V2, script)])),
  bundle: true, format: "esm", splitting: true, minify: true, target: ["es2020", "safari15"],
  outdir: path.join(OUT, "assets"), entryNames: "[name]", chunkNames: "tb-chunk-[hash]",
  external: ["three", "three/addons/*"], logLevel: "warning",
  plugins: [{ name: "shopify-swaps", setup(build) {
    build.onResolve({ filter: /(paths|cart-store)\.js$/ }, args => {
      const resolved = path.resolve(args.resolveDir, args.path);
      return SWAPS[resolved] ? { path: SWAPS[resolved] } : undefined;
    });
  } }]
});

/* Files to upload to Shopify Files: every picture, clip and model the site can ask for. */
const allFiles = [];
const walk = async dir => { for (const entry of await readdir(path.join(V2, dir), { withFileTypes: true })) {
  const rel = `${dir}/${entry.name}`;
  if (entry.isDirectory()) await walk(rel); else allFiles.push(rel);
} };
for (const dir of ["img", "media", "models"]) await walk(dir);
const byName = new Map();
const media = allFiles.filter(isMedia);
for (const file of media) if (!mediaUrls[mediaAsset(file)]) await copyFile(path.join(V2, file), path.join(OUT, "assets", mediaAsset(file)));
const dataAssets = (await readdir(path.join(OUT, "assets"))).filter(name => /^tb-(data-.*|search-index)\.json$/.test(name));
await write("snippets/tb-asset-urls.liquid", [
  "{%- comment -%} Written by tools/build-shopify-theme.mjs: exact addresses for content files (versioned) and moved clips. {%- endcomment -%}",
  "<script>", "  window.tbTheme.urls = {",
  [...dataAssets.map(name => `    ${JSON.stringify(name)}: {{ '${name}' | asset_url | json }}`), ...Object.entries(mediaUrls).map(([name, url]) => `    ${JSON.stringify(name)}: ${JSON.stringify(url)}`)].join(",\n"),
  "  };", "</script>"].join("\n") + "\n");
for (const file of allFiles.filter(each => !isMedia(each))) {
  const name = fileName(file);
  if (byName.has(name)) throw new Error(`Two files flatten to ${name}: ${byName.get(name)} and ${file}`);
  byName.set(name, file);
}
await mkdir(SETUP, { recursive: true });
await writeFile(path.join(SETUP, "files-manifest.txt"), [...byName].map(([name, file]) => `${name}\t${file}`).join("\n") + "\n");
const missing = [...usedFiles].filter(name => !byName.has(name));
for (const name of missing) warnings.add(`page asks for a file that does not exist: ${name}`);
const outAt = process.argv.indexOf("--files-out");
if (outAt > 0) {
  const target = path.resolve(process.argv[outAt + 1]);
  await mkdir(target, { recursive: true });
  for (const [name, file] of byName) await copyFile(path.join(V2, file), path.join(target, name));
  console.log(`copied ${byName.size} files to ${target}`);
}

console.log(`shopify-theme/: ${PAGE_TEMPLATES.length} page templates, ${productCases.length} products, ${collectionCases.length} collections, ${entries.size} script bundles; ${media.length} clips and models in the theme; ${byName.size} pictures for Shopify Files`);
for (const warning of warnings) console.warn(`  note: ${warning}`);
