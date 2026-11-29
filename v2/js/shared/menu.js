/**
 * Opens and closes the full-screen menu from the Menu button in the header.
 * The menu is plain links in the page, so it still works as a list if this file fails to load.
 */
const button = document.querySelector(".menu-button[aria-controls='site-menu']");
const menu = document.getElementById("site-menu");

if (button && menu) {
  const labels = { open: button.textContent, close: button.dataset.close || "Close" };

  const setOpen = open => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? labels.close : labels.open;
    document.documentElement.classList.toggle("menu-open", open);
  };

  button.addEventListener("click", () => setOpen(menu.hidden));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) { setOpen(false); button.focus(); }
  });
  // A link to a spot on the same page should close the menu too
  menu.addEventListener("click", event => { if (event.target.closest("a")) setOpen(false); });
}
