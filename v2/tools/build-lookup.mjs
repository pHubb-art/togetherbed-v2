/**
 * Writes build/index.html: "Enter your pattern, see your bed". Type a nine-character pattern
 * (js/shared/bed-code.js; older six-character codes still work) and the page shows the bed it
 * describes: both sides in glass, zone by zone with each block's foam, which of the three beds it is,
 * its top and size, a QR code that opens the same bed, and a way to put it in the cart.
 * No sign-in and nothing stored: the pattern itself carries the bed. ?code=Q2A-8G1-2TD opens one
 * directly, which is the link Sleep Fit, its email and Explore our presets hand out.
 * Copy: data/pages.json "lookupPage".
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const pages = readData("pages"), beds = readData("beds"), copy = readData("copy");
const text = pages.lookupPage, toRoot = "../";

const data = {
  lines: beds.lines.map(({ id, name, fromPrice, where, foam, slug }) => ({ id, name, fromPrice, where, foam, slug })),
  sizes: beds.sizes, pricing: beds.pricing,
  codes: copy.fit.model.codes, tops: copy.fit.model.tops,
  foams: Object.fromEntries(beds.materials.map(material => [material.id, material.label])),
  modelWords: Object.fromEntries(pages.beds.map(bed => [bed.line, bed.code])),
  cart: { name: copy.fit.model.cartName, option: copy.fit.model.cartOption },
  text
};

writePage("build/index.html", pageHtml({
  madeBy: "build-lookup.mjs", toRoot, current: "lookup", styles: ["lookup"], bodyClass: "lookup-page",
  title: text.title, description: text.description,
  scripts: ["js/lookup/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">Home</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <section class="lookup wrap" aria-labelledby="lookup-heading">
      <div class="lookup-intro">
        <h1 id="lookup-heading">${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </div>
      <form class="lookup-card mold" data-lookup novalidate>
        <div class="field">
          <label for="code">${escapeHtml(text.label)}</label>
          <input class="well num" id="code" name="code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="13" placeholder="${escapeHtml(text.placeholder)}" aria-describedby="code-hint code-status">
          <span class="field-hint" id="code-hint">${escapeHtml(text.hint)}</span>
        </div>
        <button class="btn" type="submit">${iconHtml("code", { line: true })}${escapeHtml(text.button)}</button>
        <p class="lookup-status" id="code-status" role="status"></p>
        <div class="lookup-none">
          <p><strong>${escapeHtml(text.noCode)}</strong> ${escapeHtml(text.noCodeBody)}</p>
          <p class="lookup-links"><a href="${toRoot}fit/">${escapeHtml(text.noCodeCta)}</a> <a href="${toRoot}presets/">${escapeHtml(text.presetsCta)}</a></p>
        </div>
      </form>
    </section>
    <section class="lookup-result wrap" id="result" aria-live="polite" hidden></section>
    <script type="application/json" id="lookup-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </main>`
}));
