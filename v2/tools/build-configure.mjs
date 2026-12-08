/**
 * Writes configure/index.html: "Customize your own", the bed built by hand (Patrick, 2026-12-02).
 *
 *   The bed     the whole bed in blocks (js/shared/block-bed.js). Pieces fly in as the build starts.
 *   The cards   one card at a time per sleeper, and the card flips to the next: where to start, then the top,
 *               the foam, the support, the firmness head to toe, and done. Back and forth, never a new page.
 *   A partner   "Add a partner's side" opens a second set of cards beside the first, on the same screen.
 *   The price   follows every pick (data/beds.json "pricing").
 *
 * The page is a shell: js/configure/main.js draws everything from the data stamped at the bottom.
 * Words: data/pages.json "customizePage". Styles: css/pages/configure.css (the bed's own are in fit.css).
 *   npm run build
 */
import { pageHtml, writePage, readData, escapeHtml } from "./page.mjs";

const pages = readData("pages"), beds = readData("beds"), copy = readData("copy"), presets = readData("fit-presets");
const text = pages.customizePage, toRoot = "../";

const data = {
  text,
  lines: beds.lines.map(({ id, name, slug, foam, top, where }) => ({ id, name, slug, foam, top, where })),
  foams: beds.materials.map(({ id, label, feel }) => ({ id, label, feel })).sort((a, b) => beds.pricing.foamPerZone[a.id] - beds.pricing.foamPerZone[b.id]),   // the included foam first, then each step up
  sizes: beds.sizes,
  pricing: { ...beds.pricing, base: beds.lines.find(line => line.id === 1).fromPrice },   // every build is priced up from the Hybrid bed
  codes: copy.fit.model.codes, tops: copy.fit.model.tops,
  cart: { name: copy.fit.model.cartName, option: copy.fit.model.cartOption },
  // The thirteen body types as starting points: who they are and the bed we would build them in their usual position
  bodies: presets.bodies.map(body => ({
    id: body.id, type: body.type,
    people: Object.fromEntries(Object.entries(body.people).map(([figure, person]) => [figure, { name: person.name, img: person.img }])),
    comfort: body.levels[body.usual].map(zone => zone[0]), support: body.levels[body.usual].map(zone => zone[1])
  }))
};

writePage("configure/index.html", pageHtml({
  madeBy: "build-configure.mjs", toRoot, current: "configure", styles: ["fit", "configure"], bodyClass: "cz-page", threeD: true,
  title: text.title, description: text.description,
  scripts: ["js/configure/main.js"],
  main: `<main id="main" class="cz" data-cz>
    <h1 class="visually-hidden">${escapeHtml(text.crumb)}</h1>
    <div class="cz-side">
      <div class="cz-art"><div class="cz-bed" data-bed aria-hidden="true"></div><div class="cz-real" data-real hidden><canvas tabindex="0" aria-label="${escapeHtml(text.real.canvas)}"></canvas></div></div>
      <div class="cz-view" data-view hidden></div>
      <div class="cz-price" data-price aria-live="polite"></div>
      <div class="cz-foot" data-foot></div>
    </div>
    <div class="cz-tabs" data-tabs hidden></div>
    <div class="cz-panels" data-panels>
      ${[0, 1].map(side => `<section class="cz-panel" data-panel="${side}" aria-label="${escapeHtml(text.sleepers[side])}"${side ? " hidden" : ""}><div class="cz-flip" data-flip><div class="cz-face mold sq" data-face></div><div class="cz-face cz-face-b mold sq is-away" data-face inert></div></div></section>`).join("\n      ")}
    </div>
    <noscript><p class="cz-noscript">${escapeHtml(text.noscript)}</p></noscript>
    <script type="application/json" id="customize-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </main>`
}));
