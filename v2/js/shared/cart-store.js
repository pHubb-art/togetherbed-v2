/**
 * The cart, kept for this visit only (session storage, nothing sent anywhere).
 * A line carries everything it needs to show itself, so the cart page needs no catalog:
 *   { key, kind: "bed" | "purecare", name, option, price, quantity, url, image?, code?, where? }
 * "key" is what makes two lines the same thing (product plus its choices, or a bed's build code).
 * Every page that changes the cart fires "cart:change" so the header count can follow.
 */
import { saveState, readState } from "./storage.js";

const NAME = "cart-v2", MAX = 99;
const clean = quantity => Math.min(Math.max(Math.floor(Number(quantity)) || 0, 0), MAX);

export function readCart() {
  const lines = readState(NAME, []);
  return Array.isArray(lines) ? lines.filter(line => line && line.key && line.quantity > 0 && Number.isFinite(line.price)) : [];
}

function write(lines) {
  saveState(NAME, lines);
  document.dispatchEvent(new CustomEvent("cart:change", { detail: { lines } }));
  return lines;
}

/** Add a line; the same key again raises its quantity. A bed is one per build code. */
export function addLine(line, quantity = 1) {
  const lines = readCart(), existing = lines.find(each => each.key === line.key);
  if (existing) existing.quantity = line.kind === "bed" ? 1 : clean(existing.quantity + quantity);
  else lines.push({ ...line, quantity: line.kind === "bed" ? 1 : clean(quantity) });
  return write(lines);
}

/** Set a line's quantity; zero removes it. */
export function setQuantity(key, quantity) {
  const next = clean(quantity);
  return write(readCart().flatMap(line => line.key !== key ? [line] : next ? [{ ...line, quantity: next }] : []));
}

export const cartCount = lines => lines.reduce((sum, line) => sum + line.quantity, 0);
export const cartTotal = lines => Math.round(lines.reduce((sum, line) => sum + line.price * line.quantity, 0) * 100) / 100;
