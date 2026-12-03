/**
 * Our partner PureCare's sheets, pillows and mattress protectors, sold on our site like any shop:
 *   sheets/, pillows/ and protectors/   shop pages: every product, with filters for feel and size and a sort
 *   sheets/<handle>/ and so on  a product page each: photos, size, color or fill, price, add to cart
 *   shop/                       Shop all: the three beds and every PureCare product, filtered by department
 * Everything comes from data/purecare.json (names, prices per size and fill, colors, photos, all read
 * from purecare.com on 2026-11-29; the short lines and details are our own words).
 * js/purecare/listing.js filters the shop pages; js/purecare/pdp.js picks options and adds to the cart.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml, partnerLogo, galleryHtml, photoHtml, photoFile } from "./page.mjs";
import { modelTagHtml } from "../js/shared/model-tag.js";

const data = readData("purecare");
const ui = data.ui;
const KINDS = ["sheets", "pillows", "protectors"];
const price = dollars => "$" + Number(dollars).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2, maximumFractionDigits: 2 });
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);

/** A PureCare photo at a few widths (their image CDN resizes on request). All of them are square. */
/** PureCare's photos, kept on our own host at three widths (copied from their store, see data/purecare.json "local"). */
let currentRoot = "../"; // set by each page writer before drawing photos
const localImg = (path, width) => `${data.local}${path.split("/").pop().replace(/\.\w+$/, "")}-${width}.webp`;

