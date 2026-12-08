/**
 * The header: department mega menus (wide screens), the Menu drop-down (phones), search and the cart count.
 * Everything is plain links in the page, so it still works as lists if this file fails to load.
 *   Mega menus open on hover after a short pause, or on a click of the caret beside the department name
 *   (the name itself always goes to its page). They close on Escape, when the pointer leaves, or on a click outside.
 *   Search fetches js/shared/search-index.json the first time it opens and filters it as you type.
 */
/* ---------- Every page opens at its top ----------
   A link to another page always lands at the top, and so does coming back to one with the browser's
   back button, rather than wherever it was left. A link to a place on a page (#...) still goes there. */
import "./squircle.js";   // true squircles in Safari too
import { siteUrl } from "./paths.js";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const toTop = () => { if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" }); };
toTop();
addEventListener("pageshow", event => { if (event.persisted) toTop(); });

const header = document.querySelector(".site-header");
const wide = matchMedia("(min-width: 60rem)");

/* ---------- Mega menus ---------- */
const depts = [...document.querySelectorAll(".dept.has-mega")];
let openDept = null, openTimer = 0, closeTimer = 0, openedByClick = false;

function setDept(dept) {
  if (openDept === dept) return;
  openDept?.classList.remove("is-open");
  openDept?.querySelector(".dept-caret")?.setAttribute("aria-expanded", "false");
  openDept = dept;
  if (dept) {
    closeSearch();
    dept.classList.add("is-open");
    dept.querySelector(".dept-caret")?.setAttribute("aria-expanded", "true");
  }
  header.classList.toggle("mega-open", Boolean(dept));
}

for (const dept of depts) {
  const link = dept.querySelector(".dept-link");
  dept.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse" || !wide.matches) return;
    clearTimeout(closeTimer); clearTimeout(openTimer);
    openTimer = setTimeout(() => { openedByClick = false; setDept(dept); }, openDept ? 0 : 140);   // a pause, so passing over the bar doesn't flash menus open
  });
  dept.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(openTimer);
    closeTimer = setTimeout(() => { if (openDept === dept) setDept(null); }, 220);
  });
  const caret = dept.querySelector(".dept-caret");
  // A click on the caret opens the menu; a second click closes it (a menu opened by hovering stays open on the first click).
  caret?.addEventListener("click", () => {
    clearTimeout(openTimer); clearTimeout(closeTimer);
    const close = openDept === dept && openedByClick;
    openedByClick = !close;
    setDept(close ? null : dept);
  });
  dept.addEventListener("focusout", event => { if (!dept.contains(event.relatedTarget) && openDept === dept) setDept(null); });
  [link, caret].forEach(control => control?.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") { event.preventDefault(); setDept(dept); dept.querySelector(".mega a")?.focus(); }
  }));
}

/* ---------- Phones: the Menu drop-down ---------- */
const button = document.querySelector(".menu-button[aria-controls='site-menu']");
const menu = document.getElementById("site-menu");
let menuClosing = 0;
const labels = button ? { open: button.textContent, close: button.dataset.close || "Close" } : {};

function setMenu(open) {
  if (!button || !menu) return;
  clearTimeout(menuClosing);
  button.setAttribute("aria-expanded", String(open));
  button.textContent = open ? labels.close : labels.open;
  document.documentElement.classList.toggle("menu-open", open);
  if (open) {
    closeSearch();
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));   // draw closed first, so it can drop down
  } else {
    menu.classList.remove("is-open");
    menuClosing = setTimeout(() => { menu.hidden = true; }, 460);
  }
}
const menuOpen = () => button?.getAttribute("aria-expanded") === "true";
button?.addEventListener("click", () => setMenu(!menuOpen()));
menu?.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });

/* ---------- Search ---------- */
const searchButton = document.querySelector(".search-button");
const search = document.getElementById("site-search");
const input = search?.querySelector("input");
const results = search?.querySelector("[data-search-results]");
const empty = search?.querySelector("[data-search-empty]");
const popular = search?.querySelector("[data-search-popular]");
let index = null, searchClosing = 0;

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const words = text => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9.]+/).filter(Boolean);

function score(item, query) {
  const title = words(item.t).join(" "), rest = words(`${item.d} ${item.k}`).join(" ");
  let total = 0;
  for (const word of query) {
    if (title.includes(word)) total += title.startsWith(word) ? 6 : 4;
    else if (rest.includes(word)) total += 1;
    else return 0;   // every word has to be found somewhere
  }
  return total;
}

function draw() {
  if (!index) return;
  const query = words(input.value);
  const found = query.length ? index.map(item => [score(item, query), item]).filter(([points]) => points > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, item]) => item)
    : index.filter(item => /^(fit|compare|inside|beds)/.test(item.u)).slice(0, 6);
  popular.hidden = query.length > 0;
  empty.hidden = found.length > 0;
  results.innerHTML = found.map(item => `<li><a class="search-hit" href="${siteUrl(item.u)}">
      ${item.i ? `<img class="sq" src="${siteUrl(item.i)}" alt="" width="56" height="56" loading="lazy">` : '<span class="search-hit-mark sq" aria-hidden="true"></span>'}
      <span><strong>${escapeHtml(item.t)}</strong><span>${escapeHtml(item.d)}</span></span></a></li>`).join("");
}

function openSearch() {
  if (!search) return;
  setDept(null); setMenu(false);
  clearTimeout(searchClosing);
  search.hidden = false;
  searchButton.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => requestAnimationFrame(() => search.classList.add("is-open")));
  input.focus({ preventScroll: true });
  if (!index) fetch(siteUrl("js/shared/search-index.json")).then(response => response.json()).then(data => { index = data; draw(); }).catch(() => {});
  else draw();
}
function closeSearch() {
  if (!search || search.hidden) return;
  searchButton.setAttribute("aria-expanded", "false");
  search.classList.remove("is-open");
  searchClosing = setTimeout(() => { search.hidden = true; }, 360);
}
// A click while the panel is still sliding shut opens it again (it is not hidden until the slide ends)
searchButton?.addEventListener("click", () => (search.hidden || !search.classList.contains("is-open") ? openSearch() : closeSearch()));
input?.addEventListener("input", draw);
search?.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  const first = results.querySelector("a");
  if (first) location.href = first.href;
});

/* ---------- Closing everything ---------- */
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (openDept) { const link = openDept.querySelector(".dept-link"); setDept(null); link.focus(); }
  if (menuOpen()) { setMenu(false); button.focus(); }
  if (search && !search.hidden) { closeSearch(); searchButton.focus(); }
});
document.addEventListener("click", event => {
  if (openDept && !openDept.contains(event.target)) setDept(null);
  if (menuOpen() && !menu.contains(event.target) && !button.contains(event.target)) setMenu(false);
  if (search && !search.hidden && !search.contains(event.target) && !searchButton.contains(event.target)) closeSearch();
});
wide.addEventListener("change", () => { setDept(null); setMenu(false); });

/* The cart count in the header: how many things are in the cart this visit. */
import("./cart-store.js").then(({ readCart, cartCount }) => {
  const badge = document.querySelector("[data-cart-count]");
  if (!badge) return;
  const show = () => { const count = cartCount(readCart()); badge.textContent = count; badge.hidden = count === 0; };
  document.addEventListener("cart:change", show);
  addEventListener("pageshow", show);
  show();
}).catch(() => {});
