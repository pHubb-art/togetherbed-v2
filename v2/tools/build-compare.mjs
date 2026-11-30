/**
 * Writes compare/index.html: the three beds side by side, from data/pages.json ("beds", "comparePage")
 * and the prices, sizes and lines in data/beds.json.
 * Phones: one card per bed, stacked, then a table that scrolls sideways with the row names pinned.
 * Wide screens: the three cards in a row, then the full table.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, headlineHtml, escapeHtml, money } from "./page.mjs";
import { modelTagHtml } from "../js/shared/model-tag.js";

const pages = readData("pages"), beds = readData("beds");
const text = pages.comparePage, where = pages.bedPage.where, toRoot = "../";
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const lineOf = bed => beds.lines.find(line => String(line.id) === String(bed.line));

/** The bed's three layers as glass, seen from the side, bottom up: a shared layer is one wide piece,
 *  a zoned layer shows its three zones (shoulders, hips, legs), and the same three repeat on the other side. */
const layersArt = bed => `<figure class="cmp-layers" aria-label="${escapeHtml(text.layersLabel)}: ${bed.code}">
          ${[...bed.layers].map((count, index) => `<div class="cmp-layer${count === 1 ? " is-one" : ""}${index === 0 ? " is-support" : ""}" style="--c:var(--color-${["honey", "apricot", "lilac"][index]})">${
            count === 1 ? `<i class="sq"></i>` : `<i class="sq"></i><i class="sq"></i><i class="sq"></i>`}<small>${escapeHtml(count === 1 ? text.layerShared : text.layerZoned)}</small></div>`).reverse().join("\n          ")}
          <figcaption>${escapeHtml(text.layersCaption)}</figcaption>
        </figure>`;

const card = bed => {
  const line = lineOf(bed);
  return `<li class="cmp-card mold">
        <a class="frame mold" href="${toRoot}beds/${bed.slug}/">${photoHtml(bed.tile, toRoot, { sizes: "(min-width: 60rem) 30vw, 100vw", className: "sq" })}</a>
        <div class="cmp-head">
          <h2><strong>${escapeHtml(line.name)}</strong> ${modelTagHtml(bed.code, bed.layers)}</h2>
          <p class="pill${line.where === "online" ? " pill-honey" : ""}">${escapeHtml(where[line.where])}</p>
        </div>
        <p class="cmp-price num">${money(line.fromPrice)}</p>
        <p class="cmp-tag">${escapeHtml(bed.tagline)}</p>
        ${layersArt(bed)}
        <div class="cmp-actions">
          <a class="btn" href="${toRoot}fit/?bed=${bed.slug}">${escapeHtml(text.build)}</a>
          <a class="btn btn-quiet" href="${toRoot}beds/${bed.slug}/">${escapeHtml(fill(text.see, { name: line.name }))}</a>
        </div>
      </li>`;
};

const cell = (bed, key) => {
  const line = lineOf(bed);
  if (key.startsWith("layer")) return bed.layers[Number(key.slice(5))] === 1 ? text.one : text.six;
  return { rule: line.rule, where: where[line.where], price: money(line.fromPrice), sizes: beds.sizes.map(size => size.label).join(", "), covers: text.coversValue }[key];
};

const table = `<section class="cmp-table wrap" id="table">
      <h2>${headlineHtml(text.tableHeadline)}</h2>
      <div class="compare-scroll">
        <table class="compare-table">
          <thead><tr><td></td>${pages.beds.map(bed => `<th scope="col"><strong>${escapeHtml(lineOf(bed).name)}</strong> ${modelTagHtml(bed.code, bed.layers)}</th>`).join("")}</tr></thead>
          <tbody>
            ${text.rows.map(([label, key]) => `<tr><th scope="row">${escapeHtml(label)}</th>${pages.beds.map(bed => `<td>${escapeHtml(cell(bed, key))}</td>`).join("")}</tr>`).join("\n            ")}
          </tbody>
        </table>
      </div>
      <p class="spec-note"><small>${escapeHtml(text.note)}</small></p>
    </section>`;

writePage("compare/index.html", pageHtml({
  madeBy: "build-compare.mjs", toRoot, current: "compare", styles: ["product", "compare"], bodyClass: "compare-page",
  title: text.title, description: text.description, firstImage: photoFile(pages.beds[0].tile, toRoot, "800"),
  schema: { "@context": "https://schema.org", "@type": "ItemList", name: "together bed beds",
    itemListElement: pages.beds.map((bed, index) => ({ "@type": "ListItem", position: index + 1, name: `together bed ${lineOf(bed).name}`, url: `beds/${bed.slug}/` })) },
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(pages.bedPage.crumbs.home)}</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <header class="cmp-intro wrap">
      <h1>${headlineHtml(text.headline)}</h1>
      <p class="lede">${escapeHtml(text.lede)}</p>
    </header>
    <ol class="cmp-cards wrap">
      ${pages.beds.map(card).join("\n      ")}
    </ol>
    ${table}
    <section class="cmp-guide wrap">
      <div class="well">
        <h2>${headlineHtml(text.guideHeadline)}</h2>
        <p>${escapeHtml(text.guideBody)}</p>
        <div class="cmp-actions">
          <a class="btn" href="${toRoot}fit/">${escapeHtml(text.guideCta)}</a>
          <a class="btn btn-quiet" href="${toRoot}stores/">${escapeHtml(text.storeCta)}</a>
        </div>
      </div>
    </section>
  </main>`
}));
