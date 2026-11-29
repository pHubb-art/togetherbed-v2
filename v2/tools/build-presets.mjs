/**
 * Writes presets/index.html: "Explore our presets". Twenty-four sleepers (twelve body types, a woman
 * and a man each, from data/fit-presets.json) in a grid you can filter. Tap one and their stats pop up;
 * "See their build" plays a tour where their side of the bed goes together piece by piece:
 * base, support zone by zone, comfort, cover, then which of the three beds it is.
 * The grid is plain HTML (it reads and links without scripts); js/presets/main.js adds the pop-up and tour.
 * Copy: data/pages.json "presetsPage".
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const text = readData("pages").presetsPage, presets = readData("fit-presets"), beds = readData("beds");
const pages = readData("pages"), toRoot = "../";

const people = presets.bodies.flatMap(body => ["w", "m"].map(figure => ({ body, figure, id: `${body.id}${figure}`, ...body.people[figure] })));
const feet = inches => `${Math.floor(inches / 12)}′${inches % 12}″`;

const seg = (name, options, label) => `<fieldset class="seg-group">
          <legend>${escapeHtml(label)}</legend>
          <div class="seg-row well" style="--seg-count:${options.length}">${options.map(([value, word], index) =>
            `<label class="seg"><input type="radio" name="${name}" value="${value}"${index === 0 ? " checked" : ""}><span>${escapeHtml(word)}</span></label>`).join("")}</div>
        </fieldset>`;

const card = person => `<li data-figure="${person.figure}" data-sleeps="${person.body.usual}">
          <a class="preset-card mold" href="?who=${person.id}" data-who="${person.id}">
            <span class="preset-figure well"><img src="${toRoot}${person.img}" alt="" width="344" height="900" loading="lazy" decoding="async"></span>
            <strong class="preset-name">${escapeHtml(person.name)}</strong>
            <span class="preset-type">${escapeHtml(person.body.type)}</span>
            <span class="preset-stats num">${feet(person.body.height)} · ${person.body.weight} lb</span>
            <span class="pill">${iconHtml(person.body.usual, { line: true })}${escapeHtml(text.positions[person.body.usual])}</span>
          </a>
        </li>`;

/* Everything the script needs, so the page makes no extra requests */
const data = {
  people: people.map(({ id, figure, name, img, body }) => ({ id, figure, name, img, body: body.id })),
  bodies: presets.bodies.map(({ id, type, height, weight, sits, usual, levels, pillow }) => ({ id, type, height, weight, sits, usual, levels, pillow })),
  lines: beds.lines.map(({ id, name, fromPrice }) => ({ id, name, fromPrice, slug: pages.beds.find(bed => bed.line === id)?.slug })),
  text
};

writePage("presets/index.html", pageHtml({
  madeBy: "build-presets.mjs", toRoot, current: "presets", styles: ["presets"], bodyClass: "presets-page",
  title: text.title, description: text.description,
  scripts: ["js/presets/main.js"],
  schema: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Explore our presets", description: text.description },
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">Home</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <section class="presets wrap" id="presets" aria-labelledby="presets-heading">
      <header class="presets-intro">
        <h1 id="presets-heading">${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </header>
      <form class="presets-filters" data-filters>
        ${seg("who", text.who, text.whoLabel)}
        ${seg("sleeps", text.sleeps, text.sleepsLabel)}
      </form>
      <ul class="preset-grid" aria-label="${escapeHtml(text.gridLabel)}">
        ${people.map(card).join("\n        ")}
      </ul>
      <p class="presets-empty" role="status" hidden>${escapeHtml(text.empty)}</p>
    </section>
    <section class="tour" id="tour" aria-live="polite" hidden></section>
    <dialog class="preset-sheet" aria-labelledby="sheet-name"></dialog>
    <script type="application/json" id="presets-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </main>`
}));
