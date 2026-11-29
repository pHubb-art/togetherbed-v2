/**
 * Writes the homepage (index.html) from data/pages.json ("home").
 * Order on the page: full-frame photo with the headline tray, the story in three clips,
 * the three beds, a row of everyday photos, a look inside the bed, and stores.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, photoFile, clipHtml, carouselHtml, headlineHtml, escapeHtml, money } from "./page.mjs";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const home = pages.home, toRoot = "./";

const hero = `<section class="hero">
      <picture>
        <source media="(min-width: 60rem)" srcset="${photoFile(home.hero.photoWide, toRoot)}">
        ${photoHtml(home.hero.photoPhone, toRoot, { first: true, className: "hero-photo" })}
      </picture>
      <div class="hero-tray tray">
        <div class="wrap">
          <h1>${headlineHtml(home.hero.headline)}</h1>
          <div class="hero-side">
            <p class="lede">${escapeHtml(home.hero.body)}</p>
            <div class="btn-row">
              <a class="btn" href="fit/">${escapeHtml(home.hero.cta)}</a>
              <a class="btn btn-quiet" href="#beds">${escapeHtml(home.hero.second)}</a>
            </div>
          </div>
        </div>
      </div>
    </section>`;

const story = `<section class="story-beats wrap" aria-label="The story">
      <h2>${headlineHtml(home.story.headline)}</h2>
      ${home.story.beats.map(beat => `<div class="beat reveal">
        ${clipHtml(beat.clip, toRoot)}
        <div class="beat-text">
          <h3>${headlineHtml(beat.headline)}</h3>
          <p>${escapeHtml(beat.body)}</p>
        </div>
      </div>`).join("\n      ")}
    </section>`;

const bedTiles = pages.beds.map(bed => {
  const line = beds.lines.find(each => each.id === bed.line);
  return `<li><a class="tile bed-tile" href="beds/${bed.slug}/">
          ${photoHtml(bed.tile, toRoot, { sizes: "(min-width: 60rem) 30vw, 90vw", className: "sq" })}
          <span class="bed-tile-text">
            <strong>${escapeHtml(line.name)}</strong>
            <span>${escapeHtml(bed.tagline)}</span>
            <span class="num">${escapeHtml(pages.bedPage.from)} ${money(line.fromPrice)}</span>
          </span>
        </a></li>`;
}).join("\n        ");

const bedsSection = `<section class="beds-row wrap" id="beds">
      <h2>${headlineHtml(home.beds.headline)}</h2>
      <p class="lede">${escapeHtml(home.beds.body)}</p>
      <ul class="bed-tiles">
        ${bedTiles}
      </ul>
    </section>`;

const feature = (block, href, flip) => `<section class="feature wrap reveal${flip ? " is-flipped" : ""}">
      ${photoHtml(block.photo, toRoot, { sizes: "(min-width: 60rem) 50vw, 100vw", className: "sq" })}
      <div class="feature-text">
        <h2>${headlineHtml(block.headline)}</h2>
        <p>${escapeHtml(block.body)}</p>
        <a class="btn btn-quiet" href="${href}">${escapeHtml(block.cta)}</a>
      </div>
    </section>`;

writePage("index.html", pageHtml({
  madeBy: "build-home.mjs", toRoot, current: "home", styles: ["home"],
  title: copy.seo.home.title, description: copy.seo.home.description,
  firstImage: photoFile(home.hero.photoPhone, toRoot, "800"),
  schema: { "@context": "https://schema.org", "@type": "Organization", name: "together bed", description: copy.seo.home.description },
  scripts: ["js/shared/clips.js", "js/shared/carousel.js"],
  main: `<main id="main">
    ${hero}
    ${story}
    ${bedsSection}
    ${carouselHtml(home.life, toRoot)}
    ${feature(home.inside, "inside/", false)}
    ${feature(home.stores, "stores/", true)}
  </main>`
}));
