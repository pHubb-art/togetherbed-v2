/**
 * A bed page.
 * - Photos: one large photo you swipe, with a strip of thumbnails. Tapping a thumbnail (or an arrow
 *   on wide screens) moves to that photo, and the strip always marks the photo you are on.
 * - Cover: shows that cover's photos and hides the others.
 * - Size: updates the price and the dimensions.
 * - On phones, a bar with the price and the button slides up once the main button is off screen.
 * The form itself is plain HTML: "Build your bed" opens Sleep Fit with the choices in the address.
 */
const form = document.getElementById("buy-form");
const gallery = document.getElementById("gallery");
const price = document.getElementById("bed-price");
const track = gallery.querySelector(".gallery-track");
const count = document.getElementById("gallery-count");
const money = amount => `$${amount.toLocaleString("en-US")}`;

/* ---------- Photos ---------- */
const shown = list => [...list].filter(item => !item.hidden);
const photos = () => shown(track.children);
const thumbs = () => shown(gallery.querySelectorAll(".gallery-thumbs li"));
const currentIndex = () => {
  const items = photos(), left = track.getBoundingClientRect().left;
  let best = 0, distance = Infinity;
  items.forEach((item, index) => { const gap = Math.abs(item.getBoundingClientRect().left - left); if (gap < distance) { distance = gap; best = index; } });
  return best;
};

function markPhoto(index = currentIndex()) {
  const total = photos().length;
  thumbs().forEach((thumb, each) => {
    const button = thumb.firstElementChild;
    if (each === index) { button.setAttribute("aria-current", "true"); thumb.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    else button.removeAttribute("aria-current");
  });
  count.textContent = count.dataset.text.replace("{n}", index + 1).replace("{total}", total);
  gallery.querySelector("[data-gallery='back']").disabled = index === 0;
  gallery.querySelector("[data-gallery='next']").disabled = index === total - 1;
}

function goToPhoto(index, smooth = true) {
  const item = photos()[Math.max(0, Math.min(photos().length - 1, index))];
  track.scrollTo({ left: track.scrollLeft + item.getBoundingClientRect().left - track.getBoundingClientRect().left - parseFloat(getComputedStyle(track).scrollPaddingLeft || 0), behavior: smooth ? "smooth" : "instant" });
}

function showCover(cover) {
  for (const item of gallery.querySelectorAll("li[data-cover]")) item.hidden = item.dataset.cover !== cover;
  track.scrollTo({ left: 0, behavior: "instant" });
  markPhoto(0);
}

let waiting = false;
track.addEventListener("scroll", () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => { waiting = false; markPhoto(); });
}, { passive: true });
gallery.addEventListener("click", event => {
  const thumb = event.target.closest("[data-photo]"), arrow = event.target.closest("[data-gallery]");
  if (thumb) goToPhoto(thumbs().indexOf(thumb.parentElement));
  if (arrow) goToPhoto(currentIndex() + (arrow.dataset.gallery === "next" ? 1 : -1));
});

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
