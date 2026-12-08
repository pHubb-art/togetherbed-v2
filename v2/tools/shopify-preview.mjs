/**
 * A local stand-in for a Shopify store, to look at the built theme (../shopify-theme) without one.
 *
 *   node tools/shopify-preview.mjs [port]      then open http://localhost:<port>/
 *
 * It renders the theme's Liquid with liquidjs, serves theme assets at /assets/ and the site's pictures,
 * clips and models at /files/ under their Shopify Files names, and answers Shopify's cart calls
 * (/cart.js, /cart/add.js, /cart/update.js, /products/<handle>.js) from memory, using the same products
 * as the import file (tools/build-shopify-import.mjs). Real Shopify filters are only imitated: this is for
 * checking pages, links and the cart flow, not a replacement for a development store.
 */
import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Liquid, Tag } from "liquidjs";
import { productRows } from "./build-shopify-import.mjs";

const V2 = fileURLToPath(new URL("../", import.meta.url));
const THEME = path.join(V2, "..", "shopify-theme");
const PORT = Number(process.argv[2]) || 9292;
const locales = JSON.parse(await readFile(path.join(THEME, "locales/en.default.json"), "utf8"));
const manifest = new Map((await readFile(path.join(V2, "..", "shopify-setup/files-manifest.txt"), "utf8")).trim().split("\n").map(line => line.split("\t")));

/* ---------- Products, from the import rows ---------- */
const products = {};
let nextId = 40000;
for (const row of await productRows()) {
  const product = products[row.Handle] ||= { id: nextId++, handle: row.Handle, title: row.Title, vendor: row.Vendor, description: row["Body (HTML)"], tags: (row.Tags || "").split(", "),
    options: [row["Option1 Name"], row["Option2 Name"]].filter(Boolean), variants: [], url: `/products/${row.Handle}`, media: [] };
  const options = [row["Option1 Value"], row["Option2 Value"]].filter(Boolean);
  product.variants.push({ id: nextId++, sku: row["Variant SKU"], price: Math.round(Number(row["Variant Price"]) * 100), title: options.join(" / "), options, option1: options[0], option2: options[1], available: true });
}
for (const product of Object.values(products)) Object.assign(product, { price: Math.min(...product.variants.map(variant => variant.price)), price_min: Math.min(...product.variants.map(variant => variant.price)), price_max: Math.max(...product.variants.map(variant => variant.price)), available: true,
  selected_or_first_available_variant: product.variants[0], has_only_default_variant: false, featured_media: null });
const variantById = new Map(Object.values(products).flatMap(product => product.variants.map(variant => [variant.id, { variant, product }])));

/* ---------- The cart ---------- */
let cart = [];
const cartJson = () => ({ token: "preview", currency: "USD", item_count: cart.reduce((sum, item) => sum + item.quantity, 0), total_price: cart.reduce((sum, item) => sum + item.final_line_price, 0),
  items: cart.map(item => ({ ...item, final_line_price: item.final_price * item.quantity })) });
function addItems(items) {
  for (const { id, quantity = 1, properties = {} } of items) {
    const found = variantById.get(Number(id));
    if (!found) throw new Error(`no variant ${id}`);
    const key = `${id}:${JSON.stringify(properties)}`;
    const line = cart.find(item => item.key === key);
    if (line) line.quantity += quantity;
    else cart.push({ key, id: Number(id), quantity, properties, product_title: found.product.title, handle: found.product.handle, variant_title: found.variant.title, final_price: found.variant.price, url: `${found.product.url}?variant=${id}`, image: null, sku: found.variant.sku });
  }
}

