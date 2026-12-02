/**
 * Writes compare/index.html: the three beds side by side, from data/pages.json ("beds", "comparePage")
 * and the prices, sizes and lines in data/beds.json.
 * Phones: one card per bed, stacked, then a table that scrolls sideways with the row names pinned.
 * Wide screens: the three cards in a row, then the full table.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, headlineHtml, escapeHtml, money } from "./page.mjs";
import { modelTagHtml } from "../js/shared/model-tag.js";
import { bedPrice } from "../js/shared/lineup.js";

const pages = readData("pages"), beds = readData("beds");
const text = pages.comparePage, where = pages.bedPage.where, toRoot = "../";
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const lineOf = bed => beds.lines.find(line => String(line.id) === String(bed.line));

/* Each bed's price in every size, from the same math as the builder and the cart (js/shared/lineup.js). */
const base = beds.lines.find(line => line.id === 1).fromPrice;
const priceIn = (bed, size) => bedPrice(lineOf(bed).id, null, beds.pricing, base, size);
const sizePrices = bed => beds.sizes.filter(size => size.id !== "Q").map(size => `${size.short || size.label} ${money(priceIn(bed, size))}`).join(" · ");

const made = bed => { const line = lineOf(bed); return { foam: pages.bedPage.foams[line.foam], top: pages.bedPage.tops[line.top] }; };

/** The bed seen from the side, bottom up: three gray coil blocks, three comfort blocks in the bed's foam
 *  color, and the one-piece top. The blocks repeat on the other side. */
const layersArt = bed => {
  const line = lineOf(bed), block = `<i class="sq"></i><i class="sq"></i><i class="sq"></i>`;
  const layers = [
    `<div class="cmp-layer is-support" style="--c:var(--color-coil-2)">${block}<small>${escapeHtml(text.layerNames[0])} · ${escapeHtml(text.layerZoned)}</small></div>`,
    `<div class="cmp-layer" style="--c:var(--color-${line.foam})">${block}<small>${escapeHtml(made(bed).foam)} · ${escapeHtml(text.layerZoned)}</small></div>`,
    `<div class="cmp-layer is-one is-top" style="--c:var(--color-top-${line.top})"><i class="sq"></i><small>${escapeHtml(text.layerNames[2])} · ${escapeHtml(text.layerShared)}</small></div>`
  ];
  return `<figure class="cmp-layers" aria-label="${escapeHtml(text.layersLabel)}: ${escapeHtml(bed.code)}">
          ${layers.reverse().join("\n          ")}
          <figcaption>${escapeHtml(text.layersCaption)}</figcaption>
        </figure>`;
};

const card = bed => {
  const line = lineOf(bed);
  return `<li class="cmp-card mold">
        <a class="frame mold" href="${toRoot}beds/${bed.slug}/">${photoHtml(bed.tile, toRoot, { sizes: "(min-width: 60rem) 30vw, 100vw", className: "sq" })}</a>
        <div class="cmp-head">
          <h2><strong>${escapeHtml(line.name)}</strong> ${modelTagHtml(bed.code, bed.line)}</h2>
          <p class="pill${line.where === "online" ? " pill-honey" : ""}">${escapeHtml(where[line.where])}</p>
        </div>
        <p class="cmp-price num">${money(line.fromPrice)} <small>${escapeHtml(text.queenWord || "queen")}</small></p>
        <p class="cmp-sizes num">${escapeHtml(sizePrices(bed))}</p>
        <p class="cmp-tag">${escapeHtml(bed.tagline)}</p>
        ${layersArt(bed)}
        <div class="cmp-actions">
          <a class="btn" href="${toRoot}fit/?bed=${bed.slug}">${escapeHtml(text.build)}</a>
          <a class="btn btn-quiet" href="${toRoot}beds/${bed.slug}/">${escapeHtml(fill(text.see, { name: line.name }))}</a>
        </div>
      </li>`;
};

const cell = (bed, key) => {
  const line = lineOf(bed), material = beds.materials.find(each => each.id === line.foam);
  return { foam: made(bed).foam, feel: material.feel, top: made(bed).top, support: text.support, choose: text.choose, swap: text.swap,
    where: where[line.where], price: money(line.fromPrice), sizes: beds.sizes.map(size => size.label).join(", ") }[key];
};

const table = `<section class="cmp-table wrap" id="table">
      <h2>${headlineHtml(text.tableHeadline)}</h2>
      <div class="compare-scroll">
        <table class="compare-table">
          <thead><tr><td></td>${pages.beds.map(bed => `<th scope="col"><strong>${escapeHtml(lineOf(bed).name)}</strong> ${modelTagHtml(bed.code, bed.line)}</th>`).join("")}</tr></thead>
          <tbody>
            ${text.rows.flatMap(([label, key]) => key !== "price" ? [`<tr><th scope="row">${escapeHtml(label)}</th>${pages.beds.map(bed => `<td>${escapeHtml(cell(bed, key))}</td>`).join("")}</tr>`]
              : beds.sizes.map(size => `<tr><th scope="row">${escapeHtml(fill(text.sizePrice || "{size} price", { size: size.label }))}</th>${pages.beds.map(bed => `<td class="num">${money(priceIn(bed, size))}</td>`).join("")}</tr>`)).join("\n            ")}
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
