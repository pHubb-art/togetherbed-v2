/**
 * Writes the homepage (index.html) from data/pages.json ("home").
 * The page opens with the scroll story. One stage stays pinned to the screen and the scenes
 * dissolve into each other as you scroll: Elena's question, her side built in glass, Nico, his side,
 * the two halves overlapping, the real bed building layer by layer, and the real couple.
 * The characters are the rendered clips, played as they are (no cut-outs).
 * The product sections follow: the three beds, everyday photos, inside the bed, stores.
 * Movement lives in css/pages/home.css and js/story/main.js; the words in data/pages.json.
 *   npm run build
 */
import { pageHtml, writePage, readData, photoHtml, carouselHtml, headlineHtml, escapeHtml, money } from "./page.mjs";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const home = pages.home, toRoot = "./";

const story = home.story, media = name => `${toRoot}media/story/together_bed_story_clip_${name}`;
const h = (level, text) => `<h${level}>${headlineHtml(text)}</h${level}>`;
const CLIP_SIZES = { "elena-walking": [540, 960], "nico-noticing": [720, 960], "elena-and-nico-in-bed": [720, 960], "elena-and-nico-across-the-gap": [1600, 686], "elena-and-nico-together": [1280, 720] };

/**
 * One clip of the story. It plays while its scene is on screen (js/story/main.js).
 * "once" clips play through one time and hold their last frame; the others loop.
 */
function clipHtml(block, { once = false, first = false, inside = "" } = {}) {
  const [width, height] = CLIP_SIZES[block.clip] || [1120, 840];
  return `<div class="clip-box" style="--ar:${(width / height).toFixed(4)}">
          <video muted playsinline preload="${first ? "auto" : "none"}" ${once ? "data-once" : "loop"} width="${width}" height="${height}" poster="${media(block.clip)}.webp" aria-label="${escapeHtml(block.alt)}"><source src="${media(block.clip)}.mp4" type="video/mp4"></video>${inside}
        </div>`;
}

/** A block of words. "from" and "to" (0 to 1) say during which part of the scene it shows. */
const words = (block, { level = 2, from = 0, to = 1, name = "" } = {}) => `<div class="scene-copy${name ? ` ${name}` : ""}" data-from="${from}" data-to="${to}">
          ${h(level, block.headline)}${block.body ? `\n          <p>${escapeHtml(block.body)}</p>` : ""}
        </div>`;

/* ---------- Glass ----------
   A zone of the bed is a small pile of three glass panes: support, comfort and top.
   They sit off-center on purpose, so the layers underneath show at the edges.
   Each pane drops in on its own as you scroll (its number is --n; the script turns scroll into --k). */
const LAYER_COLORS = story.layers.colors;
const SCATTER = [[-9, 7, -6, 0.96], [8, -6, 4.5, 0.9], [-3, -10, -2.5, 1.02], [10, 5, 7, 0.92], [-8, -4, -5, 1], [5, 9, 3, 0.88], [-6, 6, 5.5, 0.98], [9, -8, -7, 0.94], [-10, -5, 2, 0.9]];
function zonesHtml(who, color, { dealt = true } = {}) {
  const fullness = story.layers[who];
  const zones = [0, 1, 2].map(zone => {
    const panes = [0, 1, 2].map(layer => {
      const [x, y, turn, size] = SCATTER[(zone * 3 + layer + (who === "him" ? 4 : 0)) % SCATTER.length];
      const paneColor = LAYER_COLORS[layer] === "SLEEPER" ? color : LAYER_COLORS[layer];
      return `<i class="pane sq" style="--c:var(--color-${paneColor});--a:${fullness[layer][zone]};--x:${x}%;--y:${y}%;--turn:${turn}deg;--size:${(size * [1.04, 0.94, 0.84][layer]).toFixed(3)};--n:${layer * 3 + zone}"></i>`;
    }).join("");
    return `<div class="zone">${panes}</div>`;
  }).join("");
  return `<div class="zones zones-${who}${dealt ? " is-dealt" : ""}" aria-hidden="true">${zones}</div>`;
}
const glass = (name, color, alpha) => `<i class="glass sq ${name}" style="--c:var(--color-${color});--a:${alpha}"></i>`;

