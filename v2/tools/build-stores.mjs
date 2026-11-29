/**
 * Writes stores/index.html: why to try the bed in a store, three steps, then the store finder.
 * The intro comes from data/pages.json ("storesPage"); the finder is drawn by js/stores/main.js
 * from data/stores.json and copy.storeHandoff. Nothing is booked online and nothing is stored:
 * the build goes to the store as one email from the shopper's own mail app.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const pages = readData("pages"), copy = readData("copy");
const text = pages.storesPage, toRoot = "../";

const steps = text.steps.map((step, index) => `<li class="store-step mold reveal" style="--i:${index}">
          ${iconHtml(step.icon)}
          <strong>${escapeHtml(step.title)}</strong>
          <span>${escapeHtml(step.body)}</span>
        </li>`).join("\n        ");

writePage("stores/index.html", pageHtml({
  madeBy: "build-stores.mjs", toRoot, current: "stores", styles: ["stores"], bodyClass: "stores-page",
  title: text.title, description: text.description, firstImage: photoFile(text.photo, toRoot, "800"),
  scripts: ["js/shared/clips.js", "js/stores/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(pages.bedPage.crumbs.home)}</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <header class="stores-intro wrap">
      <div class="stores-intro-text">
        <h1>${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </div>
      <div class="stores-photo frame mold">${photoHtml(text.photo, toRoot, { sizes: "(min-width: 60rem) 50vw, 100vw", first: true, className: "sq" })}</div>
    </header>
    <ol class="store-steps wrap">
        ${steps}
    </ol>
    <section class="stores-finder wrap" aria-labelledby="finder-heading">
      <h2 id="finder-heading">${escapeHtml(text.finderHeadline)}</h2>
      <div id="stores-app" tabindex="-1"></div>
      <noscript><p>${escapeHtml(copy.storeHandoff.noscript)}</p></noscript>
    </section>
  </main>`
}));
