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

/* Glass colors, bottom up (approved color system, 2026-12-02): gray base, coil blocks in three neutral grays,
   comfort blocks in the foam's color. Firmness is the tint (lighter = softer), not how see-through the glass is,
   and no color stands for one side of the bed. */
const BASE = "#E4E2E2", TOP = "#FFFFFF";
const COILS = { medium: "#E4E2E2", firm: "#9F9E9E", xfirm: "#595959" };
const FOAM = { plush: "#F7DBB7", medium: "#E8A875", firm: "#D16F6C" };   // natural latex foam
const pane = (color, alpha, z, extra = "", coil = false) => `<i class="pane sq${coil ? " is-coil" : ""}" style="--c:${color};--cd:${color};--a:${alpha};--z:${z}${extra}"></i>`;

/** The bed in perspective: two sides by three zones, each zone a stack of glass layers. */
function bedArt(layers, label, className = "") {
  const cells = [0, 1, 2].map(zone => [0, 1].map(side =>
    `<span class="bed-cell">${layers.map((layer, z) => pane(layer.color(side, zone), layer.alpha ?? 0.86, z, "", Boolean(layer.coil))).join("")}</span>`
  ).join("")).join("");
  return `<div class="bed3d ${className}" role="img" aria-label="${escapeHtml(label)}"><div class="bed-plane" style="--cols:2">${cells}</div></div>`;
}

/* Feel by side and zone (shoulders, hips, legs): one side softer on top, the other firmer all through */
const COMFORT_FEEL = [["plush", "plush", "medium"], ["medium", "firm", "firm"]];
const COIL_FEEL = [["medium", "firm", "medium"], ["firm", "xfirm", "firm"]];
const coilLayer = { coil: true, color: (side, zone) => COILS[COIL_FEEL[side][zone]] };
const comfortLayer = { color: (side, zone) => FOAM[COMFORT_FEEL[side][zone]] };
const zonesArt = () => bedArt([coilLayer, comfortLayer], text.artLabels.zones, "art-zones");

const sectionArt = () => bedArt([
  { color: () => BASE, alpha: 0.7 },
  coilLayer,
  comfortLayer,
  { color: () => TOP, alpha: 0.02 }
], text.artLabels.section, "art-section");

/** Small glass drawings that sit in a gallery like a photo */
const ART = {
  coils: () => `<div class="art-coils" role="img" aria-label="${escapeHtml(text.artLabels.coils)}">${["medium", "firm", "xfirm"].map((feel, index) =>
    `<span class="coil"><i class="coil-block">${pane(COILS[feel], 0.86, 0, "", true)}${pane(COILS[feel], 0.86, 1, ";--y:-14%", true)}${pane(COILS[feel], 0.86, 2, ";--y:-28%", true)}</i><small>${escapeHtml(text.coilLevels[index])}</small></span>`).join("")}</div>`,
  lift: () => `<div class="art-lift" role="img" aria-label="${escapeHtml(text.artLabels.lift)}">${Array.from({ length: 6 }, (_, index) =>
    `<span class="lift-cell${index === 2 ? " is-lifted" : ""}">${pane(index === 2 ? FOAM.firm : FOAM.medium, 0.86, 0)}</span>`).join("")}</div>`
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
    ${text.screens.map(screenHtml).join("\n    ")}
  </main>`
}));
