/**
 * The one header every page shares, kept to a few words (Patrick, 2026-11-29):
 *   the logo, then "Mattresses" and "Bedding" with the black "Get fitted" button and "Customize your own" beside them,
 *   then the cart and search.
 * On wide screens, Mattresses and Bedding open a mega menu on hover (or focus): links down the left,
 * photo cards with a see-through caption on the right. On phones the departments fold into the
 * Menu button, which drops the same content down as one list.
 * Search opens a panel under the bar and looks through a small index of the site (js/shared/search-index.json,
 * written here at build time). Pages are plain HTML, so the header is stamped into them at build time
 * (search engines see real links). js/shared/menu.js runs the menus and search.
 */
import fs from "node:fs";
import { modelTagHtml } from "../js/shared/model-tag.js";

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
  { id: "protectors", path: "protectors/", icon: "protector" },
  { id: "help", path: "help/", icon: "help" },
  { id: "home", path: "", icon: "play" },
  { id: "account", path: "account/", icon: "account" }
];

const DEPT_ICONS = { mattresses: "sides", bedding: "sheets", shop: "kit", beds: "sides", sheets: "sheets", pillows: "pillow", protectors: "protector", inside: "layers", stores: "store" };
const FEEL_ICONS = { cool: "cover_performance", soft: "plush", classic: "medium", natural: "cover_naturals" };

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = dollars => "$" + Number(dollars).toLocaleString("en-US", { maximumFractionDigits: 2 });
/* Each copy of an icon gets its own gradient ids (h0, h1, ...): the bar and the phone menu stamp the same icons,
   and Safari can drop a gradient whose first copy sits in a hidden menu. Counted afresh for every header. */
