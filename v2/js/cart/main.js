/**
 * The cart page: each line with its picture, choices and price, quantity and remove,
 * then the subtotal. A bed shows its build code and cannot be doubled (one bed per code).
 * Beds sold in store only say so and point to the store finder. Check out opens the checkout page (a design for now: nothing is charged).
 */
import { readCart, setQuantity, cartTotal } from "../shared/cart-store.js";
import { siteUrl } from "../shared/paths.js";

const app = document.getElementById("cart-app");
const text = JSON.parse(app.dataset.copy);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = value => "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A bed has no photo of its own: it is drawn as its two sides of three zones, in glass. */
const bedArt = () => `<span class="cart-bed-art" aria-hidden="true">${Array.from({ length: 6 }, (_, index) =>
  `<i class="pane sq${index % 2 ? " is-right" : ""}" style="--c:var(--color-${index % 2 ? "rose" : "apricot"});--a:${[0.42, 0.64, 0.42][Math.floor(index / 2)]}"></i>`).join("")}</span>`;

function lineHtml(line) {
  const picture = line.kind === "bed" ? bedArt() : `<img src="${escapeHtml(/^https?:/.test(line.image || "") ? line.image : siteUrl(line.image))}" alt="" width="300" height="300" loading="lazy">`;
  const quantity = line.kind === "bed"
    ? ""
    : `<label class="field cart-qty"><span class="visually-hidden">${escapeHtml(text.qty)}</span>
        <select data-key="${escapeHtml(line.key)}">${Array.from({ length: Math.max(6, line.quantity) }, (_, index) => `<option${index + 1 === line.quantity ? " selected" : ""}>${index + 1}</option>`).join("")}</select></label>`;
  const bedNotes = line.kind !== "bed" ? "" : `
        <p class="cart-code"><span>${escapeHtml(text.code)}</span> ${/^[0-9A-Z]{3}-[0-9A-Z]{3}(-[0-9A-Z]{3})?$/.test(line.code) ? `<a class="num" href="${siteUrl("build/?code=")}${escapeHtml(line.code)}"><strong>${escapeHtml(line.code)}</strong></a>` : `<strong class="num">${escapeHtml(line.code)}</strong>`}</p>
        ${line.where === "in store" ? `<p class="cart-instore">${escapeHtml(text.inStore)} <a href="${siteUrl("stores/")}">${escapeHtml(text.pickStore)}</a></p>` : `<p class="cart-instore">${escapeHtml(text.bedNote)}</p>`}
        <a class="cart-edit" href="${siteUrl("fit/")}">${escapeHtml(text.edit)}</a>`;
  return `<li class="cart-line mold">
      <a class="cart-picture" href="${escapeHtml(siteUrl(line.url))}">${picture}</a>
      <div class="cart-info">
        <a class="cart-name" href="${escapeHtml(siteUrl(line.url))}">${escapeHtml(line.name)}</a>
        <p class="cart-option">${escapeHtml(line.option)}</p>${bedNotes}
        <div class="cart-controls">${quantity}<button class="btn btn-quiet" type="button" data-remove="${escapeHtml(line.key)}">${escapeHtml(text.remove)}</button></div>
      </div>
      <p class="cart-price num">${money(line.price * line.quantity)}</p>
    </li>`;
}

function render() {
  const lines = readCart();
  if (!lines.length) {
    app.innerHTML = `<div class="well cart-empty"><h2>${escapeHtml(text.empty)}</h2><p>${escapeHtml(text.emptyBody)}</p>
      <div class="cart-actions"><a class="btn" href="${siteUrl("fit/")}">${escapeHtml(text.build)}</a><a class="btn btn-quiet" href="${siteUrl("sheets/")}">${escapeHtml(text.sheets)}</a><a class="btn btn-quiet" href="${siteUrl("pillows/")}">${escapeHtml(text.pillows)}</a></div></div>`;
    return;
  }
  const sorted = [...lines].sort((a, b) => (b.kind === "bed") - (a.kind === "bed"));
  app.innerHTML = `<div class="cart-layout">
    <ol class="cart-lines">${sorted.map(lineHtml).join("")}</ol>
    <aside class="cart-summary well">
      <p class="cart-subtotal"><span>${escapeHtml(text.subtotal)}</span> <strong class="num">${money(cartTotal(lines))}</strong></p>
      <p class="cart-small">${escapeHtml(text.shipping)}</p>
      <a class="btn cart-checkout" href="${siteUrl("checkout/")}">${escapeHtml(text.checkout)}</a>
    </aside>
  </div>`;
}

app.addEventListener("change", event => { if (event.target.dataset.key) { setQuantity(event.target.dataset.key, event.target.value); render(); } });
app.addEventListener("click", event => {
  const remove = event.target.closest("[data-remove]");
  if (remove) { setQuantity(remove.dataset.remove, 0); render(); }
});
addEventListener("pageshow", render);
render();
