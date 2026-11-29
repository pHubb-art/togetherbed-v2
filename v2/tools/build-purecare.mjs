/**
 * Writes sheets/index.html and pillows/index.html: our partner PureCare's real products,
 * from data/purecare.json (names, "from" prices, options and photos read from purecare.com).
 * Photos load from PureCare's own image CDN at the width the screen needs.
 * Each product links to its page on purecare.com; nothing is sold or stored here.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const data = readData("purecare");
const ui = data.ui, toRoot = "../";
const price = dollars => "$" + Number(dollars).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2 });

/** A PureCare photo at a few widths; their CDN resizes on request. All of them are square. */
function pureImg(path, alt, { sizes, eager = false, className = "" }) {
  const url = width => `${data.cdn}${path}?width=${width}`;
  return `<img${className ? ` class="${className}"` : ""} src="${url(600)}" srcset="${[400, 600, 900, 1200].map(width => `${url(width)} ${width}w`).join(", ")}" sizes="${sizes}" width="1000" height="1000" alt="${escapeHtml(alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}

function productCard(product, index, kind, first) {
  const details = kind === "sheets"
    ? `<div class="pc-meta">
            <p class="pc-dots" aria-label="${escapeHtml(ui.colors)}: ${escapeHtml(product.colors.map(([name]) => name).join(", "))}">${product.colors.map(([name, hex]) => `<i class="sq" style="--dot:${hex}" title="${escapeHtml(name)}"></i>`).join("")}</p>
            <p class="pc-sizes">${escapeHtml(product.sizes.join(", "))}</p>
          </div>`
    : `<div class="pc-meta"><p class="pc-sizes"><span>${escapeHtml(ui.fills)}</span> ${escapeHtml(product.options.join(", "))}</p></div>`;
  return `<li class="pc-card mold reveal" id="${escapeHtml(product.h)}" style="--i:${index % 3}">
          <a class="pc-photos frame" href="${data.store}${product.h}" rel="noopener" target="_blank">
            ${pureImg(product.img[0], product.name, { sizes: "(min-width: 60rem) 28vw, (min-width: 40rem) 45vw, 90vw", eager: first, className: "sq pc-main" })}
            ${pureImg(product.img[1], "", { sizes: "(min-width: 60rem) 28vw, (min-width: 40rem) 45vw, 90vw", className: "sq pc-alt" })}
          </a>
          <div class="pc-text">
            <h3>${escapeHtml(product.name)}</h3>
            <p class="pc-price"><span>${escapeHtml(ui.from)}</span> <strong class="num">${price(product.from)}</strong></p>
            <p class="pc-line">${escapeHtml(product.line)}</p>
            ${details}
            <a class="btn btn-quiet pc-link" href="${data.store}${product.h}" rel="noopener" target="_blank">${escapeHtml(ui.at)} ${iconHtml("arrow_right", { line: true })}</a>
          </div>
        </li>`;
}

/** Pillows only: which pillow to start from for each way of sleeping. */
function bySleepHtml(page) {
  const block = page.bySleep;
  if (!block) return "";
  const nameOf = handle => page.products.find(product => product.h === handle).name;
  return `<section class="pc-bysleep wrap" aria-labelledby="bysleep-heading">
      <div class="well">
        <h2 id="bysleep-heading">${escapeHtml(block.headline)}</h2>
        <ol>${block.rows.map(([icon, label, body, handle]) => `
          <li>${iconHtml(icon)}<span><strong>${escapeHtml(label)}</strong> ${escapeHtml(body)} <a href="#${handle}">${escapeHtml(nameOf(handle))}</a></span></li>`).join("")}
        </ol>
        <p class="pc-note">${escapeHtml(block.note)}</p>
      </div>
    </section>`;
}

function buildPage(kind) {
  const page = data[kind];
  const other = kind === "sheets" ? "pillows" : "sheets";
  const groups = page.groups.map(([id, label]) => {
    const items = page.products.filter(product => product.group === id);
    return `<section class="pc-group wrap" aria-labelledby="group-${id}">
      <h2 id="group-${id}">${escapeHtml(label)}</h2>
      <ol class="pc-grid">
        ${items.map((product, index) => productCard(product, index, kind, product === page.products[0])).join("\n        ")}
      </ol>
    </section>`;
  }).join("\n    ");

  writePage(`${kind}/index.html`, pageHtml({
    madeBy: "build-purecare.mjs", toRoot, current: kind, styles: ["purecare"], bodyClass: "purecare-page",
    title: page.title, description: page.description,
    firstImage: `${data.cdn}${page.products[0].img[0]}?width=600`,
    scripts: ["js/shared/clips.js"],
    schema: { "@context": "https://schema.org", "@type": "ItemList", name: page.eyebrow,
      itemListElement: page.products.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: data.store + product.h })) },
    main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(ui.crumbHome)}</a> / <span aria-current="page">${escapeHtml(page.eyebrow)}</span></nav>
    <header class="pc-intro wrap">
      <div>
        <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
        <h1>${headlineHtml(page.headline)}</h1>
        <p class="lede">${escapeHtml(page.lede)}</p>
        <p class="pc-jump">${page.groups.map(([id, label]) => `<a class="pill" href="#group-${id}">${escapeHtml(label)}</a>`).join("")}</p>
      </div>
      <div class="pc-hero" aria-hidden="true">
        ${page.products.slice(0, 3).map((product, index) => `<span class="pc-hero-card mold" style="--k:${index}">${pureImg(product.img[index === 0 ? 2 : 0], "", { sizes: "(min-width: 60rem) 22vw, 45vw", eager: index === 0, className: "sq" })}</span>`).join("")}
      </div>
    </header>
    ${bySleepHtml(page)}
    ${groups}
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

buildPage("sheets");
buildPage("pillows");
