/**
 * The theme's version of js/shared/cart-store.js (the build swaps it in): the same calls, backed by
 * Shopify's cart instead of this visit's session storage, so every page that adds to the cart or shows
 * it works unchanged.
 *
 * readCart() has to answer at once, so it reads the last copy of the Shopify cart this tab saw
 * (kept in session storage) and every change fetches the real cart and fires "cart:change" again.
 * Lines come back in the concept site's shape:
 *   { key, kind: "bed" | "purecare", name, option, price, quantity, url, image?, code? }
 * A bed and its comfort foam lines are one line here, with their prices added together.
 */
import { saveState, readState } from "../../js/shared/storage.js";
import { bedCartItems } from "./bed-cart.js";
import { siteUrl } from "./paths.js";

const NAME = "shopify-cart";
const root = () => (window.Shopify?.routes?.root || "/");
const announce = lines => { document.dispatchEvent(new CustomEvent("cart:change", { detail: { lines } })); return lines; };

/** A Shopify cart as the concept site's lines. */
export function linesFrom(cart) {
  const items = cart?.items || [];
  const foamsOf = code => items.filter(item => item.properties?._for_pattern === code);
  const beds = items.filter(item => item.properties?.Pattern);
  const codes = new Set(beds.map(item => item.properties.Pattern));
  const bedLines = beds.map(item => {
    const extras = foamsOf(item.properties.Pattern);
    return {
      key: item.key, keys: [item.key, ...extras.map(extra => extra.key)], kind: "bed", code: item.properties.Pattern,
      name: item.product_title, option: item.variant_title || "", quantity: item.quantity, where: "online",
      price: (item.final_line_price + extras.reduce((sum, extra) => sum + extra.final_line_price, 0)) / 100 / item.quantity,
      url: item.url
    };
  });
  const others = items.filter(item => !item.properties?.Pattern && !codes.has(item.properties?._for_pattern)).map(item => ({
    key: item.key, keys: [item.key], kind: "purecare", name: item.product_title, option: item.variant_title || "",
    quantity: item.quantity, price: item.final_price / 100, url: item.url,
    image: item.image || (item.handle ? siteUrl(`img/purecare/${item.handle}-01-400.webp`) : "")   // until the product has its own photo in Shopify
  }));
  return [...bedLines, ...others];
}

export function readCart() {
  const lines = readState(NAME, []);
  return Array.isArray(lines) ? lines : [];
}

const remember = cart => { const lines = linesFrom(cart); saveState(NAME, lines); return announce(lines); };

async function call(path, body) {
  const response = await fetch(root() + path, body ? { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) } : { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Shopify cart ${path}: ${response.status} ${await response.text().catch(() => "")}`);
  return response.json();
}

export const refreshCart = () => call("cart.js").then(remember);

/** Tell the visitor in the page's own toast when something did not reach the cart (pages say "Added" at once). */
function sayFailed(error, line) {
  console.error(error);
  document.dispatchEvent(new CustomEvent("cart:error", { detail: { error, line } }));
  setTimeout(() => {
    let toast = document.querySelector(".toast");
    if (!toast) { toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
    toast.textContent = "Sorry, that did not reach your cart. Please try again.";
    toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { toast.hidden = true; }, 6000);
  }, 0);
}

let adding = Promise.resolve();   // one add at a time, so a double tap can't put the same bed in twice

/** Add a line. A bed is added from its pattern alone; one bed per pattern. A PureCare line by its product and options. */
export function addLine(line, quantity = 1) {
  adding = adding.then(async () => {
    try {
      if (line.kind === "bed") {
        const now = await refreshCart();   // ask Shopify, not this tab's memory: the bed may be in the cart from another tab
        if (now.some(each => each.kind === "bed" && each.code === line.code)) return;
        await call("cart/add.js", { items: bedCartItems(line.code, window.tbTheme?.catalog || {}) });
      } else {
        const handle = String(line.key).split("|")[0];
        const product = await call(`products/${handle}.js`);
        const wanted = String(line.option).split(", ").filter(Boolean);
        const variant = product.variants.find(each => wanted.length === each.options.length && wanted.every(value => each.options.includes(value)));
        if (!variant) throw new Error(`No variant of ${handle} for ${line.option}`);   // never a different size or color than the one picked
        if (!variant.available) throw new Error(`${handle} ${line.option} is sold out`);
        await call("cart/add.js", { items: [{ id: variant.id, quantity: Math.max(1, Math.floor(quantity) || 1) }] });
      }
    } catch (error) { sayFailed(error, line); }
    return refreshCart().catch(() => readCart());
  });
  return adding;
}

/** Set a line's quantity; zero removes it (a bed together with its foam lines). */
export function setQuantity(key, quantity) {
  const line = readCart().find(each => each.key === key);
  if (!line) return readCart();
  const next = line.kind === "bed" ? (quantity > 0 ? 1 : 0) : Math.max(0, Math.floor(Number(quantity)) || 0);
  const lines = readCart().flatMap(each => each.key !== key ? [each] : next ? [{ ...each, quantity: next }] : []);
  saveState(NAME, lines);   // show the change at once; the real cart follows
  const updates = Object.fromEntries((line.kind === "bed" && next === 0 ? line.keys : [key]).map(each => [each, next]));
  call("cart/update.js", { updates }).then(remember).catch(error => { console.error(error); refreshCart(); });
  return announce(lines);
}

export const cartCount = lines => lines.reduce((sum, line) => sum + line.quantity, 0);
export const cartTotal = lines => Math.round(lines.reduce((sum, line) => sum + line.price * line.quantity, 0) * 100) / 100;

if (typeof window !== "undefined" && window.tbTheme) refreshCart().catch(() => {});
