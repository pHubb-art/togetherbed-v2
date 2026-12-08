/**
 * A bed's cart lines in Shopify, made from its pattern (the nine-character code) and nothing else.
 *
 * Prices follow data/beds.json exactly (lineup.js bedPrice): the bed's own variant carries the Hybrid
 * price for the size plus what its top adds; every comfort block in memory foam or natural latex foam
 * adds one "comfort foam" item in that size. Hybrid foam adds nothing. So:
 *   Natural Queen, all six blocks natural latex foam = Natural Queen variant + 6 x natural latex foam (Queen)
 * The pattern rides on the bed line (a property the customer sees); the foam lines carry it hidden,
 * so the cart can show a bed and its foams as one row and remove them together.
 *
 * SKUs tie it together (the product import in tools/build-shopify-import.mjs writes the same ones):
 *   bed     TB-<bed 1-3>-<size Q|K|C|X>        foam   TB-FOAM-<memory|latex>-<size>
 */
import { decodeBed } from "../../js/shared/bed-code.js";

export const bedSku = (line, size) => `TB-${line}-${size}`;
export const foamSku = (foam, size) => `TB-FOAM-${foam}-${size}`;
export const PAID_FOAMS = ["memory", "latex"];

/**
 * @param code          a pattern, typed any way decodeBed accepts
 * @param variantBySku  { sku: { id, price } } for the store's bed and foam variants
 * @returns items for Shopify's /cart/add.js
 */
export function bedCartItems(code, variantBySku) {
  const bed = decodeBed(code);
  if (!bed) throw new Error(`Not a together bed pattern: ${code}`);
  const need = sku => {
    const variant = variantBySku[sku];
    if (!variant) throw new Error(`No product variant with SKU ${sku}`);
    return variant.id;
  };
  const sides = bed.size === "X" ? 1 : 2;
  const blocks = bed.foams.slice(0, sides).flat();
  const items = [{ id: need(bedSku(bed.line, bed.size)), quantity: 1, properties: { Pattern: bed.code, _pattern_version: String(bed.version) } }];
  for (const foam of PAID_FOAMS) {
    const count = blocks.filter(each => each === foam).length;
    if (count) items.push({ id: need(foamSku(foam, bed.size)), quantity: count, properties: { _for_pattern: bed.code } });
  }
  return items;
}

/** What those items cost, in cents (for tests and the cart summary). */
export const itemsTotal = (items, variantBySku) => {
  const byId = Object.fromEntries(Object.values(variantBySku).map(variant => [variant.id, variant.price]));
  return items.reduce((sum, item) => sum + byId[item.id] * item.quantity, 0);
};
