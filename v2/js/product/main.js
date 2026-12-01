/**
 * A bed page.
 * - Photos: js/shared/gallery.js (swipe, a thumbnail strip with arrows, full screen).
 * - Cover: shows that cover's photos and hides the others.
 * - Size: updates the price and the dimensions.
 * - On phones, a bar with the price and the button slides up once the main button is off screen.
 * The form itself is plain HTML: "Build your bed" opens Sleep Fit with the choices in the address.
 */
import { setupGallery } from "../shared/gallery.js";
import { readState } from "../shared/storage.js";

const form = document.getElementById("buy-form");
const gallery = document.getElementById("gallery");
const price = document.getElementById("bed-price");
const photos = setupGallery(gallery);
const money = amount => `$${amount.toLocaleString("en-US")}`;

/* ---------- Photos: js/shared/gallery.js; a cover shows its own photos and hides the others ---------- */
function showCover(cover) {
  for (const item of gallery.querySelectorAll("li[data-cover]")) item.hidden = item.dataset.cover !== cover;
  photos.refresh();
}

/* ---------- Price and dimensions ---------- */
function showSize() {
  const size = form.querySelector("input[name='size']:checked");
  const total = money(Number(price.dataset.base) + Number(size.dataset.add || 0));
  price.textContent = total;
  document.getElementById("bed-size-name").textContent = size.dataset.label;
  document.getElementById("bed-dims").firstChild.textContent = `${size.dataset.dims} `;
  document.querySelectorAll("[data-price]").forEach(spot => { spot.textContent = total; });
}

form.addEventListener("change", event => {
  if (event.target.name === "cover") showCover(event.target.value);
  if (event.target.name === "size") showSize();
});
showCover(form.querySelector("input[name='cover']:checked").value);
showSize();

/* ---------- The bar that follows on phones ---------- */
const bar = document.getElementById("buy-bar"), button = document.getElementById("buy-button");
if (bar && "IntersectionObserver" in window) {
  bar.hidden = false;
  new IntersectionObserver(([entry]) => {
    bar.classList.toggle("is-up", !entry.isIntersecting && entry.boundingClientRect.top < 0);
  }).observe(button);
}

/* ---------- A bed this visitor already built (Patrick, 2026-12-01) ----------
   Sleep Fit keeps each finished build for this browser session (nothing is sent anywhere). If one is
   this model, it shows here with "Review and add to cart", which opens that build's final card. */
const mine = document.getElementById("my-build");
const built = mine && (readState("builds", {}) || {})[mine.dataset.bed];
if (built) {
  const escape = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  mine.innerHTML = `<p><strong>${escape(mine.dataset.title)}</strong> <span class="num">${escape(mine.dataset.pattern.replace("{code}", built.code))}</span></p>
    <a class="btn" href="${escape(mine.dataset.href)}">${escape(mine.dataset.review)}</a>
    <p class="field-hint">${escape(mine.dataset.again)}</p>`;
  mine.hidden = false;
  document.getElementById("buy-button")?.classList.add("btn-quiet");
  document.querySelector(".buy-why")?.setAttribute("hidden", "");   // "No Add to cart" no longer holds: this build can go in the cart
}
