/**
 * Writes cart/index.html: the page around the cart. js/cart/main.js draws the lines from this
 * visit's cart (sheets and pillows from the shop pages, a bed added with its build code after Sleep Fit).
 *   npm run build
 */
import { pageHtml, writePage, readData, escapeHtml } from "./page.mjs";

const text = readData("pages").cartPage, toRoot = "../";

writePage("cart/index.html", pageHtml({
  madeBy: "build-cart.mjs", toRoot, current: "cart", styles: ["cart"], bodyClass: "cart-page",
  title: text.title, description: text.description,
  scripts: ["js/cart/main.js"],
  main: `<main id="main" class="wrap cart-shell">
    <h1>${escapeHtml(text.headline)}</h1>
    <div id="cart-app" data-copy='${escapeHtml(JSON.stringify(text.ui))}'></div>
    <noscript><p>${escapeHtml(text.ui.noscript)}</p></noscript>
  </main>`
}));