/* ---------- Liquid ---------- */
const engine = new Liquid({ globals: { all_products: products, routes: { root_url: "/", cart_url: "/cart", account_url: "/account", search_url: "/search", collections_url: "/collections", all_products_collection_url: "/collections/all" }, cart: { currency: { iso_code: "USD" } }, shop: { name: "together bed" } }, root: [path.join(THEME, "sections"), path.join(THEME, "snippets"), path.join(THEME, "layout"), path.join(THEME, "templates")], extname: ".liquid", cache: false, strictFilters: false });
const money = cents => `$${(Number(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
engine.registerFilter("asset_url", name => `/assets/${name}?v=1`);
engine.registerFilter("file_url", name => `/files/${name}`);
engine.registerFilter("stylesheet_tag", url => `<link rel="stylesheet" href="${url}" media="all">`);
engine.registerFilter("preload_tag", (url, ...args) => `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`);
engine.registerFilter("money", money);
engine.registerFilter("money_without_trailing_zeros", cents => money(cents).replace(/\.00$/, ""));
engine.registerFilter("t", key => key.split(".").reduce((value, part) => value?.[part], locales) ?? key);
engine.registerFilter("image_url", () => "");
engine.registerFilter("image_tag", () => "");
engine.registerFilter("default_pagination", () => "");
const schemaTag = class extends Tag { constructor(token, remain, liquid) { super(token, remain, liquid); this.tokens = []; while (remain.length) { const next = remain.shift(); if (next.name === "endschema") return; } } * render() { return ""; } };
engine.registerTag("schema", schemaTag);
engine.registerTag("section", class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.name = token.args.trim().replace(/['"]/g, ""); }
  * render(ctx) { return yield engine.renderFile(this.name, ctx.getAll()); }
});
engine.registerTag("form", class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.body = []; const stream = liquid.parser.parseStream(remain).on("tag:endform", () => stream.stop()).on("template", tpl => this.body.push(tpl)).on("end", () => { throw new Error("form not closed"); }); stream.start(); }
  * render(ctx, emitter) { emitter.write('<form method="post" action="/cart/add">'); yield this.liquid.renderer.renderTemplates(this.body, ctx, emitter); emitter.write("</form>"); }
});

async function renderTemplate(name, scope) {
  const file = path.join(THEME, "templates", `${name}.json`);
  if (!existsSync(file)) return null;
  const json = JSON.parse(await readFile(file, "utf8"));
  let content = "";
  for (const id of json.order) content += `<div id="shopify-section-${id}" class="shopify-section">${await engine.renderFile(json.sections[id].type, scope)}</div>`;
  return engine.renderFile("theme", { ...scope, template: name, content_for_layout: content });
}

const base = { shop: { name: "together bed", url: `http://localhost:${PORT}` }, request: { locale: { iso_code: "en" } }, cart: { currency: { iso_code: "USD" } },
  routes: { root_url: "/", cart_url: "/cart", account_url: "/account", search_url: "/search", collections_url: "/collections", all_products_collection_url: "/collections/all" },
  all_products: products, content_for_header: `<script>window.Shopify = { routes: { root: "/" } };</script>`, canonical_url: "" };

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".glb": "model/gltf-binary", ".woff2": "font/woff2", ".txt": "text/plain" };
const send = (res, status, body, type = "text/html; charset=utf-8") => { res.writeHead(status, { "Content-Type": type }); res.end(body); };
const body = req => new Promise(resolve => { let data = ""; req.on("data", chunk => { data += chunk; }); req.on("end", () => resolve(data ? JSON.parse(data) : {})); });

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`), route = url.pathname.replace(/\/$/, "") || "/";
    if (route.startsWith("/assets/")) { const file = path.join(THEME, "assets", path.basename(route)); return existsSync(file) ? send(res, 200, await readFile(file), TYPES[path.extname(file)] || "application/octet-stream") : send(res, 404, "missing asset"); }
    if (route.startsWith("/files/")) { const source = manifest.get(decodeURIComponent(path.basename(route))); return source ? send(res, 200, await readFile(path.join(V2, source)), TYPES[path.extname(source)] || "application/octet-stream") : send(res, 404, "missing file"); }
    if (route === "/cart.js") return send(res, 200, JSON.stringify(cartJson()), "application/json");
    if (route === "/cart/add.js") { const data = await body(req); addItems(data.items || [data]); return send(res, 200, JSON.stringify({ items: data.items }), "application/json"); }
    if (route === "/cart/update.js") { const { updates = {} } = await body(req); cart = cart.flatMap(item => item.key in updates ? (updates[item.key] > 0 ? [{ ...item, quantity: updates[item.key] }] : []) : [item]); return send(res, 200, JSON.stringify(cartJson()), "application/json"); }
    const productJs = route.match(/^\/products\/([\w-]+)\.js$/);
    if (productJs) return products[productJs[1]] ? send(res, 200, JSON.stringify(products[productJs[1]]), "application/json") : send(res, 404, "{}", "application/json");
    let html = null;
    const [, kind, handle] = route.match(/^\/(pages|products|collections)\/([\w-]+)$/) || [];
    if (route === "/") html = await renderTemplate("index", { ...base, page_title: "together bed" });
    else if (route === "/cart") html = await renderTemplate("cart", { ...base, page_title: "Cart" });
    else if (kind === "pages") html = await renderTemplate(`page.${handle}`, { ...base, page_title: handle }) ?? await renderTemplate("page", { ...base, page: { title: handle, content: "" } });
    else if (kind === "products" && products[handle]) html = await renderTemplate("product", { ...base, product: products[handle], page_title: products[handle].title });
    else if (kind === "collections") html = await renderTemplate("collection", { ...base, collection: { handle, title: handle, products: Object.values(products).filter(product => handle === "all" || product.tags.includes(handle)) }, page_title: handle });
    if (html == null) html = await renderTemplate("404", { ...base, page_title: "Not found" }).then(page => { res.statusCode = 404; return page; });
    send(res, res.statusCode || 200, html);
  } catch (error) { console.error(error); send(res, 500, `<pre>${String(error.stack || error).replace(/</g, "&lt;")}</pre>`); }
}).listen(PORT, () => console.log(`theme preview on http://localhost:${PORT}/`));
