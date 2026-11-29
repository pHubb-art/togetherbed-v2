/**
 * The one header every page shares, built like a store's:
 *   the logo, a row of departments (Beds, Sheets, Pillows, Inside the bed, Stores),
 *   then search, the cart and "Build your bed".
 * On wide screens, Beds, Sheets and Pillows open a mega menu on hover (or focus): links down the left,
 * photo cards with a see-through caption on the right. On phones the departments fold into the
 * Menu button, which drops the same content down as one list.
 * Search opens a panel under the bar and looks through a small index of the site (js/shared/search-index.json,
 * written here at build time). Pages are plain HTML, so the header is stamped into them at build time
 * (search engines see real links). js/shared/menu.js runs the menus and search.
 */
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(`data/${name}.json`, root), "utf8"));
const pages = read("pages"), beds = read("beds"), photos = read("photos"), pure = read("purecare");

const EXPLORE = [
  { id: "presets", path: "presets/", icon: "body" },
  { id: "lookup", path: "build/", icon: "code" },
  { id: "inside", path: "inside/", icon: "layers" },
  { id: "stores", path: "stores/", icon: "pin" },
  { id: "sheets", path: "sheets/", icon: "sheets" },
  { id: "pillows", path: "pillows/", icon: "pillow" },
  { id: "protectors", path: "protectors/", icon: "cover" },
  { id: "home", path: "", icon: "play" }
];

const DEPT_ICONS = { shop: "kit", beds: "sides", sheets: "sheets", pillows: "pillow", protectors: "cover", inside: "layers", stores: "store" };
const FEEL_ICONS = { cool: "cover_performance", soft: "plush", classic: "medium", natural: "cover_naturals" };

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = dollars => "$" + Number(dollars).toLocaleString("en-US", { maximumFractionDigits: 2 });
const icon = name => fs.readFileSync(new URL(`img/icons/icon_${name}.svg`, root), "utf8").replace("<svg ", '<svg class="icon" aria-hidden="true" focusable="false" ');
const pureImg = (path, width) => `${pure.local}${path.split("/").pop().replace(/\.\w+$/, "")}-${width}.webp`;
const lineOf = bed => beds.lines.find(each => each.id === bed.line);

/* What search can find. Written once per build; the search panel fetches it the first time it opens. */
const searchIndex = [
  ...pages.beds.map(bed => { const line = lineOf(bed); return { t: `${line.name} ${bed.code}`, d: bed.tagline, k: `bed mattress ${line.where} ${money(line.fromPrice)}`, u: `beds/${bed.slug}/`, i: photos[bed.tile].files["800"] }; }),
  ...["sheets", "pillows", "protectors"].flatMap(kind => pure[kind].products.map(product => ({ t: product.name, d: product.line, k: `${kind} purecare ${product.group} ${(product.colors || []).map(([name]) => name).join(" ")} ${(product.fills || []).join(" ")}`, u: `${kind}/${product.h}/`, i: pureImg(product.img[0], 400) }))),
  { t: "Sleep Fit", d: "Answer a few questions about each of you and get your build code.", k: "fitting quiz build your bed customize code", u: "fit/" },
  { t: "Build it yourself", d: "Skip the questions and change every layer of our standard bed.", k: "configurator manual custom standard layers zones", u: "configure/" },
  { t: "Shop all", d: "Beds, sheets, pillows and mattress protectors in one place.", k: "shop all everything products store buy catalog", u: "shop/" },
  { t: "Explore our presets", d: "Twenty-four sleepers and the beds we'd build them, layer by layer.", k: "presets characters body types people examples sleepers builds tour", u: "presets/" },
  { t: "Enter your code", d: "See any bed from its six-character code. No sign-in.", k: "code build code bed code lookup look up receipt order see my bed", u: "build/" },
  { t: "Compare the three beds", d: "Fit, Tailored and Bespoke side by side.", k: "compare models layers zones", u: "compare/" },
  { t: "Inside the bed", d: "Every layer, piece by piece: coils, comfort, zipper, swap.", k: "inside layers butterfly coil latex foam zipper swap no glue support comfort", u: "inside/" },
  { t: "Stores", d: "Lie on it before you decide.", k: "stores try in store near me showroom", u: "stores/" },
  { t: "Sheets", d: "PureCare sheets for both of you.", k: "sheets purecare bedding", u: "sheets/" },
  { t: "Pillows", d: "A pillow for each side.", k: "pillows purecare", u: "pillows/" },
  { t: "Mattress protectors", d: "A washable layer that keeps your bed fresh.", k: "mattress protector cover waterproof encasement purecare", u: "protectors/" },
  { t: "Cart", d: "What you've added this visit.", k: "cart bag checkout", u: "cart/" },
  { t: "Sign in", d: "Keep your Sleep Fit and builds. Store staff sign in here too.", k: "sign in log in login account profile staff associate", u: "account/" }
];
fs.writeFileSync(new URL("js/shared/search-index.json", root), JSON.stringify(searchIndex));

