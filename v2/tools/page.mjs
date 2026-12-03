/**
 * The parts every generated page shares: the page frame (head, header, footer),
 * photos cut to size, story clips and headlines.
 * Pages are written as plain HTML at build time, so they load fast and search
 * engines read real text. Text comes from data/copy.json and data/pages.json,
 * photos from data/photos.json.
 */
import fs from "node:fs";
import { siteHeaderHtml } from "./site-header.mjs";

export const root = new URL("../", import.meta.url);
export const readData = name => JSON.parse(fs.readFileSync(new URL(`data/${name}.json`, root), "utf8"));
export const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/** A headline from the copy: words marked *like this* are set heavy, the rest light. */
export const headlineHtml = text => escapeHtml(text).replace(/\*(.+?)\*/g, "<strong>$1</strong>");

export const money = dollars => "$" + Number(dollars).toLocaleString("en-US");

const photos = readData("photos");

/**
 * One photo, with a small and a large file so phones download the small one.
 * @param key      the photo's key in data/photos.json
 * @param toRoot   path from the page back to the site root
 * @param options  sizes: how wide it shows (CSS "sizes"), first: true for the first picture on a page, className
 */
export function photoHtml(key, toRoot, { sizes = "100vw", first = false, className = "" } = {}) {
  const photo = photos[key];
  if (!photo) throw new Error(`No photo "${key}" in data/photos.json`);
  const files = Object.entries(photo.files);
  const srcset = files.map(([width, file]) => `${toRoot}${file} ${width}w`).join(", ");
  return `<img${className ? ` class="${className}"` : ""}${photo.focus ? ` style="--focus:${photo.focus}"` : ""} src="${toRoot}${files[0][1]}" srcset="${srcset}" sizes="${sizes}" width="${photo.width}" height="${photo.height}" alt="${escapeHtml(photo.alt)}" decoding="async"${first ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}
export const photoFile = (key, toRoot, width = "1600") => toRoot + (photos[key].files[width] || photos[key].files["800"]);

/**
 * Product photos (js/shared/gallery.js runs them): a large photo you swipe, an expand button in its
 * corner, and a strip of thumbnails with an arrow at each end.
 * @param photos  [{ html: the large <img>, thumb: thumbnail url, alt, attrs: extra attributes for both <li> }]
 * @param text    { label, photoOf ("Photo {n} of {total}"), back, next, expand, close }
 */
export function galleryHtml(photos, text, { id = "gallery", className = "" } = {}) {
  const words = `data-label="${escapeHtml(text.label)}" data-photo-of="${escapeHtml(text.photoOf)}" data-back="${escapeHtml(text.back)}" data-next="${escapeHtml(text.next)}" data-close="${escapeHtml(text.close)}"`;
  const firstShown = photos.findIndex(photo => !/\bhidden\b/.test(photo.attrs || ""));
  return `<div class="gallery${className ? ` ${className}` : ""}" id="${id}" ${words}>
        <div class="gallery-stage">
          <ul class="gallery-track" tabindex="0" aria-label="${escapeHtml(text.label)}">
            ${photos.map(photo => `<li${photo.attrs ? ` ${photo.attrs}` : ""}><span class="frame mold">${photo.html}</span></li>`).join("\n            ")}
          </ul>
          <button class="gallery-expand" type="button" data-gallery="expand" aria-label="${escapeHtml(text.expand)}">${iconHtml("full", { line: true })}</button>
        </div>
        <div class="gallery-strip">
          <button class="gallery-arrow" type="button" data-gallery="back" aria-label="${escapeHtml(text.back)}">&larr;</button>
          <ul class="gallery-thumbs" aria-label="${escapeHtml(text.label)}">
            ${photos.map((photo, index) => `<li${photo.attrs ? ` ${photo.attrs}` : ""}><button type="button" class="sq" data-photo${index === firstShown ? ' aria-current="true"' : ""}><img src="${photo.thumb}" width="96" height="96" alt="${escapeHtml(photo.alt || "")}" loading="lazy" decoding="async"></button></li>`).join("\n            ")}
          </ul>
          <button class="gallery-arrow" type="button" data-gallery="next" aria-label="${escapeHtml(text.next)}">&rarr;</button>
        </div>
        <p class="gallery-count num" aria-live="polite"></p>
      </div>`;
}

/** A short silent clip that plays while it is on screen (js/shared/clips.js starts and stops it). */
export function clipHtml(clip, toRoot) {
  return `<video class="clip sq" muted loop playsinline preload="none" width="${clip.width}" height="${clip.height}" poster="${toRoot}media/${clip.file}.webp" aria-label="${escapeHtml(clip.alt)}"><source src="${toRoot}media/${clip.file}.mp4" type="video/mp4"></video>`;
}

/** A row of cards that slides sideways. Each card: a photo and a line under it. */
/* ---------- Carousel cards ----------
   Every card is molded out of the page (raised, soft UI), with its picture set into it.
   A card is a photo, a person from the story, or a glass drawing of the bed's layers:
     stack  the bed side on, bottom up (model: 1, 2 or 3): gray coil blocks, comfort blocks in the bed's foam color, the one-piece top
     one    one shared piece, seen from above
     six    two sides by three zones, seen from above (color: her side, second: his side)
     swap   the six zones with one block lifted out */
// Whole figures only: the "nico-beside-his-side" still cuts him off at the waist (2026-12-03)
const PEOPLE = { elena: "elena-beside-her-side", nico: "nico-noticing" };
const PEOPLE_SIZE = { elena: [1120, 840], nico: [720, 960] };
const STACK = { 1: ["hybrid", "smooth"], 2: ["memory", "smooth"], 3: ["latex", "quilted"] };   // model -> foam, top
const glassPane = (color, alpha, extra = "") => `<i class="pane sq" style="--c:var(--color-${color});--a:${alpha}${extra}"></i>`;
export function artHtml(card) {
  const color = card.color || "rose", second = card.second || color;
  const grid = lifted => [0, 1, 2].flatMap(zone => [color, second].map((each, side) =>
    `<span class="art-cell${lifted && zone === 1 && side === 0 ? " is-lifted" : ""}">${glassPane(each, zone === 1 ? 0.75 : 0.5)}</span>`)).join("");
  if (card.kind === "stack") {
    const [foam, top] = STACK[card.model] || STACK[2];
    const zoned = (colors, alphas) => [0, 1, 2].map(zone => `<span class="art-cell">${glassPane(colors[zone], alphas[zone])}</span>`).join("");
    const tiers = [
      [zoned(["coil-1", "coil-3", "coil-2"], [0.9, 0.9, 0.9]), "blocks"],
      [zoned([foam, foam, foam], [0.5, 0.85, 0.65]), "blocks"],
      [`<span class="art-cell is-wide">${glassPane(`top-${top}`, 0.9)}</span>`, "one piece"]
    ].map(([row, label], index) => `<span class="art-tier" style="--n:${index}"><span class="art-row">${row}</span><b>${label}</b></span>`).reverse().join("");
    return `<span class="art art-stack" aria-hidden="true">${tiers}</span>`;
  }
  if (card.kind === "one") return `<span class="art art-bed" aria-hidden="true"><span class="art-cell is-whole">${glassPane(color, 0.6)}</span></span>`;
  return `<span class="art art-bed${card.kind === "swap" ? " art-swap" : ""}" aria-hidden="true">${grid(card.kind === "swap")}</span>`;
}

function cardHtml(card, toRoot) {
  const kind = card.kind || "photo";
  // A designed card (tools/make-carousel.mjs): the words are in the picture, so they are kept for screen readers only
  const words = `<p${kind === "designed" ? ' class="visually-hidden"' : ""}><strong>${escapeHtml(card.title)}</strong>${card.text ? ` ${escapeHtml(card.text)}` : ""}</p>`;
  if (kind === "designed") return `
        <li class="photo-card mold card-designed">
          <span class="card-picture"><img class="sq" src="${toRoot}${card.image}-540.webp" srcset="${toRoot}${card.image}-540.webp 540w, ${toRoot}${card.image}-1080.webp 1080w" sizes="(min-width: 60rem) 26rem, 78vw" width="1080" height="1080" alt="" loading="lazy" decoding="async"></span>
          ${words}
        </li>`;
  let picture;
  if (kind === "photo") picture = photoHtml(card.photo, toRoot, { sizes: "(min-width: 60rem) 26rem, 78vw", className: "sq" });
  else if (kind === "person") picture = `<img class="sq card-person" src="${toRoot}media/story/together_bed_story_clip_${PEOPLE[card.who]}.webp" width="${PEOPLE_SIZE[card.who][0]}" height="${PEOPLE_SIZE[card.who][1]}" alt="" loading="lazy" decoding="async">`;
  else picture = artHtml(card);
  return `
        <li class="photo-card mold card-${kind}">
          <span class="card-picture">${picture}</span>
          ${words}
        </li>`;
}

export function carouselHtml(carousel, toRoot, { name = "" } = {}) {
  const cards = carousel.cards.map(card => cardHtml(card, toRoot)).join("");
  return `<section class="carousel-section${name ? ` ${name}` : ""}" aria-label="${escapeHtml(carousel.label)}">
      <div class="wrap carousel-head">
        <h2>${headlineHtml(carousel.headline)}</h2>
        <div class="carousel-buttons" hidden>
          <button class="menu-button" type="button" data-carousel="back" aria-label="Back">&larr;</button>
          <button class="menu-button" type="button" data-carousel="next" aria-label="Next">&rarr;</button>
        </div>
      </div>
      <ul class="carousel" tabindex="0">${cards}
      </ul>
    </section>`;
}

/** PureCare's own logo, as our partner for sheets and pillows. Local copy once downloaded, their file until then. */
export function partnerLogo(toRoot, className = "partner-logo") {
  const pc = readData("purecare"), logo = pc.logo;
  const src = fs.existsSync(new URL(logo.local, root)) ? `${toRoot}${logo.local}` : logo.src;
  return `<img class="${className}" src="${src}" alt="${escapeHtml(logo.alt)}" width="${logo.w}" height="${logo.h}" loading="lazy" decoding="async">`;
}

function partnerHtml(toRoot) {
  const ui = readData("purecare").ui;
  return `<a class="footer-partner" href="${toRoot}sheets/"><span>${escapeHtml(ui.with)}</span>${partnerLogo(toRoot)}</a>`;
}

/* The footer: a closing band (the promise, Get fitted, find a store), then the links in columns by
   what people come for, then PureCare and the small print. Phones: two columns; wide screens: five. */
const FOOTER_COLUMNS = [
  ["Shop", [["Shop all", "shop/"], ["The Hybrid", "beds/hybrid/"], ["The Performance", "beds/performance/"], ["The Natural", "beds/natural/"], ["Sheets", "sheets/"], ["Pillows", "pillows/"], ["Mattress protectors", "protectors/"]]],
  ["Find your bed", [["Mattress fitting", "fit/"], ["Customize your own", "configure/"], ["Explore our presets", "presets/"], ["Enter your pattern", "build/"], ["Compare the beds", "compare/"], ["Inside the bed", "inside/"]]],
  ["Our promise", [["Your trial", "help/trial/"], ["Warranty", "help/warranty/"], ["Delivery and white glove", "help/delivery/"], ["Questions", "help/faq/"]]],
  ["How to", [["How to build your bed", "how-to-build/"], ["Help", "help/"], ["Find a store", "stores/"]]],
  ["Company", [["Our story", ""], ["About us", "about/"], ["Cart", "cart/"], ["Customer sign in", "account/"], ["Associate sign in", "account/?who=staff"], ["Store associate mode", "associate/"]]]
];
function footerHtml(copy, toRoot) {
  const columns = FOOTER_COLUMNS.map(([title, links], index) => `<nav class="footer-col" aria-labelledby="footer-col-${index}">
          <h2 id="footer-col-${index}">${title}</h2>
          <ul>${links.map(([label, path]) => `<li><a href="${toRoot}${path}">${label}</a></li>`).join("")}</ul>
        </nav>`).join("\n        ");
  return `<footer class="site-footer">
    <div class="wrap">
      <section class="footer-band" aria-label="together bed">
        <span class="footer-glass" aria-hidden="true"><i class="pane sq"></i><i class="pane sq"></i><i class="pane sq"></i></span>
        <svg class="footer-word" viewBox="0 0 471.62 120.56" width="192" height="49" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg>
        <p class="footer-promise">A bed built for <strong>both of you.</strong></p>
        <div class="footer-actions"><a class="btn" href="${toRoot}fit/">Get fitted</a><a class="btn btn-quiet" href="${toRoot}stores/">Find a store</a></div>
      </section>
      <div class="footer-cols">
        ${columns}
      </div>
      <div class="footer-base">
        ${partnerHtml(toRoot)}
        <p>${escapeHtml(copy.footer.note)}</p>
        <p class="footer-legal"><svg class="footer-mark" viewBox="0 0 163.52 120.56" width="34" height="25" aria-hidden="true"><use href="${toRoot}img/logo.svg#bed-mark"></use></svg> © 2026 together bed</p>
      </div>
    </div>
  </footer>`;
}

/**
 * A whole page.
 * @param page  title, description, toRoot ("./" or "../../"), current (menu id), styles (page css names),
 *              scripts (module paths from the root), main (the page's HTML), bodyClass, schema, firstImage, threeD
 */
// Every build stamps its css and js links with the build time, so a browser that kept an older
// copy (Safari keeps them hard) always loads the new one.
const BUILD = Date.now().toString(36);
export function pageHtml(page) {
  const copy = readData("copy");
  const { toRoot } = page;
  const styles = ["tokens", "mold", "base", "components", ...(page.styles || []).map(name => `pages/${name}`)]
    .map(name => `  <link rel="stylesheet" href="${toRoot}css/${name}.css?v=${BUILD}">`).join("\n");
  const scripts = (page.scripts || []).map(path => `  <script type="module" src="${toRoot}${path}?v=${BUILD}"></script>`).join("\n");
  return `<!doctype html>
<!-- Generated by tools/${page.madeBy}. Edit that file or the data it reads, not this page. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light only">
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  <meta name="robots" content="noindex">
  <meta property="og:title" content="${escapeHtml(page.title)}">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:type" content="${page.ogType || "website"}">
  <link rel="icon" href="${toRoot}img/favicon.svg" type="image/svg+xml">${page.firstImage ? `\n  <link rel="preload" as="image" href="${page.firstImage}" fetchpriority="high">` : ""}
  <link rel="preload" as="font" type="font/woff2" href="${toRoot}fonts/albert-sans-latin.woff2" crossorigin>
${styles}
  <noscript><style>.reveal { opacity: 1; translate: 0 0; }</style></noscript>${page.schema ? `\n  <script type="application/ld+json">${JSON.stringify(page.schema)}</script>` : ""}${page.threeD ? `\n  <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>` : ""}
</head>
<body${page.bodyClass ? ` class="${page.bodyClass}"` : ""}>
  <a class="skip-link" href="#main">Skip to the page</a>
  ${siteHeaderHtml(copy.nav, page.current, toRoot)}
  ${page.main}
  ${footerHtml(copy, toRoot)}
${scripts}
</body>
</html>
`;
}

export function writePage(path, html) {
  const file = new URL(path, root);
  fs.mkdirSync(new URL("./", file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`${path} written`);
}

/** One icon from img/icons, inline, so its line follows the text color. `line: true` drops the
 *  glass behind it (the rule for icons drawn smaller than 20px). */
/* The same icon is often stamped twice on a page (the bar and the phone menu). Each copy gets its own gradient
   ids, because Safari can drop a gradient whose first copy sits in a hidden menu. The tag names the build script,
   so a header written by one script never clashes with a page body written by another. */
let iconCopies = 0;
const iconTag = (process.argv[1] || "").replace(/^.*[\\/]/, "").replace(/^build-|\.mjs$/g, "").slice(0, 3) || "x";
export function iconHtml(name, { line = false } = {}) {
  const copy = `${iconTag}${(iconCopies++).toString(36)}`;
  const svg = fs.readFileSync(new URL(`img/icons/icon_${name}.svg`, root), "utf8")
    .replace(/\b(id="|url\(#|href="#)(tb\w+)/g, (_, lead, id) => `${lead}${id}-${copy}`);
  return svg.replace("<svg ", `<svg class="icon${line ? " icon-line" : ""}" aria-hidden="true" focusable="false" `);
}
