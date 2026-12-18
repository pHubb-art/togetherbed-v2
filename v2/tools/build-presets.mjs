/**
 * Writes presets/index.html: "Explore our presets", a character select.
 * Twenty-six sleepers (thirteen body types, a woman and a man each, from data/fit-presets.json).
 * The one you pick stands large in their looping idle clip, their side of the bed next to them and
 * their stats beside it. Height and weight sliders find the closest of the thirteen bodies, so the
 * character, the stats and the bed change as you drag. "See their build" plays the tour where their
 * side goes together piece by piece: base, support zone by zone, comfort, cover, then which bed it is.
 * The roster below is plain links (?who=3w), so it reads and works without scripts.
 * Copy: data/pages.json "presetsPage". Clips: img/characters/idle/<id>.mp4 (+ .webp poster).
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml } from "./page.mjs";

const text = readData("pages").presetsPage, presets = readData("fit-presets"), beds = readData("beds");
const pages = readData("pages"), toRoot = "../";

/* The roster: women on the first row, men on the second, body types in the same columns */
const people = ["w", "m"].flatMap(figure => [...presets.bodies].sort((a, b) => a.height - b.height || a.weight - b.weight).map(body => ({ body, figure, id: `${body.id}${figure}`, ...body.people[figure] })));
const feet = inches => `${Math.floor(inches / 12)}′${inches % 12}″`;
const heights = presets.bodies.map(body => body.height), weights = presets.bodies.map(body => body.weight);
const range = { height: [Math.min(...heights) - 3, Math.max(...heights) + 3], weight: [Math.floor((Math.min(...weights) - 20) / 10) * 10, Math.ceil((Math.max(...weights) + 20) / 10) * 10] };

/* The lineup (Patrick 2026-11-29 9:29 PM): twelve full figures standing in a row, a little in front of each
   other like the tune-up game. Hover brings one forward (accordion), a click picks them. Each body type has
   its woman and its man; the filter shows a mix (alternating), the women or the men. */
/* Shortest to tallest, and at the same height the slimmest first (Patrick 2026-11-29 9:31 PM) */
const byHeight = [...presets.bodies].sort((a, b) => a.height - b.height || a.weight - b.weight);
const lineupCard = (person, mix) => `<a class="roster-card is-${person.figure}" href="?who=${person.id}" data-who="${person.id}"${mix ? " data-mix" : ""} aria-label="${escapeHtml(`${person.name}, ${person.body.type}`)}">
              <img src="${toRoot}${person.img}" alt="" width="344" height="900" loading="lazy" decoding="async">
              <span class="roster-name">${escapeHtml(person.name)}</span>
            </a>`;
/* --s: how wide the figure stands (its width over its height, at its real height), so every figure overlaps
   its neighbours by the same share and the spacing reads even. */
const lineupSlot = (body, index) => `<li style="--h:${body.height};--s:${(Math.max(body.people.w.shape, body.people.m.shape) * body.height / 75).toFixed(3)}">
            ${["w", "m"].map(figure => lineupCard(people.find(each => each.id === `${body.id}${figure}`), (index % 2 === 0) === (figure === "w"))).join("\n            ")}
          </li>`;

const slider = (name, label, [min, max], step) => `<div class="select-slider">
            <label for="slide-${name}"><span>${escapeHtml(label)}</span> <output class="num" for="slide-${name}" data-out="${name}"></output></label>
            <input type="range" id="slide-${name}" name="${name}" min="${min}" max="${max}" step="${step}">
          </div>`;

/* Everything the script needs, so the page makes no extra requests */
const data = {
  people: people.map(({ id, figure, name, img, body, clip }) => ({ id, figure, name, img, body: body.id, clip })),
  bodies: presets.bodies.map(({ id, type, height, weight, sits, usual, levels, pillow }) => ({ id, type, height, weight, sits, usual, levels, pillow })),
  lines: beds.lines.map(({ id, name, fromPrice }) => ({ id, name, fromPrice, slug: pages.beds.find(bed => bed.line === id)?.slug, code: pages.beds.find(bed => bed.line === id)?.code })),
  range, text
};

writePage("presets/index.html", pageHtml({
  madeBy: "build-presets.mjs", toRoot, current: "presets", styles: ["presets"], bodyClass: "presets-page", threeD: true,
  title: text.title, description: text.description,
  scripts: ["js/presets/main.js"],
  schema: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Explore our presets", description: text.description },
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">Home</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <section class="select wrap" id="presets" aria-labelledby="presets-heading">
      <header class="select-intro">
        <h1 id="presets-heading">${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </header>
      <div class="select-stage" data-stage>
        <div class="select-hero mold">
          <div class="select-track" data-track aria-hidden="true"></div>
          <button class="select-step is-prev" type="button" data-move="-1" aria-label="${escapeHtml(text.prev)}">‹</button>
          <button class="select-step is-next" type="button" data-move="1" aria-label="${escapeHtml(text.next)}">›</button>
          <div class="select-plate" aria-live="polite" data-plate></div>
        </div>
        <div class="select-build" data-build></div>
        <form class="select-panel mold" data-panel>
          <dl class="select-stats" data-stats></dl>
          <fieldset class="seg-group select-figure">
            <legend>${escapeHtml(text.figureLabel)}</legend>
            <div class="seg-row well" style="--seg-count:2">${text.figures.map(([value, word]) =>
              `<label class="seg"><input type="radio" name="figure" value="${value}"><span>${escapeHtml(word)}</span></label>`).join("")}</div>
          </fieldset>
          ${slider("height", text.stats.height, range.height, 1)}
          ${slider("weight", text.stats.weight, range.weight, 5)}
          <p class="select-match" data-match></p>
          <fieldset class="seg-group select-pose">
            <legend>${escapeHtml(text.tour.positionLabel)}</legend>
            <div class="seg-row well" style="--seg-count:3">${["side", "back", "stomach"].map(each =>
              `<label class="seg"><input type="radio" name="pose" value="${each}"><span>${escapeHtml(text.positions[each])}</span></label>`).join("")}</div>
          </fieldset>
          <div class="select-actions">
            <button class="btn" type="button" data-tour>${escapeHtml(text.see)}</button>
            <a class="btn btn-quiet" href="${toRoot}fit/">${escapeHtml(text.tour.ctaFit)}</a>
          </div>
        </form>
      </div>
      <div class="lineup-head">
        <div>
          <h2 class="roster-title">${escapeHtml(text.rosterLabel)}</h2>
          <p class="lineup-hint">${escapeHtml(text.lineupHint)}</p>
        </div>
        <fieldset class="seg-group lineup-filter">
          <legend class="visually-hidden">${escapeHtml(text.lineupShowLabel)}</legend>
          <div class="seg-row well" style="--seg-count:3">${text.lineupShow.map(([value, word], index) =>
            `<label class="seg"><input type="radio" name="show" value="${value}"${index ? "" : " checked"}><span>${escapeHtml(word)}</span></label>`).join("")}</div>
        </fieldset>
      </div>
      <ul class="roster lineup" data-show="mix" aria-label="${escapeHtml(text.gridLabel)}">
        ${byHeight.map(lineupSlot).join("\n        ")}
      </ul>
    </section>
    <section class="tour" id="tour" aria-live="polite" hidden></section>
    <script type="application/json" id="presets-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </main>`
}));
