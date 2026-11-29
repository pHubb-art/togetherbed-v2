/**
 * Writes one product page per bed (beds/<name>/index.html) from data/pages.json ("beds", "bedPage")
 * and the prices and sizes in data/beds.json.
 * A bed page looks like any product page, with one difference: the main button is
 * "Build your bed", which opens the fitting, instead of "Add to cart".
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, carouselHtml, headlineHtml, escapeHtml, money } from "./page.mjs";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const text = pages.bedPage, toRoot = "../../";
const COVERS = ["performance", "naturals"];

/** One row of two or three choices, for example the sizes. The first is chosen to start. */
function pickerHtml(name, legend, options) {
  const choices = options.map(([value, label, extra], index) =>
    `<label class="seg"><input type="radio" name="${name}" value="${escapeHtml(value)}"${extra || ""}${index === 0 ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("");
  return `<fieldset class="seg-group"><legend>${escapeHtml(legend)}</legend><div class="seg-row" style="--seg-count:${options.length}">${choices}</div></fieldset>`;
}

for (const bed of pages.beds) {
  const line = beds.lines.find(each => each.id === bed.line);
  const first = bed.gallery.performance[0];

  const gallery = COVERS.map(cover => bed.gallery[cover].map((key, index, list) =>
    `<li data-cover="${cover}"${index === 0 || (index === list.length - 1 && list.length % 2 === 0) ? ' class="is-wide"' : ""}${cover === COVERS[0] ? "" : " hidden"}>${photoHtml(key, toRoot, { sizes: "(min-width: 60rem) 30vw, 88vw", first: cover === COVERS[0] && index === 0, className: "sq" })}</li>`).join("\n        ")).join("\n        ");

  const buyBox = `<section class="buy" aria-label="${escapeHtml(line.name)}">
        <p class="pill">${escapeHtml(text.where[line.where])}</p>
        <p class="buy-overline">${escapeHtml(text.overline)} <span class="num">${escapeHtml(bed.code)}</span></p>
        <h1>${headlineHtml(bed.headline)}</h1>
        <p class="buy-price num">${escapeHtml(text.from)} <strong id="bed-price" data-base="${line.fromPrice}">${money(line.fromPrice)}</strong> <small>${escapeHtml(text.placeholder)}</small></p>
        <p class="lede">${escapeHtml(bed.blurb)}</p>
        <form class="buy-form" id="buy-form" action="${toRoot}fit/" method="get">
          <input type="hidden" name="bed" value="${bed.slug}">
          ${pickerHtml("cover", text.cover, COVERS.map(cover => [cover, text.covers[cover]]))}
          ${pickerHtml("size", text.size, beds.sizes.map(size => [size.id, size.label, ` data-add="${size.priceAdd}"`]))}
          <button class="btn" type="submit">${escapeHtml(text.cta)}</button>
        </form>
        <p class="buy-why">${escapeHtml(text.why)}</p>
        <a class="btn btn-quiet" href="${toRoot}stores/">${escapeHtml(text.store)}</a>
      </section>`;

  const choose = `<section class="choose wrap">
      <h2>${headlineHtml(text.chooseHeadline)}</h2>
      <ol class="choose-list">
        ${bed.choose.map(([title, body]) => `<li><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p></li>`).join("\n        ")}
      </ol>
    </section>`;

  const others = pages.beds.filter(other => other.slug !== bed.slug).map(other => {
    const otherLine = beds.lines.find(each => each.id === other.line);
    return `<li><a class="tile bed-tile" href="../${other.slug}/">
          ${photoHtml(other.tile, toRoot, { sizes: "(min-width: 60rem) 30vw, 90vw", className: "sq" })}
          <span class="bed-tile-text"><strong>${escapeHtml(otherLine.name)}</strong><span>${escapeHtml(other.tagline)}</span><span class="num">${escapeHtml(text.from)} ${money(otherLine.fromPrice)}</span></span>
        </a></li>`;
  }).join("\n        ");

  writePage(`beds/${bed.slug}/index.html`, pageHtml({
    madeBy: "build-beds.mjs", toRoot, current: `bed-${bed.slug}`, styles: ["product"], ogType: "product",
    title: `${line.name} | together bed`, description: bed.blurb,
    firstImage: photoFile(first, toRoot, "800"),
    schema: { "@context": "https://schema.org", "@type": "Product", name: `together bed ${line.name}`, description: bed.blurb, brand: { "@type": "Brand", name: "together bed" } },
    scripts: ["js/product/main.js", "js/shared/carousel.js"],
    main: `<main id="main">
    <div class="product wrap">
      <ul class="gallery" id="gallery" tabindex="0" aria-label="Photos of the bed">
        ${gallery}
      </ul>
      ${buyBox}
    </div>
    ${choose}
    ${carouselHtml(text.craft, toRoot)}
    ${carouselHtml(text.life, toRoot)}
    <section class="beds-row wrap">
      <h2>${headlineHtml(text.others)}</h2>
      <ul class="bed-tiles">
        ${others}
      </ul>
    </section>
  </main>`
  }));
}
