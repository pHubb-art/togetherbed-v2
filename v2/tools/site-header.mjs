/**
 * The one header every page shares: the logo, a link to start building a bed,
 * and a Menu button that opens the full-screen menu.
 * Pages are plain HTML, so the header is stamped into them at build time
 * (search engines see real links). js/shared/menu.js opens and closes the menu.
 */
const MENU = [
  { id: "home", path: "" },
  { id: "bed-fit", path: "beds/fit/" },
  { id: "bed-tailored", path: "beds/tailored/" },
  { id: "bed-bespoke", path: "beds/bespoke/" },
  { id: "fit", path: "fit/" },
  { id: "inside", path: "inside/" },
  { id: "stores", path: "stores/" },
  { id: "shop", path: "shop/" }
];

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/**
 * @param nav      labels from data/copy.json ("nav")
 * @param current  id of the page being built (one of the MENU ids)
 * @param toRoot   path from that page back to the site root: "./", "../" or "../../"
 */
export function siteHeaderHtml(nav, current, toRoot) {
  const links = MENU.map(page => {
    const here = page.id === current ? ' aria-current="page"' : "";
    return `        <li><a href="${toRoot}${page.path}"${here}>${escapeHtml(nav[page.id])}</a></li>`;
  }).join("\n");

  return `<header class="site-header">
    <div class="wrap">
      <a class="logo" href="${toRoot}" aria-label="${escapeHtml(nav.logoLabel)}">
        <svg viewBox="0 0 492.3 120.56" width="160" height="39" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg>
      </a>
      <div class="header-actions">
        <a class="header-link" href="${toRoot}fit/">${escapeHtml(nav.build)}</a>
        <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-menu" data-close="${escapeHtml(nav.close)}">${escapeHtml(nav.menu)}</button>
      </div>
    </div>
    <nav class="site-menu" id="site-menu" aria-label="${escapeHtml(nav.label)}" hidden>
      <ul class="wrap">
${links}
      </ul>
    </nav>
    <script type="module" src="${toRoot}js/shared/menu.js"></script>
  </header>`;
}
