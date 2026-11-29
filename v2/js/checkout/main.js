/**
 * Checkout (checkout/index.html, written by tools/build-checkout.mjs). A design for now.
 * - The summary lists this visit's cart (js/shared/cart-store.js). A bed built in store is listed
 *   as "Paid in store" and left out of today's total; the store step appears for it, with only the
 *   stores that build that bed.
 * - A bed delivered to you offers standard or white glove delivery; white glove adds to the total.
 * - Place order checks the fields that are showing, then says checkout isn't switched on.
 *   Nothing is charged, sent or saved, and no card details are asked for.
 */
import { readCart } from "../shared/cart-store.js";

const data = JSON.parse(document.getElementById("checkout-data").textContent);
const { text } = data;
const form = document.querySelector("[data-checkout]");
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = value => "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const lines = readCart();
const lineOf = line => data.lines[(line.url || "").split("/")[1]];          // beds/<slug>/ -> line id
const inStore = line => line.kind === "bed" && line.where === "in store";
const storeBed = lines.find(inStore);
const homeBed = lines.find(line => line.kind === "bed" && !inStore(line));

if (!lines.length) {
  form.hidden = true;
  document.querySelector(".co-empty").hidden = false;
} else {
  setUp();
}

function setUp() {
  /* Delivery: bed choices only when a bed comes to the door */
  form.querySelector("[data-bed-delivery]").hidden = !homeBed;
  form.querySelector("[data-items-delivery]").hidden = Boolean(homeBed) || lines.every(inStore);

  /* The store step, for a bed built in store */
  const storeStep = document.getElementById("step-store");
  storeStep.hidden = !storeBed;
  if (storeBed) {
    const lineId = lineOf(storeBed);
    form.querySelector("[data-store-body]").textContent = fill(text.steps.store.body, { line: data.names[lineId] || "" });
    form.elements.store.insertAdjacentHTML("beforeend", data.stores.filter(store => !lineId || store.lines.includes(lineId))
      .map(store => `<option value="${store.id}">${escape(`${store.name}, ${store.city} ${store.region}`)}</option>`).join(""));
  } else {
    document.getElementById("step-payment").querySelector(".co-num").textContent = "3";
  }
  form.addEventListener("change", event => { if (event.target.name === "delivery") summary(); });
  summary();
}

function summary() {
  const words = text.summary;
  form.querySelector("[data-lines]").innerHTML = lines.map(line => `<li>
      <span class="co-line-name">${escape(line.name)}${line.quantity > 1 ? ` <span class="num">× ${line.quantity}</span>` : ""}
        <small>${escape(line.option)}${line.code ? ` · <span class="num">${escape(fill(words.bedCode, { code: line.code }))}</span>` : ""}</small></span>
      <span class="num">${inStore(line) ? escape(words.inStore) : money(line.price * line.quantity)}</span>
    </li>`).join("");
  const subtotal = lines.filter(line => !inStore(line)).reduce((sum, line) => sum + line.price * line.quantity, 0);
  const chosen = homeBed && form.querySelector("input[name=delivery]:checked");
  const delivery = chosen ? Number(chosen.dataset.cost) : 0;
  form.querySelector("[data-totals]").innerHTML = `
      <div><dt>${escape(words.subtotal)}</dt><dd class="num">${money(subtotal)}</dd></div>
      <div><dt>${escape(words.delivery)}</dt><dd class="num">${delivery ? money(delivery) : escape(words.free)}</dd></div>
      <div><dt>${escape(words.tax)}</dt><dd>${escape(words.taxLater)}</dd></div>
      <div class="co-total"><dt>${escape(words.total)}</dt><dd class="num">${money(subtotal + delivery)}</dd></div>`;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const status = form.querySelector("[data-status]");
  const missing = [...form.querySelectorAll("[required]")].filter(input => !input.closest("[hidden]") && !input.checkValidity());
  form.querySelectorAll("[aria-invalid]").forEach(input => input.removeAttribute("aria-invalid"));
  if (missing.length) {
    missing.forEach(input => input.setAttribute("aria-invalid", "true"));
    status.textContent = fill(text.missing, { fields: missing.map(input => form.querySelector(`label[for="${input.id}"]`).textContent.toLowerCase()).join(", ") });
    status.classList.add("is-bad");
    missing[0].focus();
    return;
  }
  status.classList.remove("is-bad");
  status.textContent = text.notYet;
});