let iconCopies = 0;
const icon = name => {
  const copy = `h${(iconCopies++).toString(36)}`;
  return fs.readFileSync(new URL(`img/icons/icon_${name}.svg`, root), "utf8")
    .replace(/\b(id="|url\(#|href="#)(tb\w+)/g, (_, lead, id) => `${lead}${id}-${copy}`)
    .replace("<svg ", '<svg class="icon" aria-hidden="true" focusable="false" ');
};
const pureImg = (path, width) => `${pure.local}${path.split("/").pop().replace(/\.\w+$/, "")}-${width}.webp`;
const lineOf = bed => beds.lines.find(each => each.id === bed.line);

/* What search can find. Written once per build; the search panel fetches it the first time it opens. */
const searchIndex = [
  ...pages.beds.map(bed => { const line = lineOf(bed); return { t: `${line.name}, ${bed.code.toLowerCase()}`, d: bed.tagline, k: `bed mattress ${line.foam} foam ${line.top} top ${line.where} ${money(line.fromPrice)}`, u: `beds/${bed.slug}/`, i: photos[bed.tile].files["800"] }; }),
  ...["sheets", "pillows", "protectors"].flatMap(kind => pure[kind].products.map(product => ({ t: product.name, d: product.line, k: `${kind} purecare ${product.group} ${(product.colors || []).map(([name]) => name).join(" ")} ${(product.fills || []).join(" ")}`, u: `${kind}/${product.h}/`, i: pureImg(product.img[0], 400) }))),
  { t: "Sleep Fit", d: "Answer a few questions about each of you and get your build code.", k: "fitting quiz build your bed customize code", u: "fit/" },
  { t: "Customize your own", d: "Pick your top, your foam, your support and your firmness, and watch the price follow.", k: "customize configurator manual custom build it yourself layers zones blocks foam swap price top", u: "configure/" },
  { t: "Shop all", d: "Beds, sheets, pillows and mattress protectors in one place.", k: "shop all everything products store buy catalog", u: "shop/" },
  { t: "Explore our presets", d: "Twenty-four sleepers and the beds we'd build them, layer by layer.", k: "presets characters body types people examples sleepers builds tour", u: "presets/" },
  { t: "Enter your pattern", d: "See any bed from its nine-character pattern. No sign-in.", k: "pattern code build code bed code lookup look up receipt order see my bed", u: "build/" },
  { t: "Compare the three beds", d: "Hybrid, Performance and Natural side by side.", k: "compare models foam latex memory hybrid top quilted smooth", u: "compare/" },
  { t: "Inside the bed", d: "Every layer, piece by piece: coils, comfort blocks, the solid top, zipper, swap.", k: "inside layers butterfly coil latex foam zipper swap no glue support comfort", u: "inside/" },
  { t: "Stores", d: "Lie on it before you decide.", k: "stores try in store near me showroom", u: "stores/" },
  { t: "Sheets", d: "PureCare sheets for both of you.", k: "sheets purecare bedding", u: "sheets/" },
  { t: "Pillows", d: "A pillow for each side.", k: "pillows purecare", u: "pillows/" },
  { t: "Mattress protectors", d: "A washable layer that keeps your bed fresh.", k: "mattress protector cover waterproof encasement purecare", u: "protectors/" },
  { t: "Cart", d: "What you've added this visit.", k: "cart bag checkout", u: "cart/" },
  { t: "Help", d: "Trial, warranty, delivery and white glove, and answers to common questions.", k: "help support trial return warranty delivery shipping white glove faq questions", u: "help/" },
  { t: "Your trial", d: "Sleep on it, then swap a zone if a side isn't right.", k: "trial return nights swap exchange", u: "help/trial/" },
  { t: "Warranty", d: "What's covered, piece by piece.", k: "warranty guarantee claim broken sag", u: "help/warranty/" },
  { t: "Delivery and white glove", d: "Three labelled boxes, or we build it for you.", k: "delivery shipping boxes white glove setup assembly", u: "help/delivery/" },
  { t: "Questions", d: "Short answers to what people ask most.", k: "faq questions answers privacy", u: "help/faq/" },
  { t: "How to build your bed", d: "About 20 minutes, no tools. The QR code on your box opens it.", k: "how to build assemble assembly setup instructions boxes qr label video", u: "how-to-build/" },
  { t: "About together bed", d: "A bed built for both of you.", k: "about company story mission", u: "about/" },
  { t: "Store associate mode", d: "For our stores: Sleep Fit full screen with your customers.", k: "associate staff store employee tablet demo full screen", u: "associate/" },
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
 * @param current  id of the page being built ("home", "bed-natural", "fit", "inside", "stores", "sheets" ...)
 * @param toRoot   path from that page back to the site root: "./", "../" or "../../"
 */
export function siteHeaderHtml(nav, current, toRoot) {
  iconCopies = 0;
  const here = id => (id === current ? ' aria-current="page"' : "");
  const inDept = ids => ids.some(id => id === current || current.startsWith(`${id}-`)) ? " is-here" : "";

  /* ---------- Mega menus (Patrick, 2026-11-29: organize them, teach as well as drive clicks, photos must read) ----------
     Mattresses: start with Sleep Fit (the one way in), then the three beds as cards that say what is inside
     each (photo on top, words underneath, never over the photo), then a strip of things to learn.
     Bedding: the three kinds with a line each, best sellers on soft tiles so white product shots stand out,
     and a tip that ties bedding back to each side of the bed. */
  const feelOf = line => beds.materials.find(material => material.id === line.foam)?.feel || "";
  const bedCards = pages.beds.map(bed => {
    const line = lineOf(bed), photo = photos[bed.tile];
    return `<a class="mega-bed" href="${toRoot}beds/${bed.slug}/"${here(`bed-${bed.slug}`)}>
              <span class="mega-bed-photo"><img src="${toRoot}${photo.files["800"]}" alt="" loading="lazy" decoding="async" width="600" height="400"></span>
              <span class="mega-bed-text">
                <strong class="mega-bed-name">${escapeHtml(line.name)}</strong>
                <span class="mega-bed-sub">${modelTagHtml(bed.code, bed.line)}</span>
                <span class="mega-bed-layers">${escapeHtml(feelOf(line))}</span>
                <span class="mega-bed-tag">${escapeHtml(bed.tagline)}</span>
                <span class="mega-bed-price num">${escapeHtml(nav.from)} ${money(line.fromPrice)}</span>
                <span class="mega-bed-extra"><span class="pill">${escapeHtml(nav.where[line.where])}</span></span>
              </span>
            </a>`;
  }).join("");
  const quickLinks = links => `<ul class="mega-quick">${links.map(([text, href, iconName, note]) => `<li><a href="${href}">${icon(iconName)}<span><strong>${escapeHtml(text)}</strong>${note ? `<span>${escapeHtml(note)}</span>` : ""}</span></a></li>`).join("")}</ul>`;
  const learnStrip = (links, label = "Learn before you choose") => `<div class="mega-learn"><p class="menu-label">${escapeHtml(label)}</p><ul>${links.map(([text, href, iconName]) => `<li><a href="${href}">${icon(iconName)}<span>${escapeHtml(text)}</span></a></li>`).join("")}</ul></div>`;
  const panel = (id, inner) => `<div class="mega" id="mega-${id}" data-mega>
        <div class="wrap mega-inner">
          ${inner}
        </div>
      </div>`;

  const mattressPanel = panel("mattresses", `<div class="mega-start">
            <p class="menu-label">Start here</p>
            <a class="mega-fit" href="${toRoot}fit/">
              <span class="mega-fit-art" aria-hidden="true"><i class="pane sq"></i><i class="pane sq"></i><i class="pane sq"></i></span>
              <strong>${escapeHtml(nav.fitTitle)}</strong>
              <span>${escapeHtml(nav.fitBody)}</span>
              <span class="btn">Start Sleep Fit</span>
            </a>
            ${quickLinks([[nav.manual, `${toRoot}configure/`, "setup", "Pick your top, foam, support and firmness"], [nav.presets, `${toRoot}presets/`, "body", "24 sleepers and their beds"], [nav.lookup, `${toRoot}build/`, "code", "See any bed from its code"]])}
          </div>
          <div class="mega-main">
            <div class="mega-head"><p class="menu-label">Three beds, one build: pick your foam, each side is built for who sleeps there</p><a class="mega-all" href="${toRoot}shop/?dept=beds">${escapeHtml(nav.allMattresses)} →</a></div>
            <div class="mega-beds">${bedCards}</div>
            ${learnStrip([[nav.compare, `${toRoot}compare/`, "compare"], [nav.inside, `${toRoot}inside/`, "layers"], ["Your trial", `${toRoot}help/trial/`, "trial"], ["Delivery", `${toRoot}help/delivery/`, "truck"], [nav.stores, `${toRoot}stores/`, "store"]])}
          </div>`);

  const kinds = [["sheets", nav.sheets, "sheets", "Cool, soft or recovery fabrics"], ["pillows", nav.pillows, "pillow", "A loft and fill for each of you"], ["protectors", nav.protectors, "protector", "Keeps the cover clean and fresh"]];
  // Bedding works like Mattresses: a feature card and quick links on the left, three photo cards with the
  // facts underneath, then a strip of things worth knowing (Patrick 2026-11-29: "it needs to look all the same").
  const kindName = { sheets: "Sheets", pillows: "Pillows", protectors: "Mattress protector" };
  const productCard = (kind, product) => `<a class="mega-bed is-product" href="${toRoot}${kind}/${product.h}/">
              <span class="mega-bed-photo"><img src="${toRoot}${pureImg(product.img[product.tile || 0], 400)}" alt="" loading="lazy" decoding="async" width="400" height="400"></span>
              <span class="mega-bed-text">
                <strong class="mega-bed-name">${escapeHtml(product.name)}</strong>
                <span class="mega-bed-sub">${escapeHtml(kindName[kind])} by PureCare</span>
                <span class="mega-bed-tag">${escapeHtml(product.line)}</span>
                <span class="mega-bed-price num">${escapeHtml(nav.from)} ${money(product.from)}</span>
                <span class="mega-bed-extra">${product.sizes.map(size => `<span class="pill">${escapeHtml(size)}</span>`).join("")}</span>
              </span>
            </a>`;
  const beddingPanel = panel("bedding", `<div class="mega-start">
            <p class="menu-label">${escapeHtml(nav.shopBedding)}</p>
            <a class="mega-fit" href="${toRoot}shop/">
              <span class="mega-fit-art is-bedding" aria-hidden="true"><i class="pane sq"></i><i class="pane sq"></i><i class="pane sq"></i></span>
              <strong>Bedding for both sides.</strong>
              <span>Sheets, pillows and protectors from PureCare, picked for each of you.</span>
              <span class="btn">Shop bedding</span>
            </a>
            ${quickLinks(kinds.map(([kind, label, iconName, note]) => [label, `${toRoot}${kind}/`, iconName, note]))}
          </div>
          <div class="mega-main">
            <div class="mega-head"><p class="menu-label">Best sellers, one of each</p><a class="mega-all" href="${toRoot}shop/">${escapeHtml(nav.shop)} →</a></div>
            <div class="mega-beds">${productCard("sheets", pure.sheets.products[0])}${productCard("pillows", pure.pillows.products[0])}${productCard("protectors", pure.protectors.products[0])}</div>
            ${learnStrip([["One pillow for each side", `${toRoot}pillows/`, "sides"], ["Sheets that run cool", `${toRoot}sheets/`, "sheets"], ["Keep the cover fresh", `${toRoot}protectors/`, "protector"], [nav.stores, `${toRoot}stores/`, "store"]], "Good to know")}
          </div>`);

  /* Each department is a word (a link to its page) with a caret that opens its mega menu right under
     the bar. Hover opens it too. */
  const dept = (id, label, href, panelHtml = "", ids = [id]) => `<li class="dept${panelHtml ? " has-mega" : ""}${inDept(ids)}">
          <a class="dept-link" href="${href}"${here(id)}>${escapeHtml(label)}</a>${panelHtml ? `<button class="dept-caret" type="button" aria-expanded="false" aria-controls="mega-${id}" aria-label="${escapeHtml(nav.showMenu.replace("{name}", label))}"><svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true" focusable="false"><path d="M1.5 1.75 6 6.25l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
          ${panelHtml}
        </li>`;

  /* Phones: the same content, folded under the Menu button. */
  const phoneBeds = pages.beds.map(bed => {
    const line = lineOf(bed), photo = photos[bed.tile];
    return `<li><a class="menu-bed" href="${toRoot}beds/${bed.slug}/"${here(`bed-${bed.slug}`)}>
            <span class="frame mold"><img class="sq" src="${toRoot}${photo.files["800"]}" width="${photo.width}" height="${photo.height}" alt="" loading="lazy" decoding="async"></span>
            <span class="menu-bed-text">
              <strong>${escapeHtml(line.name)} ${modelTagHtml(bed.code, bed.line)}</strong>
              <span>${escapeHtml(bed.tagline)}</span>
              <span class="menu-bed-meta"><span class="num">${escapeHtml(nav.from)} ${money(line.fromPrice)}</span><span class="pill">${escapeHtml(nav.where[line.where])}</span></span>
            </span>
          </a></li>`;
  }).join("\n          ");
  const exploreLinks = EXPLORE.map(page => `<li><a class="menu-link" href="${toRoot}${page.path}"${here(page.id)}>${icon(page.icon)}<span><strong>${escapeHtml(nav[page.id])}</strong><span>${escapeHtml(nav.notes[page.id])}</span></span></a></li>`).join("\n            ");

  return `<header class="site-header" data-root="${toRoot}">
    <div class="wrap header-bar">
      <a class="logo" href="${toRoot}" aria-label="${escapeHtml(nav.logoLabel)}">
        <svg viewBox="0 0 471.62 120.56" width="153" height="39" role="img" aria-label="together bed"><use href="${toRoot}img/logo.svg#wordmark"></use></svg>
      </a>
      <nav class="depts" aria-label="${escapeHtml(nav.label)}">
        <ul>
        ${dept("mattresses", nav.mattresses, `${toRoot}shop/?dept=beds`, mattressPanel, ["mattresses", "bed", "compare", "presets", "lookup", "configure", "inside", "stores"])}
        ${dept("bedding", nav.bedding, `${toRoot}shop/`, beddingPanel, ["bedding", "sheets", "pillows", "protectors"])}
        <li class="dept-build"><a class="btn btn-small" href="${toRoot}fit/"${here("fit")}>${escapeHtml(nav.build)}</a></li>
        <li class="dept dept-custom"><a class="dept-link" href="${toRoot}configure/"${here("configure")}>${escapeHtml(nav.manual)}</a></li>
        </ul>
      </nav>
      <div class="header-actions">
        <a class="header-signin" href="${toRoot}account/"${here("account")} aria-label="Sign in">${icon("account")}<span>Sign in</span></a>
        <a class="header-icon header-cart" href="${toRoot}cart/"${here("cart")} aria-label="${escapeHtml(nav.cart)}">${icon("cart")}<span class="cart-count" data-cart-count hidden>0</span></a>
        <button class="header-icon search-button" type="button" aria-expanded="false" aria-controls="site-search" aria-label="${escapeHtml(nav.search)}">${icon("search")}</button>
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