const scene = (id, act, length, block, inner, extra = "") => `<section class="scene${extra}" id="scene-${id}" data-act="${act}" data-len="${length}" style="--ground:${block.ground || "var(--bg)"}">
        ${inner}
      </section>`;

const buildSteps = story.build.steps.map((step, index) => `<li data-step="${index}"><h3>${headlineHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></li>`).join("\n            ");

const storyHtml = `<div class="story" id="story" data-acts="${escapeHtml(JSON.stringify(story.acts))}">
    <div class="story-stage">
      ${scene("question", "her", 1.2, story.question, `${glass("g1", "rose", 0.4)}${glass("g2", "apricot", 0.34)}
        ${clipHtml(story.question, { first: true })}
        ${words(story.question, { level: 1 })}
        <p class="scroll-hint" aria-hidden="true">${escapeHtml(story.question.hint)}</p>`)}
      ${scene("her-close", "her", 1.2, story.herClose, `${glass("g1", "rose", 0.3)}
        ${clipHtml(story.herClose, { once: true })}
        ${words(story.herClose)}`)}
      ${scene("her-side", "her", 2.4, story.herSide, `${clipHtml(story.herSide, { inside: zonesHtml("her", "rose", { dealt: false }) })}
        ${words(story.herSide)}`, " scene-side")}
      ${scene("him", "him", 1.2, story.him, `${glass("g1", "apricot", 0.4)}${glass("g2", "honey", 0.34)}
        ${clipHtml(story.him)}
        ${words(story.him)}`)}
      ${scene("him-close", "him", 1.2, story.himClose, `${glass("g1", "apricot", 0.3)}
        ${clipHtml(story.himClose, { once: true })}
        ${words(story.himClose)}`, " is-flipped")}
      ${scene("his-side", "him", 2.4, story.hisSide, `${clipHtml(story.hisSide, { inside: zonesHtml("him", "apricot", { dealt: false }) })}
        ${words(story.hisSide)}`, " scene-side is-flipped")}
      ${scene("gap", "both", 3, story.gap, `${clipHtml(story.gap, { inside: `<div class="rig" aria-hidden="true">${zonesHtml("her", "rose")}${zonesHtml("him", "apricot")}</div>` })}
        ${words(story.gap, { to: 0.42 })}
        ${words(story.overlap, { from: 0.56 })}`)}
      ${scene("build", "bed", story.build.steps.length - 0.5, {}, `${glass("g1", "rose", 0.3)}${glass("g2", "apricot", 0.36)}
        <div class="build-bed" id="bed-stage">
          <img src="${toRoot}img/bed-poster.webp" width="1200" height="900" alt="The together bed" loading="lazy" decoding="async">
          <canvas id="bed-canvas" aria-hidden="true"></canvas>
        </div>
        <div class="scene-copy build-copy">
          <p class="build-lead">${escapeHtml(story.build.headline.replace(/\*/g, ""))}</p>
          <ol class="build-steps">
            ${buildSteps}
          </ol>
        </div>`)}
      ${scene("together", "both", 1.2, story.together, `${clipHtml(story.together, { once: true })}
        ${words(story.together)}`)}
      ${scene("real", "real", 2.6, story.real, `${clipHtml(story.real)}
        ${words(story.real, { to: 0.3 })}
        ${photoHtml(story.real.photo, toRoot, { sizes: "100vw", className: "real-photo" })}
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
        </div>`)}
      <div class="story-progress" id="story-progress" aria-hidden="true"><span id="story-act"></span><ol></ol></div>
    </div>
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
  firstImage: `${media("elena-walking")}.webp`,
  schema: { "@context": "https://schema.org", "@type": "Organization", name: "together bed", description: copy.seo.home.description },
  scripts: ["js/story/main.js", "js/shared/liquid.js", "js/shared/clips.js", "js/shared/carousel.js"],
  main: `<main id="main">
    ${storyHtml}
    ${bedsSection}
    ${carouselHtml(home.life, toRoot)}
    ${feature(home.inside, "inside/", false)}
    ${feature(home.stores, "stores/", true)}
  </main>`
}));
