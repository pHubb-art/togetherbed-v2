/**
 * Writes one product page per bed (beds/<name>/index.html) from data/pages.json ("beds", "bedPage")
 * and the prices and sizes in data/beds.json.
 * A bed page works like any shop product page: photos with a thumbnail strip, a buying box
 * (availability, price, size, dimensions, what happens next, reassurance), what is inside,
 * specs and dimensions, questions, and a comparison of the three beds.
 * One difference: the main button is "Get fitted", which opens the fitting, instead of "Add to cart".
 * On phones a small bar with the price and that button stays at the bottom once the main one scrolls away.
 *   npm run build
 */
import { existsSync } from "node:fs";
import { pageHtml, writePage, readData, photoHtml, photoFile, carouselHtml, headlineHtml, escapeHtml, money, iconHtml, galleryHtml } from "./page.mjs";
import { modelTagHtml } from "../js/shared/model-tag.js";
import { bedPrice } from "../js/shared/lineup.js";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const hybridPrice = beds.lines.find(line => line.id === 1).fromPrice;   // every size and upgrade is priced up from the queen Hybrid
const text = pages.bedPage, toRoot = "../../";

/** One row of two or three choices, for example the sizes. The first is chosen to start. */
function pickerHtml(name, legend, options) {
  const choices = options.map(([value, label, extra], index) =>
    `<label class="seg"><input type="radio" name="${name}" value="${escapeHtml(value)}"${extra || ""}${index === 0 ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("");
  return `<fieldset class="seg-group"><legend>${escapeHtml(legend)}</legend><div class="seg-row" style="--seg-count:${options.length}">${choices}</div></fieldset>`;
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const dimsText = id => fill(text.dimsLine, { w: text.dims[id][0], l: text.dims[id][1], h: text.height });

/** What a bed is made of, in words: its foam and its top (data/pages.json bedPage.foams and bedPage.tops). */
const lineOf = bed => beds.lines.find(each => each.id === bed.line);
const madeOf = bed => { const line = lineOf(bed); return { foam: text.foams[line.foam], top: text.tops[line.top] }; };

/** The picture of what is inside, bottom up: the gray base, six coil blocks, six comfort blocks in the bed's
 *  foam color, and the one-piece top. Every bed is built this way; the foam and the top are what change. */
// One layer as a tilted plane of slabs: one piece, or two sides by three zones.
// A slab is two faces, the lower one set back, so it reads as a thick piece seen from the side.
const slab = (color, fullness) => `<span class="slab" style="--c:var(--color-${color});--a:${fullness}"><i class="sq"></i><i class="sq"></i></span>`;
function insideHtml(bed) {
  const inside = text.inside, line = lineOf(bed), made = madeOf(bed);
  const art = [
    slab("base", 0.9),
    [0, 1, 2].map(zone => slab(zone === 1 ? "coil-2" : "coil-1", 0.9) + slab(zone === 1 ? "coil-3" : "coil-2", 0.9)).join(""),   // hips are firmer, so a heavier gray
    [0, 1, 2].map(zone => slab(line.foam, zone === 1 ? 0.6 : 0.4) + slab(line.foam, zone === 1 ? 0.9 : 0.7)).join(""),
    slab(`top-${line.top}`, 0.9)
  ];
  const sheets = inside.layers.map((layer, index) => `<li class="tier reveal" style="--order:${inside.layers.length - 1 - index}">
          <div class="tier-art" aria-hidden="true"><div class="plane${layer.count === 1 ? " is-one" : ""}">${art[index]}</div></div>
          <div class="tier-text"><p class="tier-count num">${layer.count}</p><h3>${escapeHtml(layer.name)}</h3><p>${escapeHtml(layer.text)}</p><p class="tier-made"><small>${escapeHtml(inside.madeLabel)}</small> ${escapeHtml(fill(layer.made, made))}</p></div>
        </li>`);
  return `<section class="inside wrap" id="inside">
      <div class="inside-head">
        <h2>${headlineHtml(inside.headline)}</h2>
        <p class="inside-code">${modelTagHtml(bed.code, bed.line)}</p>
        <p class="lede">${escapeHtml(inside.body)}</p>
      </div>
      <ol class="tiers" reversed>
        ${sheets.reverse().join("\n        ")}
      </ol>
    </section>`;
}

const specsHtml = bed => `<section class="specs wrap" id="specs">
      <h2>${headlineHtml(text.specs.headline)}</h2>
      <div class="specs-grid">
        <table class="spec-table">
          <thead><tr>${text.specs.sizeHead.map(head => `<th scope="col">${escapeHtml(head)}</th>`).join("")}</tr></thead>
          <tbody>
            ${beds.sizes.map(size => `<tr><th scope="row">${escapeHtml(size.label)}</th><td class="num">${text.dims[size.id][0]} in</td><td class="num">${text.dims[size.id][1]} in</td><td class="num">${text.height} in</td></tr>`).join("\n            ")}
          </tbody>
        </table>
        <dl class="spec-list">
          ${text.specs.rows.map(([name, value]) => `<div><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(fill(value, madeOf(bed)))}</dd></div>`).join("\n          ")}
        </dl>
      </div>
      <p class="spec-note"><small>${escapeHtml(text.specs.note)}</small></p>
    </section>`;

/* Bed page carousels hold six cards at most (Patrick: five or six, white see-through cards) */
const six = carousel => ({ ...carousel, cards: carousel.cards.slice(0, 6) });
/* The designed cards from tools/make-carousel.mjs (data/pages.json beds[].designed), once rendered */
const designedCards = bed => !bed.designed || !existsSync(new URL(`../img/carousel/${bed.slug}-1-540.webp`, import.meta.url)) ? []
  : bed.designed.map((card, index) => ({ title: card.title, text: card.text, image: `img/carousel/${bed.slug}-${index + 1}` }));
const faqHtml = `<section class="faq wrap" id="questions">
      <h2>${headlineHtml(text.faq.headline)}</h2>
      <div class="faq-list">
        ${text.faq.items.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join("\n        ")}
      </div>
    </section>`;

function compareHtml(current) {
  const compare = text.compare;
  const column = bed => {
    const line = lineOf(bed), here = bed.slug === current.slug, made = madeOf(bed);
    return { here, cells: [
      `<th scope="col"${here ? ' class="is-here"' : ""}>${here ? `<span class="pill pill-honey">${escapeHtml(compare.here)}</span>` : ""}<strong>${escapeHtml(line.name)}</strong> ${modelTagHtml(bed.code, bed.line)}</th>`,
      made.foam, made.top, compare.support, text.where[line.where], money(line.fromPrice),
      here ? "" : `<a href="../${bed.slug}/">${escapeHtml(compare.see)} ${escapeHtml(line.name)}</a>` ] };
  };
  const columns = pages.beds.map(column);
  const row = (label, index) => `<tr><th scope="row">${escapeHtml(label)}</th>${columns.map(each => `<td${each.here ? ' class="is-here"' : ""}>${index === 5 ? each.cells[index + 1] || "" : escapeHtml(each.cells[index + 1])}</td>`).join("")}</tr>`;
  return `<section class="compare wrap" id="compare">
      <h2>${headlineHtml(compare.headline)}</h2>
      <div class="compare-scroll">
        <table class="compare-table">
          <thead><tr><td></td>${columns.map(each => each.cells[0]).join("")}</tr></thead>
          <tbody>
            ${compare.rows.map(row).join("\n            ")}
            ${row("", 5)}
          </tbody>
        </table>
      </div>
      <p><a class="btn btn-quiet" href="${toRoot}compare/">${escapeHtml(copy.nav.compare)}</a></p>
    </section>`;
}

for (const bed of pages.beds) {
  const line = beds.lines.find(each => each.id === bed.line);
  // The bed's own photos; the first is its empty-room wide
  const first = bed.gallery[0];
  const photos = bed.gallery.map((key, index) => ({ key, index }));

  const photoItem = photo => ({
    html: photoHtml(photo.key, toRoot, { sizes: "(min-width: 60rem) 52vw, 100vw", first: photo.index === 0, className: "sq" }),
    thumb: photoFile(photo.key, toRoot, "800"),
    alt: fill(text.photoOf, { n: photo.index + 1, total: bed.gallery.length })
  });
  /* The designed cards (tools/make-carousel.mjs) sit in the sticky gallery right next to the bed (Patrick 2026-11-29 10:28 PM):
     the bed's first photo, then the cards, then the rest of its photos. */
  const cardItems = designedCards(bed).map(card => ({
    html: `<img class="sq" src="${toRoot}${card.image}-540.webp" srcset="${toRoot}${card.image}-540.webp 540w, ${toRoot}${card.image}-1080.webp 1080w" sizes="(min-width: 60rem) 40vw, 80vw" width="1080" height="1080" alt="${escapeHtml(`${card.title || ""} ${card.text || ""}`.trim())}" loading="lazy" decoding="async">`,
    thumb: `${toRoot}${card.image}-540.webp`, alt: card.title || "", attrs: 'class="is-card"'
  }));
  const gallery = galleryHtml([...photos.filter(photo => photo.index === 0).map(photoItem), ...cardItems, ...photos.filter(photo => photo.index > 0).map(photoItem)], { label: text.photosLabel, photoOf: text.photoOf, back: text.back, next: text.next, expand: text.expand, close: text.close });

  const TRUST_ICONS = ["in_store", "swap", "layers"];
  const buyBox = `<section class="buy" aria-label="${escapeHtml(line.name)}">
        <p class="pill pill-honey">${iconHtml(line.where === "online" ? "online" : "in_store", { line: true })}${escapeHtml(text.where[line.where])}</p>
        <p class="buy-overline">${escapeHtml(text.overline)} ${modelTagHtml(bed.code, bed.line)}</p>
        <h1>${headlineHtml(bed.headline)}</h1>
        <p class="buy-promise">${escapeHtml(bed.promise)}</p>
        <p class="buy-price num"><strong id="bed-price" data-base="${line.fromPrice}">${money(line.fromPrice)}</strong> <span id="bed-size-name">${escapeHtml(beds.sizes[0].label)}</span><small>${escapeHtml(text.placeholder)}</small></p>
        <form class="buy-form" id="buy-form" action="${toRoot}fit/" method="get">
          <input type="hidden" name="bed" value="${bed.slug}">
          ${pickerHtml("size", text.size, beds.sizes.map(size => [size.id, size.label, ` data-add="${bedPrice(line.id, null, beds.pricing, hybridPrice, size) - line.fromPrice}" data-dims="${dimsText(size.id)}" data-label="${escapeHtml(size.label)}"`]))}
          <p class="buy-dims num" id="bed-dims">${dimsText(beds.sizes[0].id)} <a href="#specs">${escapeHtml(text.specs.headline.replace(/\*/g, ""))}</a></p>
          <button class="btn" type="submit" id="buy-button">${escapeHtml(text.cta)}</button>
          <div class="buy-saved mold sq" id="my-build" data-bed="${bed.slug}" data-title="${escapeHtml(copy.fit.saved.title)}" data-pattern="${escapeHtml(copy.fit.saved.pattern)}" data-review="${escapeHtml(copy.fit.saved.review)}" data-again="${escapeHtml(copy.fit.saved.again)}" data-href="${toRoot}fit/?review=${bed.slug}" hidden></div>
          <p class="buy-why">${escapeHtml(text.why)}</p>
          <p class="buy-foam">${escapeHtml(text.foamNote)}</p>
        </form>
        <div class="buy-steps well">
          <h2>${escapeHtml(text.howHeadline)}</h2>
          <ol>
            ${bed.steps.map(([title, body]) => `<li><strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span></li>`).join("\n            ")}
          </ol>
        </div>
        <ul class="buy-trust">
          ${text.trust.map(([title, body], index) => `<li>${iconHtml(TRUST_ICONS[index] || "check")}<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span></li>`).join("\n          ")}
        </ul>
        <a class="btn btn-quiet" href="${toRoot}stores/">${iconHtml("pin", { line: true })}${escapeHtml(text.store)}</a>
      </section>`;

  const stickyBar = `<div class="buy-bar tray" id="buy-bar" hidden>
      <p><strong>${escapeHtml(line.name)}</strong> <span class="num" data-price>${money(line.fromPrice)}</span></p>
      <button class="btn btn-small" type="submit" form="buy-form">${escapeHtml(text.stickyCta)}</button>
    </div>`;

  const choose = `<section class="choose wrap">
      <h2>${headlineHtml(text.chooseHeadline)}</h2>
      <ol class="choose-list">
        ${bed.choose.map(([title, body]) => `<li>${iconHtml(/support/i.test(title) ? "support" : /foam/i.test(title) ? "swap" : "comfort")}<h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p></li>`).join("\n        ")}
      </ol>
    </section>`;

  writePage(`beds/${bed.slug}/index.html`, pageHtml({
    madeBy: "build-beds.mjs", toRoot, current: `bed-${bed.slug}`, styles: ["product"], bodyClass: "product-page", ogType: "product",
    title: `${line.name}, ${bed.code.toLowerCase()} | together bed`, description: bed.blurb,
    firstImage: photoFile(first, toRoot, "800"),
    schema: { "@context": "https://schema.org", "@type": "Product", name: `together bed ${line.name}`, description: bed.blurb, brand: { "@type": "Brand", name: "together bed" },
      offers: { "@type": "Offer", price: line.fromPrice, priceCurrency: "USD", availability: line.where === "online" ? "https://schema.org/OnlineOnly" : "https://schema.org/InStoreOnly" } },
    scripts: ["js/product/main.js", "js/shared/carousel.js", "js/shared/clips.js"],
    main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(text.crumbs.home)}</a> / <a href="${toRoot}#beds">${escapeHtml(text.crumbs.beds)}</a> / <span aria-current="page">${escapeHtml(line.name)}</span></nav>
    <div class="product wrap">
      ${gallery}
      ${buyBox}
    </div>
    <section class="about wrap"><p class="lede">${escapeHtml(bed.blurb)}</p></section>
    ${carouselHtml(six(bed.story), toRoot, { name: "story-carousel" })}
    ${choose}
    ${insideHtml(bed)}
    ${specsHtml(bed)}
    ${carouselHtml(six(text.craft), toRoot)}
    ${compareHtml(bed)}
    ${faqHtml}
    ${carouselHtml(six(text.life), toRoot)}
    ${stickyBar}
  </main>`
  }));
}
