/**
 * Opens and closes the menu that drops down from the header (a store-style mega menu).
 * The menu is plain links in the page, so it still works as a list if this file fails to load.
 * It closes on Escape, on a click outside it, and when a link inside it is followed.
 */
const button = document.querySelector(".menu-button[aria-controls='site-menu']");
const menu = document.getElementById("site-menu");

if (button && menu) {
  const labels = { open: button.textContent, close: button.dataset.close || "Close" };
  let closing = 0;

  const setOpen = open => {
    clearTimeout(closing);
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? labels.close : labels.open;
    document.documentElement.classList.toggle("menu-open", open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));   // let it draw closed first, so it can drop down
    } else {
      menu.classList.remove("is-open");
      closing = setTimeout(() => { menu.hidden = true; }, 460);
    }
  };
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  button.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) { setOpen(false); button.focus(); }
  });
  document.addEventListener("click", event => {
    if (isOpen() && !menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  menu.addEventListener("click", event => { if (event.target.closest("a")) setOpen(false); });
}
