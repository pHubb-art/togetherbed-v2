/**
 * The one header every page shares: the logo, a link to start building a bed,
 * and a Menu button that opens the menu.
 * The menu is a "mega menu": the three beds with a photo, name, price and where to buy,
 * the way in to Sleep Fit, and the rest of the site with an icon and a line each.
 * Pages are plain HTML, so the header is stamped into them at build time
 * (search engines see real links). js/shared/menu.js opens and closes the menu.
 */
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(`data/${name}.json`, root), "utf8"));
const pages = read("pages"), beds = read("beds"), photos = read("photos");

const EXPLORE = [
  { id: "inside", path: "inside/", icon: "layers" },
  { id: "stores", path: "stores/", icon: "pin" },
  { id: "sheets", path: "sheets/", icon: "sheets" },
  { id: "pillows", path: "pillows/", icon: "pillow" },
  { id: "home", path: "", icon: "play" }
];

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = dollars => "$" + Number(dollars).toLocaleString("en-US");
const icon = name => fs.readFileSync(new URL(`img/icons/icon_${name}.svg`, root), "utf8").replace("<svg ", '<svg class="icon" aria-hidden="true" focusable="false" ');

/**
 * @param nav      labels from data/copy.json ("nav")
 * @param current  id of the page being built ("home", "bed-fit", "fit", "inside", "stores", "shop" ...)
 * @param toRoot   path from that page back to the site root: "./", "../" or "../../"
 */
export function siteHeaderHtml(nav, current, toRoot) {
  const here = id => (id === current ? ' aria-current="page"' : "");

  const bedLinks = pages.beds.map(bed => {
    const line = beds.lines.find(each => each.id === bed.line);
    const photo = photos[bed.tile];
    return `          <li><a class="menu-bed" href="${toRoot}beds/${bed.slug}/"${here(`bed-${bed.slug}`)}>
            <span class="frame mold"><img class="sq" src="${toRoot}${photo.files["800"]}" width="${photo.width}" height="${photo.height}" alt="" loading="lazy" decoding="async"></span>
            <span class="menu-bed-text">
              <strong>${escapeHtml(line.name)} <span class="num">${escapeHtml(bed.code)}</span></strong>
              <span>${escapeHtml(bed.tagline)}</span>
              <span class="menu-bed-meta"><span class="num">${escapeHtml(nav.from)} ${money(line.fromPrice)}</span><span class="pill">${escapeHtml(nav.where[line.where])}</span></span>
            </span>
          </a></li>`;
  }).join("\n");

  const exploreLinks = EXPLORE.map(page => `          <li><a class="menu-link" href="${toRoot}${page.path}"${here(page.id)}>${icon(page.icon)}<span><strong>${escapeHtml(nav[page.id])}</strong><span>${escapeHtml(nav.notes[page.id])}</span></span></a></li>`).join("\n");

  return `<header class="site-header">
    <div class="wrap">
      <a class="logo" href="${toRoot}" aria-label="${escapeHtml(nav.logoLabel)}">
        <svg viewBox="0 0 492.3 120.56" width="160" height="39" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg>
      </a>
      <div class="header-actions">
        <a class="header-link" href="${toRoot}fit/">${escapeHtml(nav.build)}</a>
        <a class="header-cart" href="${toRoot}cart/"${here("cart")} aria-label="${escapeHtml(nav.cart)}">${icon("cart")}<span class="cart-count" data-cart-count hidden>0</span></a>
        <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-menu" data-close="${escapeHtml(nav.close)}">${escapeHtml(nav.menu)}</button>
      </div>
    </div>
    <nav class="site-menu" id="site-menu" aria-label="${escapeHtml(nav.label)}" hidden>
      <div class="wrap menu-grid">
        <section class="menu-beds" aria-labelledby="menu-beds-label">
          <h2 class="menu-label" id="menu-beds-label">${escapeHtml(nav.bedsLabel)}</h2>
          <ul>
${bedLinks}
          </ul>
          <a class="menu-more" href="${toRoot}compare/">${escapeHtml(nav.compare)}</a>
        </section>
        <div class="menu-side">
          <a class="menu-fit well" href="${toRoot}fit/"${here("fit")}>
            ${icon("tune")}
            <span><strong>${escapeHtml(nav.fitTitle)}</strong><span>${escapeHtml(nav.fitBody)}</span></span>
            <span class="btn btn-small">${escapeHtml(nav.build)}</span>
          </a>
          <section aria-labelledby="menu-explore-label">
            <h2 class="menu-label" id="menu-explore-label">${escapeHtml(nav.exploreLabel)}</h2>
            <ul>
${exploreLinks}
            </ul>
          </section>
        </div>
      </div>
    </nav>
    <script type="module" src="${toRoot}js/shared/menu.js"></script>
  </header>`;
}
