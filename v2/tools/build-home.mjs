/**
 * Writes the homepage (index.html) from data/pages.json ("home").
 * The page opens with the scroll story: pinned scenes that play as you scroll (Elena's question,
 * her side, Nico, his side, the overlap, the bed building layer by layer, the real couple).
 * The product sections follow: the three beds, everyday photos, inside the bed, stores.
 * Movement lives in css/pages/home.css and js/story/main.js; the words in data/pages.json.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, carouselHtml, headlineHtml, escapeHtml, money } from "./page.mjs";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const home = pages.home, toRoot = "./";

const story = home.story, media = name => `${toRoot}media/story/together_bed_story_${name}`;
const h = (level, text) => `<h${level}>${headlineHtml(text)}</h${level}>`;

/** One pane of colored glass. Its place, size and movement are set per scene in css/pages/home.css. */
const glass = (name, color, alpha, extra = "") => `<i class="glass sq ${name}${extra}" style="--c:var(--color-${color});--a:${alpha}"></i>`;
const cutout = (name, file, alt, width, height, first) =>
  `<img class="cutout ${name}" src="${media(file)}.webp" width="${width}" height="${height}" alt="${escapeHtml(alt)}" decoding="async"${first ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const words = (block, level = 2) => `<div class="scene-copy">
          ${h(level, block.headline)}${block.body ? `\n          <p>${escapeHtml(block.body)}</p>` : ""}
        </div>`;
/** A person standing beside their half of the bed while its three zones are dealt in. */
const sideScene = (id, act, block, color, alphas, who, alt, flip) => `<section class="scene scene-side${flip ? " is-flipped" : ""}" id="${id}" data-act="${act}" style="--len:2.4">
      <div class="stage">
        ${glass("wash", color, 0.2)}
        <div class="zone-deal" aria-hidden="true">${alphas.map((alpha, index) => glass(`deal-${index + 1}`, color, alpha)).join("")}</div>
        <div class="cutout person vloop" data-video="${media(who + "-idle")}">
          <img src="${media(who + "-idle-poster")}.webp" width="540" height="960" alt="${escapeHtml(alt)}" loading="lazy" decoding="async">
        </div>
        ${glass("front", color, 0.16)}
        ${words(block)}
      </div>
    </section>`;

const buildSteps = story.build.steps.map((step, index) => `<li data-step="${index}"><h3>${headlineHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></li>`).join("\n            ");

const storyHtml = `<div class="story" id="story" data-acts="${escapeHtml(JSON.stringify(story.acts))}">
    <section class="scene" id="scene-question" data-act="her" style="--len:2">
      <div class="stage">
        ${glass("g1", "rose", 0.5)}${glass("g2", "apricot", 0.42)}${glass("g3", "honey", 0.36)}
        ${cutout("her", "elena-walking-wondering", "Elena walking in, wondering", 773, 1600, true)}
        <div class="bubble">
          ${glass("bubble-glass", "rose", 0.18)}
          <img class="sq" src="${media("elena-thought-nico-and-a-bed")}.webp" width="900" height="900" alt="Her thought: Nico standing next to a bed" decoding="async">
        </div>
        ${glass("front", "apricot", 0.16)}
        ${words(story.question, 1)}
        <p class="scroll-hint" aria-hidden="true">${escapeHtml(story.question.hint)}</p>
      </div>
    </section>
    <section class="scene scene-close" id="scene-her-close" data-act="her" style="--len:1.8">
      <div class="stage">
        ${glass("g1", "rose", 0.5)}${glass("g2", "lilac", 0.36)}
        ${cutout("face", "elena-close-shoulder", "Elena rubbing her shoulder", 1116, 1330)}
        ${words(story.herClose)}
      </div>
    </section>
    ${sideScene("scene-her-side", "her", story.herSide, "rose", [0.3, 0.52, 0.3], "elena", "Elena beside her half of the bed", false)}
    <section class="scene" id="scene-him" data-act="him" style="--len:2">
      <div class="stage">
        ${glass("g1", "apricot", 0.52)}${glass("g2", "honey", 0.4)}
        <div class="bubble">
          ${glass("bubble-glass", "apricot", 0.18)}
          <img class="sq" src="${media("nico-thought-elena-sinking")}.webp" width="900" height="900" alt="His thought: Elena sinking into a very soft bed" loading="lazy" decoding="async">
        </div>
        ${cutout("him", "nico-standing", "Nico, hands in his pockets", 562, 1600)}
        ${words(story.him)}
      </div>
    </section>
    <section class="scene scene-close is-flipped" id="scene-him-close" data-act="him" style="--len:1.8">
      <div class="stage">
        ${glass("g1", "apricot", 0.52)}${glass("g2", "honey", 0.36)}
        ${cutout("face", "nico-close-lower-back", "Nico with a hand on his lower back", 1197, 1334)}
        ${words(story.himClose)}
      </div>
    </section>
    ${sideScene("scene-his-side", "him", story.hisSide, "apricot", [0.4, 0.82, 0.64], "nico", "Nico beside his half of the bed", true)}
    <section class="scene" id="scene-gap" data-act="both" style="--len:1.8">
      <div class="stage">
        ${glass("half-left", "rose", 0.42)}${glass("half-right", "apricot", 0.6)}
        ${cutout("pair", "elena-and-nico-across-the-gap", "Elena and Nico facing each other across a gap", 1600, 669)}
        ${words(story.gap)}
      </div>
    </section>
    <section class="scene" id="scene-overlap" data-act="both" style="--len:2.2">
      <div class="stage">
        <div class="rig" aria-hidden="true">
          <div class="rig-side rig-left">${[0.3, 0.52, 0.3].map(alpha => glass("", "rose", alpha)).join("")}</div>
          <div class="rig-side rig-right">${[0.4, 0.82, 0.64].map(alpha => glass("", "apricot", alpha)).join("")}</div>
        </div>
        ${words(story.overlap)}
      </div>
    </section>
    <section class="scene" id="scene-build" data-act="bed" data-steps="${story.build.steps.length}" style="--len:${story.build.steps.length + 0.5}">
      <div class="stage">
        ${glass("g1", "rose", 0.34)}${glass("g2", "apricot", 0.4)}
        <div class="build-bed" id="bed-stage">
          <img src="${toRoot}img/bed-poster.webp" width="1200" height="900" alt="The together bed" loading="lazy" decoding="async">
          <canvas id="bed-canvas" aria-hidden="true"></canvas>
        </div>
        <div class="scene-copy build-copy">
          ${h(2, story.build.headline)}
          <ol class="build-steps">
            ${buildSteps}
          </ol>
        </div>
      </div>
    </section>
    <section class="scene" id="scene-real" data-act="real" style="--len:3">
      <div class="stage">
        ${glass("g1", "rose", 0.42)}${glass("g2", "apricot", 0.5)}
        <div class="becoming">
          <img class="clay sq" src="${media("elena-and-nico-asleep-overhead")}.webp" width="1120" height="1400" alt="Elena and Nico asleep, each on their own side" loading="lazy" decoding="async">
          ${photoHtml(story.real.photo, toRoot, { sizes: "100vw", className: "real sq" })}
        </div>
        ${words(story.real)}
        <div class="end-tray tray">
          <div class="wrap">
            ${h(2, story.real.endHeadline)}
            <div class="end-side">
              <p>${escapeHtml(story.real.endBody)}</p>
              <div class="btn-row">
                <a class="btn" href="fit/">${escapeHtml(story.real.cta)}</a>
                <a class="btn btn-quiet" href="#beds">${escapeHtml(story.real.second)}</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <div class="story-progress" id="story-progress" aria-hidden="true"><span id="story-act"></span><ol></ol></div>
  </div>`;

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
  madeBy: "build-home.mjs", toRoot, current: "home", styles: ["home"], bodyClass: "story-page", threeD: true,
  title: copy.seo.home.title, description: copy.seo.home.description,
  firstImage: `${media("elena-walking-wondering")}.webp`,
  schema: { "@context": "https://schema.org", "@type": "Organization", name: "together bed", description: copy.seo.home.description },
  scripts: ["js/story/main.js", "js/shared/clips.js", "js/shared/carousel.js"],
  main: `<main id="main">
    ${storyHtml}
    ${bedsSection}
    ${carouselHtml(home.life, toRoot)}
    ${feature(home.inside, "inside/", false)}
    ${feature(home.stores, "stores/", true)}
  </main>`
}));