function pureImg(path, alt, { sizes, eager = false, className = "", toRoot = currentRoot }) {
  const url = width => `${toRoot}${localImg(path, width)}`;
  return `<img${className ? ` class="${className}"` : ""} src="${url(800)}" srcset="${[400, 800, 1200].map(width => `${url(width)} ${width}w`).join(", ")}" sizes="${sizes}" width="1000" height="1000" alt="${escapeHtml(alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}

const colorDots = product => product.colors
  ? `<span class="pc-dots" aria-label="${escapeHtml(ui.colors)}: ${escapeHtml(product.colors.map(([name]) => name).join(", "))}">${product.colors.map(([name, hex]) => `<i style="--dot:${hex}" title="${escapeHtml(name)}"></i>`).join("")}</span>` : "";

/** A product on a shop page: the whole card opens its product page. */
function tile(product, kind, toRoot, index) {
  return `<li class="pc-card mold" data-group="${product.group}" data-sizes="${escapeHtml(product.sizes.join("|"))}" data-price="${product.from}" data-order="${index}">
          <a class="pc-tile" href="${toRoot}${kind}/${product.h}/">
            <span class="pc-photos">
              ${pureImg(product.img[product.tile || 0], product.name, { sizes: "(min-width: 60rem) 28vw, (min-width: 40rem) 45vw, 90vw", eager: index === 0, className: "pc-main" })}
              ${pureImg(product.img[product.tile ? 0 : 1], "", { sizes: "(min-width: 60rem) 28vw, (min-width: 40rem) 45vw, 90vw", className: "pc-alt" })}
            </span>
            <span class="pc-text">
              <span class="pc-brand">PureCare</span>
              <strong class="pc-name">${escapeHtml(product.name)}</strong>
              <span class="pc-line">${escapeHtml(product.line)}</span>
              ${colorDots(product)}
              <span class="pc-price"><span>${escapeHtml(ui.from)}</span> <b class="num">${price(product.from)}</b></span>
              <span class="pc-sizes">${escapeHtml((product.fills || product.sizes).join(", "))}</span>
            </span>
          </a>
        </li>`;
}

/** Pillows only: which pillow to start from for each way of sleeping. */
function bySleepHtml(page, toRoot) {
  const block = page.bySleep;
  if (!block) return "";
  const nameOf = handle => page.products.find(product => product.h === handle).name;
  return `<section class="pc-bysleep wrap" aria-labelledby="bysleep-heading">
      <div class="well">
        <h2 id="bysleep-heading">${escapeHtml(block.headline)}</h2>
        <ol>${block.rows.map(([icon, label, body, handle]) => `
          <li>${iconHtml(icon)}<span><strong>${escapeHtml(label)}</strong> ${escapeHtml(body)} <a href="${toRoot}pillows/${handle}/">${escapeHtml(nameOf(handle))}</a></span></li>`).join("")}
        </ol>
        <p class="pc-note">${escapeHtml(block.note)}</p>
      </div>
    </section>`;
}

const crumbs = (toRoot, trail) => `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(ui.crumbHome)}</a>${trail.map(([label, href]) =>
  href ? ` / <a href="${href}">${escapeHtml(label)}</a>` : ` / <span aria-current="page">${escapeHtml(label)}</span>`).join("")}</nav>`;

function shopPage(kind) {
  const page = data[kind], toRoot = "../";
  currentRoot = toRoot;
  const other = { sheets: "pillows", pillows: "protectors", protectors: "sheets" }[kind];
  const allSizes = [...new Set(page.products.flatMap(product => product.sizes))];
  const filters = `<form class="pc-filters wrap" aria-label="${escapeHtml(ui.filterFeel)}" data-filters>
      <fieldset class="pc-chips">
        <legend class="visually-hidden">${escapeHtml(ui.filterFeel)}</legend>
        <label class="pill"><input type="radio" name="group" value="" checked> ${escapeHtml(ui.filterAll)}</label>
        ${page.groups.map(([id, label]) => `<label class="pill"><input type="radio" name="group" value="${id}"> ${escapeHtml(label)}</label>`).join("\n        ")}
      </fieldset>
      <div class="pc-selects">
        <label class="field"><span>${escapeHtml(ui.filterSize)}</span>
          <select name="size"><option value="">${escapeHtml(ui.anySize)}</option>${allSizes.map(size => `<option>${escapeHtml(size)}</option>`).join("")}</select></label>
        <label class="field"><span>${escapeHtml(ui.sort)}</span>
          <select name="sort"><option value="featured">${escapeHtml(ui.sortFeatured)}</option><option value="low">${escapeHtml(ui.sortLow)}</option><option value="high">${escapeHtml(ui.sortHigh)}</option></select></label>
      </div>
      <p class="pc-count" role="status" data-count-template="${escapeHtml(ui.count)}" data-total="${page.products.length}">${escapeHtml(fill(ui.count, { n: page.products.length, total: page.products.length }))}</p>
    </form>`;

  writePage(`${kind}/index.html`, pageHtml({
    madeBy: "build-purecare.mjs", toRoot, current: kind, styles: ["purecare"], bodyClass: "purecare-page",
    title: page.title, description: page.description,
    firstImage: `${toRoot}${localImg(page.products[0].img[0], 800)}`,
    scripts: ["js/purecare/listing.js"],
    schema: { "@context": "https://schema.org", "@type": "ItemList", name: page.eyebrow,
      itemListElement: page.products.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: `${kind}/${product.h}/` })) },
    main: `<main id="main">
    ${crumbs(toRoot, [[page.eyebrow]])}
    <header class="pc-intro wrap">
      <div>
        <p class="pc-partner"><svg viewBox="0 0 471.62 120.56" width="113" height="29" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg><span aria-hidden="true">+</span>${partnerLogo(toRoot)}</p>
        <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
        <h1>${headlineHtml(page.headline)}</h1>
        <p class="lede">${escapeHtml(page.lede)}</p>
      </div>
      <div class="pc-hero" aria-hidden="true">
        ${page.products.slice(0, 3).map((product, index) => `<span class="pc-hero-card mold">${pureImg(product.img[index === 0 ? 2 : 0], "", { sizes: "(min-width: 60rem) 22vw, 45vw", eager: index === 0 })}</span>`).join("")}
      </div>
    </header>
    ${bySleepHtml(page, toRoot)}
    ${filters}
    <ol class="pc-grid wrap" data-grid>
        ${page.products.map((product, index) => tile(product, kind, toRoot, index)).join("\n        ")}
    </ol>
    <p class="pc-none wrap" data-none hidden>${escapeHtml(ui.none)}</p>
    <section class="pc-close wrap">
      <div class="well">
        <h2>${headlineHtml(ui.closeHeadline)}</h2>
        <p>${escapeHtml(ui.closeBody)}</p>
        <div class="pc-actions">
          <a class="btn" href="${toRoot}stores/">${escapeHtml(ui.storeCta)}</a>
          <a class="btn btn-quiet" href="${toRoot}${other}/"><strong>${escapeHtml(ui.other[kind][0])}</strong>&nbsp;${escapeHtml(ui.other[kind][1])}</a>
        </div>
        <p class="pc-note">${escapeHtml(ui.partner)}. ${escapeHtml(ui.priceNote)}</p>
      </div>
    </section>
  </main>`
  }));
}

function productPage(kind, product) {
  const page = data[kind], toRoot = "../../";
  currentRoot = toRoot;
  const options = { h: product.h, name: product.name, kind, prices: product.prices, image: localImg(product.img[0], 400), url: `${kind}/${product.h}/` };
  const firstSize = product.sizes.includes("Queen") ? "Queen" : product.sizes[0];
  const firstFill = product.fills ? product.fills[0] : "";
  const startPrice = product.prices[firstFill ? `${firstSize}|${firstFill}` : firstSize];
  const choice = (name, label, values, checked, swatches) => `<fieldset class="pdp-choice">
          <legend>${escapeHtml(label)}: <span data-picked="${name}">${escapeHtml(checked)}</span></legend>
          <div class="pdp-options${swatches ? " is-swatches" : ""}">${values.map(value => {
            const [text, hex] = Array.isArray(value) ? value : [value];
            return `<label class="${swatches ? "pdp-swatch" : "choice"}"${hex ? ` style="--dot:${hex}" title="${escapeHtml(text)}"` : ""}><input type="radio" name="${name}" value="${escapeHtml(text)}"${text === checked ? " checked" : ""}>${swatches ? `<span class="visually-hidden">${escapeHtml(text)}</span>` : escapeHtml(text)}</label>`;
          }).join("")}</div>
        </fieldset>`;
  const related = page.products.filter(each => each !== product).slice(0, 3);

  writePage(`${kind}/${product.h}/index.html`, pageHtml({
    madeBy: "build-purecare.mjs", toRoot, current: kind, styles: ["purecare"], bodyClass: "purecare-page pdp-page",
    title: `${product.name} | together bed`, description: `${product.line} From ${price(product.from)}, by our partner PureCare.`,
    firstImage: `${toRoot}${localImg(product.img[0], 800)}`,
    scripts: ["js/purecare/pdp.js"],
    schema: { "@context": "https://schema.org", "@type": "Product", name: product.name, brand: { "@type": "Brand", name: "PureCare" },
      image: product.img.map(path => localImg(path, 1200)), description: product.line,
      offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: Math.min(...Object.values(product.prices)), highPrice: Math.max(...Object.values(product.prices)), offerCount: Object.keys(product.prices).length } },
    main: `<main id="main">
    ${crumbs(toRoot, [[page.eyebrow, `${toRoot}${kind}/`], [product.name]])}
    <section class="pdp wrap">
      ${galleryHtml(product.img.map((path, index) => ({
        html: pureImg(path, index === 0 ? product.name : `${product.name}, ${fill(ui.photoOf, { n: index + 1, total: product.img.length })}`, { sizes: "(min-width: 60rem) 50vw, 100vw", eager: index === 0, className: "sq" }),
        thumb: `${toRoot}${localImg(path, 400)}`,
        alt: fill(ui.photoOf, { n: index + 1, total: product.img.length })
      })), { label: ui.photosLabel, photoOf: ui.photoOf, back: ui.photoBack, next: ui.photoNext, expand: ui.expand, close: ui.close }, { className: "pdp-gallery" })}
      <form class="pdp-buy" data-product='${escapeHtml(JSON.stringify(options))}'>
        <p class="pc-brand">PureCare</p>
        <h1>${escapeHtml(product.name)}</h1>
        <p class="pdp-price num" data-price>${price(startPrice)}</p>
        <p class="pdp-line">${escapeHtml(product.line)}</p>
        ${product.colors ? choice("color", ui.color, product.colors, product.colors[0][0], true) : ""}
        ${product.fills ? choice("fill", ui.fill, product.fills, firstFill) : ""}
        ${choice("size", ui.size, product.sizes, firstSize)}
        <div class="pdp-add">
          <label class="field pdp-qty"><span class="visually-hidden">${escapeHtml(ui.qty)}</span>
            <select name="quantity">${[1, 2, 3, 4].map(n => `<option>${n}</option>`).join("")}</select></label>
          <button class="btn" type="submit">${escapeHtml(ui.add)}</button>
        </div>
        <p class="pc-note">${escapeHtml(ui.pairNote)}</p>
        <div class="pdp-details">
          <h2>${escapeHtml(ui.details)}</h2>
          <ul>${product.details.map(line => `<li>${iconHtml("check", { line: true })}${escapeHtml(line)}</li>`).join("")}</ul>
          <p class="pc-by">${escapeHtml(ui.partnerLine)} ${partnerLogo(toRoot)}</p>
          <p class="pc-note">${escapeHtml(ui.priceNote)}</p>
        </div>
      </form>
    </section>
    <section class="pc-more wrap" aria-labelledby="more-heading">
      <h2 id="more-heading">${escapeHtml(ui.more)}</h2>
      <ol class="pc-grid">
        ${related.map((each, index) => tile(each, kind, toRoot, index + 1)).join("\n        ")}
      </ol>
    </section>
    <div class="toast" role="status" hidden></div>
  </main>`
  }));
}

/* ---------- Shop all ---------- */
const pages = readData("pages"), beds = readData("beds");

/** A bed on Shop all: it opens the bed's page (a bed goes in the cart only after Sleep Fit). */
function bedTile(bed, toRoot, index) {
  const text = pages.shopAllPage, line = beds.lines.find(each => each.id === bed.line);
  return `<li class="pc-card pc-bed mold" data-group="beds" data-sizes="${escapeHtml(beds.sizes.map(size => size.label).join("|"))}" data-price="${line.fromPrice}" data-order="${index}">
          <a class="pc-tile" href="${toRoot}beds/${bed.slug}/">
            <span class="pc-photos">${photoHtml(`${bed.slug}-exploded`, toRoot, { sizes: "(min-width: 60rem) 28vw, (min-width: 40rem) 45vw, 90vw", first: index === 0, className: "pc-main" })}</span>
            <span class="pc-text">
              <span class="pc-brand">${escapeHtml(text.bedBrand)}</span>
              <strong class="pc-name">${escapeHtml(line.name)} ${modelTagHtml(bed.code, bed.line)}</strong>
              <span class="pc-line">${escapeHtml(bed.tagline)}</span>
              <span class="pc-price"><span>${escapeHtml(ui.from)}</span> <b class="num">${price(line.fromPrice)}</b></span>
              <span class="pc-sizes">${escapeHtml(text.bedNote)}</span>
            </span>
          </a>
        </li>`;
}

function shopAllPage() {
  const text = pages.shopAllPage, toRoot = "../";
  currentRoot = toRoot;
  const items = [...pages.beds.map((bed, index) => bedTile(bed, toRoot, index)),
    ...KINDS.flatMap(kind => data[kind].products.map(product => ({ product, kind })))
      .map(({ product, kind }, index) => tile(product, kind, toRoot, pages.beds.length + index).replace(`data-group="${product.group}"`, `data-group="${kind}"`))];
  const allSizes = [...new Set(KINDS.flatMap(kind => data[kind].products.flatMap(product => product.sizes)))];
  writePage("shop/index.html", pageHtml({
    madeBy: "build-purecare.mjs", toRoot, current: "shop", styles: ["purecare"], bodyClass: "purecare-page shop-all",
    title: text.title, description: text.description, firstImage: photoFile(pages.beds[0].tile, toRoot, "800"),
    scripts: ["js/purecare/listing.js"],
    schema: { "@context": "https://schema.org", "@type": "ItemList", name: text.eyebrow, numberOfItems: items.length },
    main: `<main id="main">
    ${crumbs(toRoot, [[text.eyebrow]])}
    <header class="pc-intro wrap">
      <div>
        <p class="eyebrow">${escapeHtml(text.eyebrow)}</p>
        <h1>${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </div>
    </header>
    <form class="pc-filters wrap" aria-label="${escapeHtml(text.deptLabel)}" data-filters>
      <fieldset class="pc-chips">
        <legend class="visually-hidden">${escapeHtml(text.deptLabel)}</legend>
        <label class="pill"><input type="radio" name="group" value="" checked> ${escapeHtml(ui.filterAll)}</label>
        ${text.depts.map(([id, label]) => `<label class="pill"><input type="radio" name="group" value="${id}"> ${escapeHtml(label)}</label>`).join("\n        ")}
      </fieldset>
      <div class="pc-selects">
        <label class="field"><span>${escapeHtml(ui.filterSize)}</span>
          <select name="size"><option value="">${escapeHtml(ui.anySize)}</option>${allSizes.map(size => `<option>${escapeHtml(size)}</option>`).join("")}</select></label>
        <label class="field"><span>${escapeHtml(ui.sort)}</span>
          <select name="sort"><option value="featured">${escapeHtml(ui.sortFeatured)}</option><option value="low">${escapeHtml(ui.sortLow)}</option><option value="high">${escapeHtml(ui.sortHigh)}</option></select></label>
      </div>
      <p class="pc-count" role="status" data-count-template="${escapeHtml(ui.count)}" data-total="${items.length}">${escapeHtml(fill(ui.count, { n: items.length, total: items.length }))}</p>
    </form>
    <ol class="pc-grid wrap" data-grid>
        ${items.join("\n        ")}
    </ol>
    <p class="pc-none wrap" data-none hidden>${escapeHtml(ui.none)}</p>
    <section class="pc-close wrap">
      <div class="well">
        <h2>${headlineHtml(text.closeHeadline)}</h2>
        <p>${escapeHtml(text.closeBody)}</p>
        <div class="pc-actions">
          <a class="btn" href="${toRoot}fit/">${escapeHtml(text.fitCta)}</a>
          <a class="btn btn-quiet" href="${toRoot}presets/">${escapeHtml(text.presetsCta)}</a>
        </div>
        <p class="pc-note">${escapeHtml(ui.partner)}. ${escapeHtml(ui.priceNote)}</p>
      </div>
    </section>
  </main>`
  }));
}

shopAllPage();
for (const kind of KINDS) {
  shopPage(kind);
  for (const product of data[kind].products) productPage(kind, product);
}
