/**
 * Writes the Shopify product import (CSV) from the site's own data, so Shopify and the concept site
 * can never disagree on a price:
 *   - the three beds, one variant per size, SKU TB-<bed>-<size>, priced as lineup.js bedPrice() with Hybrid foam
 *     in every block (the Hybrid price for the size plus what the bed's top adds)
 *   - "Comfort foam", hidden from search, one variant per foam x size, SKU TB-FOAM-<foam>-<size>,
 *     priced per block as lineup.js foamStep(); the cart adds one per block (shopify/js/bed-cart.js)
 *   - the twelve PureCare products with their sizes, colors and fills
 * Run: node tools/build-shopify-import.mjs   ->   ../shopify-setup/products.csv
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { MODELS, MODEL_IDS, topStep, foamStep } from "../js/shared/lineup.js";
import { bedSku, foamSku, PAID_FOAMS } from "../shopify/js/bed-cart.js";

const here = new URL("../", import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, here), "utf8"));

/** Variant prices by SKU, in cents. Shared with the tests and the dev catalog. */
export function bedCatalog(beds) {
  const base = beds.lines.find(line => line.id === 1).fromPrice, catalog = {};
  for (const id of MODEL_IDS) for (const size of beds.sizes) {
    catalog[bedSku(id, size.id)] = { price: Math.round((base + (size.priceAdd || 0) + topStep(id, beds.pricing, size)) * 100), line: id, size: size.id };
  }
  for (const foam of PAID_FOAMS) for (const size of beds.sizes) {
    catalog[foamSku(foam, size.id)] = { price: Math.round(foamStep(foam, beds.pricing, size) * 100), foam, size: size.id };
  }
  return catalog;
}

const FOAM_WORDS = { memory: "Memory foam", latex: "Natural latex foam" };
const COLUMNS = ["Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Published", "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value",
  "Variant SKU", "Variant Grams", "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price", "Variant Requires Shipping", "Variant Taxable",
  "SEO Title", "SEO Description", "Status"];
const csvCell = value => { const text = value == null ? "" : String(value); return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; };

export async function productRows() {
  const [beds, purecare] = await Promise.all([read("data/beds.json"), read("data/purecare.json")]);
  const catalog = bedCatalog(beds), rows = [];
  const push = (product, variant, first) => rows.push({ ...(first ? product : { Handle: product.Handle }), ...variant });
  for (const line of beds.lines) {
    const product = { Handle: `${line.slug}-bed`, Title: `${line.name} bed`, "Body (HTML)": `<p>${line.rule}</p>`, Vendor: "together bed", Type: "Mattress",
      Tags: `bed, ${MODELS[line.id].foam}`, Published: "TRUE", "Option1 Name": "Size", "SEO Title": `${line.name} bed | together bed`, "SEO Description": line.rule, Status: "active" };
    beds.sizes.forEach((size, index) => push(product, { "Option1 Value": size.label, "Variant SKU": bedSku(line.id, size.id), "Variant Grams": 0,
      "Variant Inventory Policy": "continue", "Variant Fulfillment Service": "manual", "Variant Price": (catalog[bedSku(line.id, size.id)].price / 100).toFixed(2),
      "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE" }, index === 0));
  }
  const foam = { Handle: "comfort-foam", Title: "Comfort foam", "Body (HTML)": "<p>One comfort block's foam, added by Sleep Fit and Customize your own. Not sold on its own.</p>",
    Vendor: "together bed", Type: "Bed part", Tags: "hidden, bed-part", Published: "TRUE", "Option1 Name": "Foam", "Option2 Name": "Size", Status: "active" };
  let first = true;
  for (const kind of PAID_FOAMS) for (const size of beds.sizes) {
    push(foam, { "Option1 Value": FOAM_WORDS[kind], "Option2 Value": size.label, "Variant SKU": foamSku(kind, size.id), "Variant Grams": 0, "Variant Inventory Policy": "continue",
      "Variant Fulfillment Service": "manual", "Variant Price": (catalog[foamSku(kind, size.id)].price / 100).toFixed(2), "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE" }, first);
    first = false;
  }
  for (const [department, type] of [["sheets", "Sheets"], ["pillows", "Pillows"], ["protectors", "Mattress protector"]]) {
    for (const item of purecare[department].products) {
      const second = item.colors ? ["Color", item.colors.map(color => color[0])] : item.fills ? ["Fill", item.fills] : null;
      const product = { Handle: item.h, Title: item.name, "Body (HTML)": `<p>${item.line}</p>${item.details ? `<ul>${item.details.map(detail => `<li>${detail}</li>`).join("")}</ul>` : ""}`,
        Vendor: "PureCare", Type: type, Tags: `purecare, ${department}, ${item.group || ""}`, Published: "TRUE", "Option1 Name": "Size", "Option2 Name": second ? second[0] : "",
        "SEO Title": `${item.name} | together bed`, "SEO Description": item.line, Status: "active" };
      let firstRow = true;
      for (const size of item.sizes) for (const value of second ? second[1] : [null]) {
        const price = item.prices[second?.[0] === "Fill" ? `${size}|${value}` : size];
        if (price == null) continue;
        push(product, { "Option1 Value": size, "Option2 Value": value ?? "", "Variant SKU": `PC-${item.h}-${size}${value ? `-${value}` : ""}`.replace(/[^A-Za-z0-9-]+/g, "-"),
          "Variant Grams": 0, "Variant Inventory Policy": "deny", "Variant Fulfillment Service": "manual", "Variant Price": Number(price).toFixed(2),
          "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE" }, firstRow);
        firstRow = false;
      }
    }
  }
  return rows;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = await productRows();
  const out = new URL("../shopify-setup/", here);
  await mkdir(out, { recursive: true });
  await writeFile(new URL("products.csv", out), [COLUMNS.join(","), ...rows.map(row => COLUMNS.map(column => csvCell(row[column])).join(","))].join("\n") + "\n");
  console.log(`shopify-setup/products.csv: ${rows.length} rows`);
}
