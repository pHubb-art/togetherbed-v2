/**
 * A PureCare product page: switch photos, keep the price in step with the size (and fill),
 * and put the chosen product in the cart.
 */
import { addLine } from "../shared/cart-store.js";

const form = document.querySelector(".pdp-buy");
const product = JSON.parse(form.dataset.product);
const priceOut = form.querySelector("[data-price]");
const toast = document.querySelector(".toast");
const money = value => "$" + value.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 });
const picked = name => form.elements[name]?.value || "";
const priceKey = () => picked("fill") ? `${picked("size")}|${picked("fill")}` : picked("size");

function update() {
  for (const name of ["color", "fill", "size"]) {
    const label = form.querySelector(`[data-picked="${name}"]`);
    if (label) label.textContent = picked(name);
  }
  priceOut.textContent = money(product.prices[priceKey()]);
}
form.addEventListener("change", update);

form.addEventListener("submit", event => {
  event.preventDefault();
  const option = [picked("size"), picked("color"), picked("fill")].filter(Boolean).join(", ");
  addLine({ key: `${product.h}|${option}`, kind: "purecare", name: product.name, option, price: product.prices[priceKey()], url: product.url, image: product.image },
    Number(picked("quantity")) || 1);
  toast.innerHTML = `Added to your cart. <a href="../../cart/">See cart</a>`;
  toast.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toast.hidden = true; }, 3600);
});

/* Photos: the thumbnails switch the big one */
const photos = [...document.querySelectorAll(".pdp-photo")];
document.querySelectorAll(".pdp-thumb").forEach(button => button.addEventListener("click", () => {
  const index = Number(button.dataset.photo);
  photos.forEach((photo, each) => photo.classList.toggle("is-shown", each === index));
  document.querySelectorAll(".pdp-thumb").forEach(each => each.classList.toggle("is-pressed", each === button));
}));