/** A photo with the see-through caption laid across its foot. */
const photoCard = ({ href, img, alt = "", title, line, meta = "", current = "" }) => `<a class="mega-card" href="${href}"${current}>
              <span class="mega-photo frame mold"><img class="sq" src="${img}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" width="600" height="600">
                <span class="glass-caption"><strong>${title}</strong><span>${escapeHtml(line)}</span>${meta}</span></span>
            </a>`;

/**
 * @param nav      labels from data/copy.json ("nav")
 * @param current  id of the page being built ("home", "bed-fit", "fit", "inside", "stores", "sheets" ...)
 * @param toRoot   path from that page back to the site root: "./", "../" or "../../"
 */
export function siteHeaderHtml(nav, current, toRoot) {
  const here = id => (id === current ? ' aria-current="page"' : "");
  const inDept = ids => ids.some(id => id === current || current.startsWith(`${id}-`)) ? " is-here" : "";

  const bedCards = pages.beds.map(bed => {
    const line = lineOf(bed), photo = photos[bed.tile];
    return photoCard({ href: `${toRoot}beds/${bed.slug}/`, img: `${toRoot}${photo.files["800"]}`, current: here(`bed-${bed.slug}`),
      title: `${escapeHtml(line.name)} <span class="num">${escapeHtml(bed.code)}</span>`, line: bed.tagline,
      meta: `<span class="glass-meta"><span class="num">${escapeHtml(nav.from)} ${money(line.fromPrice)}</span><span class="pill">${escapeHtml(nav.where[line.where])}</span></span>` });
  });

  const pureCards = kind => pure[kind].products.slice(0, 4).map(product => photoCard({
    href: `${toRoot}${kind}/${product.h}/`, img: `${toRoot}${pureImg(product.img[0], 400)}`, title: escapeHtml(product.name), line: product.line.split(".")[0] + ".",
    meta: `<span class="glass-meta"><span class="num">${escapeHtml(nav.from)} ${money(product.from)}</span></span>` }));

  const side = (label, links) => `<div class="mega-links">
            <p class="menu-label">${escapeHtml(label)}</p>
            <ul>${links.map(([text, href, strong, iconName]) => `<li><a href="${href}"${strong ? ' class="is-all"' : ""}>${iconName ? icon(iconName) : ""}<span>${escapeHtml(text)}</span></a></li>`).join("")}</ul>
          </div>`;

  const panel = (id, sideHtml, cards, extra = "") => `<div class="mega" id="mega-${id}" data-mega>
        <p class="wrap mega-title">${icon(DEPT_ICONS[id])}<span>${escapeHtml(nav[id])}</span></p>
        <div class="wrap mega-grid">
          ${sideHtml}
          <div class="mega-cards mega-cards-${cards.length}">${cards.join("")}</div>
          ${extra}
        </div>
      </div>`;

  const bedsPanel = panel("beds", side(nav.learn, [
    [nav.compare, `${toRoot}compare/`, false, "compare"], [nav.fitTitle, `${toRoot}fit/`, false, "tune"], [nav.manual, `${toRoot}configure/`, false, "setup"], [nav.presets, `${toRoot}presets/`, false, "body"],
    [nav.lookup, `${toRoot}build/`, false, "code"], [nav.inside, `${toRoot}inside/`, false, "layers"], [nav.stores, `${toRoot}stores/`, false, "store"], [nav.shop, `${toRoot}shop/`, true, "kit"]
  ]), bedCards);
  const purePanel = kind => panel(kind, side(nav.shopBy, [
    ...pure[kind].groups.map(([id, label]) => [label, `${toRoot}${kind}/?feel=${id}`, false, FEEL_ICONS[id]]),
    [{ sheets: nav.allSheets, pillows: nav.allPillows, protectors: nav.allProtectors }[kind], `${toRoot}${kind}/`, true, DEPT_ICONS[kind]]
  ]), pureCards(kind));

  /* Each department is an icon (a link to its page) whose name shows as a label on hover or focus.
     The ones with a mega menu add a caret that opens it, titled, right under the bar. Hover opens it too. */
  const dept = (id, label, href, panelHtml = "", ids = [id]) => `<li class="dept${panelHtml ? " has-mega" : ""}${inDept(ids)}">
          <a class="dept-link" href="${href}"${here(id)} aria-label="${escapeHtml(label)}">${icon(DEPT_ICONS[id])}<span class="dept-name" aria-hidden="true">${escapeHtml(label)}</span></a>${panelHtml ? `<button class="dept-caret" type="button" aria-expanded="false" aria-controls="mega-${id}" aria-label="${escapeHtml(nav.showMenu.replace("{name}", label))}"><svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true" focusable="false"><path d="M1.5 1.75 6 6.25l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
          ${panelHtml}
        </li>`;

  /* Phones: the same content, folded under the Menu button. */
  const phoneBeds = pages.beds.map(bed => {
    const line = lineOf(bed), photo = photos[bed.tile];
    return `<li><a class="menu-bed" href="${toRoot}beds/${bed.slug}/"${here(`bed-${bed.slug}`)}>
            <span class="frame mold"><img class="sq" src="${toRoot}${photo.files["800"]}" width="${photo.width}" height="${photo.height}" alt="" loading="lazy" decoding="async"></span>
            <span class="menu-bed-text">
              <strong>${escapeHtml(line.name)} <span class="num">${escapeHtml(bed.code)}</span></strong>
              <span>${escapeHtml(bed.tagline)}</span>
              <span class="menu-bed-meta"><span class="num">${escapeHtml(nav.from)} ${money(line.fromPrice)}</span><span class="pill">${escapeHtml(nav.where[line.where])}</span></span>
            </span>
          </a></li>`;
  }).join("\n          ");
  const exploreLinks = EXPLORE.map(page => `<li><a class="menu-link" href="${toRoot}${page.path}"${here(page.id)}>${icon(page.icon)}<span><strong>${escapeHtml(nav[page.id])}</strong><span>${escapeHtml(nav.notes[page.id])}</span></span></a></li>`).join("\n            ");

  return `<header class="site-header" data-root="${toRoot}">
    <div class="wrap header-bar">
      <a class="logo" href="${toRoot}" aria-label="${escapeHtml(nav.logoLabel)}">
        <svg viewBox="0 0 492.3 120.56" width="160" height="39" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg>
      </a>
      <nav class="depts" aria-label="${escapeHtml(nav.label)}">
        <ul>
        ${dept("shop", nav.shop, `${toRoot}shop/`)}
        ${dept("beds", nav.beds, `${toRoot}compare/`, bedsPanel, ["beds", "bed", "compare", "presets", "lookup", "configure"])}
        ${dept("sheets", nav.sheets, `${toRoot}sheets/`, purePanel("sheets"))}
        ${dept("pillows", nav.pillows, `${toRoot}pillows/`, purePanel("pillows"))}
        ${dept("protectors", nav.protectors, `${toRoot}protectors/`, purePanel("protectors"))}
        ${dept("inside", nav.inside, `${toRoot}inside/`)}
        ${dept("stores", nav.stores, `${toRoot}stores/`)}
        </ul>
      </nav>
      <div class="header-actions">
        <button class="header-icon search-button" type="button" aria-expanded="false" aria-controls="site-search" aria-label="${escapeHtml(nav.search)}">${icon("search")}</button>
        <a class="header-icon header-account" href="${toRoot}account/"${here("account")} aria-label="${escapeHtml(nav.account)}">${icon("account")}</a>
        <a class="header-icon header-cart" href="${toRoot}cart/"${here("cart")} aria-label="${escapeHtml(nav.cart)}">${icon("cart")}<span class="cart-count" data-cart-count hidden>0</span></a>
        <a class="btn btn-small header-build" href="${toRoot}fit/"${here("fit")}>${escapeHtml(nav.build)}</a>
        <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-menu" data-close="${escapeHtml(nav.close)}">${escapeHtml(nav.menu)}</button>
      </div>
    </div>
    <div class="site-search" id="site-search" hidden>
      <div class="wrap">
        <form class="search-form" role="search" action="${toRoot}" data-search>
          <label class="visually-hidden" for="search-input">${escapeHtml(nav.searchLabel)}</label>
          <span class="search-field well">${icon("search")}<input id="search-input" type="search" name="q" autocomplete="off" placeholder="${escapeHtml(nav.searchPlaceholder)}" aria-controls="search-results"></span>
        </form>
        <p class="menu-label" data-search-popular>${escapeHtml(nav.searchPopular)}</p>
        <ul class="search-results" id="search-results" role="list" aria-live="polite" data-search-results></ul>
        <p class="search-empty" data-search-empty hidden>${escapeHtml(nav.searchEmpty)}</p>
      </div>
    </div>
    <nav class="site-menu" id="site-menu" aria-label="${escapeHtml(nav.label)}" hidden>
      <div class="wrap menu-grid">
        <section class="menu-beds" aria-labelledby="menu-beds-label">
          <h2 class="menu-label" id="menu-beds-label">${escapeHtml(nav.bedsLabel)}</h2>
          <ul>
          ${phoneBeds}
          </ul>
          <a class="menu-more" href="${toRoot}configure/"${here("configure")}>${escapeHtml(nav.manual)}</a>
          <a class="menu-more" href="${toRoot}compare/">${escapeHtml(nav.compare)}</a>
          <a class="menu-more" href="${toRoot}shop/">${escapeHtml(nav.shop)}</a>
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
