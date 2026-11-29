/**
 * A bed page: the two pickers in the buying box.
 * - Cover: shows the photos of that cover and hides the others.
 * - Size: updates the price (each size carries how much it adds in data-add).
 * The form itself is plain HTML: "Build your bed" opens Sleep Fit with the choices in the address.
 */
const form = document.getElementById("buy-form");
const gallery = document.getElementById("gallery");
const price = document.getElementById("bed-price");

function showCover(cover) {
  for (const item of gallery.querySelectorAll("li[data-cover]")) item.hidden = item.dataset.cover !== cover;
  gallery.scrollTo({ left: 0 });
}

function showPrice() {
  const size = form.querySelector("input[name='size']:checked");
  const total = Number(price.dataset.base) + Number(size?.dataset.add || 0);
  price.textContent = `$${total.toLocaleString("en-US")}`;
}

if (form && gallery && price) {
  form.addEventListener("change", event => {
    if (event.target.name === "cover") showCover(event.target.value);
    if (event.target.name === "size") showPrice();
  });
  showCover(form.querySelector("input[name='cover']:checked").value);
  showPrice();
}
