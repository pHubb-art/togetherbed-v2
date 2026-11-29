/**
 * Writes "Inside the bed" (inside/index.html): the bed explained base to top, one screen per part.
 * Each screen is a few short lines beside a floating gallery of stills (the cards sway left, then back,
 * and drift as you scroll), or a glass drawing of the bed made in code. The "all of it" screen pulls
 * the four layers apart as you scroll through it (js/inside/main.js).
 * Words and photo choices come from data/pages.json ("insidePage").
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const pages = readData("pages");
const text = pages.insidePage, toRoot = "../";

/* Glass colors, bottom up: base, coil cores, comfort (one color per side), the top */
const BASE = "#D8CFCB", COIL = "#E4C9D6", TOP = "var(--color-lilac)";   // coil: Pearl, a shade deeper so it reads on linen
const COMFORT = ["var(--color-apricot)", "var(--color-rose)"];
const pane = (color, alpha, z, extra = "") => `<i class="pane sq" style="--c:${color};--a:${alpha};--z:${z}${extra}"></i>`;

/** The bed in perspective: two sides by three zones, each zone a stack of glass layers. */
function bedArt(layers, label, className = "") {
  const cells = [0, 1, 2].map(zone => [0, 1].map(side =>
    `<span class="bed-cell">${layers.map((layer, z) => pane(layer.color(side), layer.alpha(side, zone), z)).join("")}</span>`
  ).join("")).join("");
  return `<div class="bed3d ${className}" role="img" aria-label="${escapeHtml(label)}"><div class="bed-plane" style="--cols:2">${cells}</div></div>`;
}

/* Firmness by side and zone: one side softer at the shoulders and hips, the other firmer all through */
const SOFT_FIRM = [[0.42, 0.22, 0.42], [0.64, 0.64, 0.82]];
const zonesArt = () => bedArt([
  { color: () => COIL, alpha: (side, zone) => [[0.42, 0.64, 0.42], [0.64, 0.82, 0.64]][side][zone] },
  { color: side => COMFORT[side], alpha: (side, zone) => SOFT_FIRM[side][zone] }
], text.artLabels.zones, "art-zones");

const sectionArt = () => bedArt([
  { color: () => BASE, alpha: () => 0.7 },
  { color: () => COIL, alpha: (side, zone) => [[0.42, 0.64, 0.42], [0.64, 0.82, 0.64]][side][zone] },
  { color: side => COMFORT[side], alpha: (side, zone) => SOFT_FIRM[side][zone] },
  { color: () => TOP, alpha: () => 0.02 }
], text.artLabels.section, "art-section");

/** Small glass drawings that sit in a gallery like a photo */
const ART = {
  coils: () => `<div class="art-coils" role="img" aria-label="${escapeHtml(text.artLabels.coils)}">${[0.42, 0.64, 0.82].map((alpha, index) =>
    `<span class="coil"><i class="coil-block">${pane(COIL, alpha, 0)}${pane(COIL, alpha, 1, ";--y:-14%")}${pane(COIL, alpha, 2, ";--y:-28%")}</i><small>${escapeHtml(text.coilLevels[index])}</small></span>`).join("")}</div>`,
  lift: () => `<div class="art-lift" role="img" aria-label="${escapeHtml(text.artLabels.lift)}">${Array.from({ length: 6 }, (_, index) =>
    `<span class="lift-cell${index === 2 ? " is-lifted" : ""}">${pane(COMFORT[index % 2], index === 2 ? 0.64 : 0.42, 0)}</span>`).join("")}</div>`
};

/** One card in a floating gallery: a photo or a glass drawing, molded out of the page. */
function floatCard(item, index, first) {
  const inner = item.startsWith("art:")
    ? `<span class="float-art">${ART[item.slice(4)]()}</span>`
    : photoHtml(item, toRoot, { sizes: index === 0 ? "(min-width: 60rem) 34vw, 70vw" : "(min-width: 60rem) 20vw, 42vw", first: first && index === 0, className: "sq" });
  return `<figure class="float-card mold" style="--k:${index}">${inner}</figure>`;
}

const galleryHtml = (items, first) => `<div class="float">
          <i class="float-glass pane sq" aria-hidden="true"></i>
          <div class="float-ring">${items.map((item, index) => floatCard(item, index, first)).join("")}</div>
        </div>`;

/** The words of a screen, each line rising in after the last. */
function wordsHtml(screen, heading, extra = "") {
  const icon = screen.icon ? `${iconHtml(screen.icon, { line: true })}` : "";
  return `<div class="feat-text">
          <p class="eyebrow reveal" style="--i:0">${icon}${escapeHtml(screen.eyebrow)}</p>
          <${heading} class="reveal" style="--i:1">${headlineHtml(screen.headline)}</${heading}>
          <p class="feat-body reveal" style="--i:2">${escapeHtml(screen.body)}</p>${extra}
        </div>`;
}

function screenHtml(screen, index) {
  const heading = index === 0 ? "h1" : "h2";
  const flip = index % 2 === 1 ? " is-flipped" : "";
  const color = `--c:var(--color-${screen.color})`;

  if (screen.id === "zones") {
    return `<section class="feat feat-zones${flip}" id="${screen.id}" style="${color}">
        ${wordsHtml(screen, heading, `
          <ol class="zone-list reveal" style="--i:3">${screen.points.map(point => `<li>${escapeHtml(point)}</li>`).join("")}</ol>`)}
        <div class="feat-art">${zonesArt()}</div>
      </section>`;
  }

  if (screen.id === "section") {
    return `<section class="feat-section" id="${screen.id}" style="${color}">
        <div class="section-stick">
          ${wordsHtml(screen, heading, `
          <ol class="layer-list">${screen.layers.map(([name, note], layer) =>
            `<li style="--l:${3 - layer}"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(note)}</span></li>`).join("")}</ol>`)}
          <div class="feat-art">${sectionArt()}</div>
        </div>
      </section>`;
  }

  if (screen.id === "close") {
    return `<section class="feat feat-close${flip}" id="${screen.id}" style="${color}">
        ${wordsHtml(screen, heading, `
          <div class="feat-actions reveal" style="--i:3">
            <a class="btn" href="${toRoot}fit/">${escapeHtml(text.fitCta)}</a>
            <a class="btn btn-quiet" href="${toRoot}stores/">${iconHtml("pin", { line: true })}${escapeHtml(text.storeCta)}</a>
          </div>`)}
        <div class="feat-photo frame mold reveal" style="--i:1">${photoHtml(screen.photo, toRoot, { sizes: "(min-width: 60rem) 50vw, 100vw", className: "sq" })}</div>
      </section>`;
  }

  return `<section class="feat${flip}${index === 0 ? " feat-open" : ""}" id="${screen.id}" style="${color}">
        ${wordsHtml(screen, heading)}
        ${galleryHtml(screen.gallery, index === 0)}
      </section>`;
}

writePage("inside/index.html", pageHtml({
  madeBy: "build-inside.mjs", toRoot, current: "inside", styles: ["inside"], bodyClass: "inside-page",
  title: text.title, description: text.description,
  firstImage: photoFile(text.screens[0].gallery[0], toRoot, "800"),
  scripts: ["js/shared/clips.js", "js/inside/main.js"],
  schema: { "@context": "https://schema.org", "@type": "WebPage", name: text.title, description: text.description },
  main: `<main class="inside" id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(pages.bedPage.crumbs.home)}</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    ${text.screens.map(screenHtml).join("\n    ")}
  </main>`
}));
