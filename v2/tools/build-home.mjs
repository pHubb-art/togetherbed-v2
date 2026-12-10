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
import { cubeSlabsHtml } from "../js/shared/cube-bed.js";
import { pageHtml, writePage, readData, photoHtml, photoFile, carouselHtml, headlineHtml, escapeHtml, money, iconHtml } from "./page.mjs";

const copy = readData("copy"), pages = readData("pages"), beds = readData("beds");
const home = pages.home, toRoot = "./";

const story = home.story, media = name => `${toRoot}media/story/together_bed_story_clip_${name}`;
const h = (level, text) => `<h${level}>${headlineHtml(text)}</h${level}>`;
const CLIP_SIZES = { "elena-walking": [540, 960], "nico-noticing": [720, 960], "elena-and-nico-in-bed": [720, 960], "elena-and-nico-across-the-gap": [1600, 686], "elena-and-nico-together": [1120, 806], "elena-sets-her-side": [1280, 720], "nico-sets-his-side": [1280, 720] };

/**
 * One clip of the story. The clip is never shown as a video box: js/story/main.js paints its
 * frames onto the scene's own canvas (the "film"), edge to edge. It plays once at normal speed
 * when its section arrives and holds its last frame. Each clip comes twice: a light one for phones and
 * a sharp one (-hd, upscaled in Topaz, about 1440 tall) for big screens; js/story/main.js picks.
 * The clip-box only says where the picture sits on the screen and how big it is (css/pages/home.css).
 */
function clipHtml(block, { first = false, inside = "" } = {}) {
  const [width, height] = CLIP_SIZES[block.clip] || [1120, 840];
  // A cut-out clip: the person alone, drawn with real transparency onto the scene's ground (js/story/cutout.js)
  if (block.cutout) return `<div class="clip-box is-cutout" style="--ar:${(width / height).toFixed(4)};background-image:url('${media(block.clip)}.webp')" role="img" aria-label="${escapeHtml(block.alt)}">
          <canvas class="cutout" aria-hidden="true"></canvas>
          <video muted playsinline preload="none" data-once${block.rate ? ` data-rate="${block.rate}"` : ""} data-poster="${media(block.clip)}.webp" data-hd="${media(block.clip)}-hd.mp4" aria-hidden="true" tabindex="-1"><source src="${media(block.clip)}.mp4" type="video/mp4"></video>${inside}
        </div>`;
  return `<canvas class="film" aria-hidden="true"></canvas>
        <div class="clip-box" style="--ar:${(width / height).toFixed(4)};background-image:url('${media(block.clip)}.webp')" role="img" aria-label="${escapeHtml(block.alt)}">
          <video muted playsinline preload="none" data-once${block.rate ? ` data-rate="${block.rate}"` : ""} poster="${media(block.clip)}.webp" data-poster="${media(block.clip)}.webp" data-hd="${media(block.clip)}-hd.mp4" aria-hidden="true" tabindex="-1"><source src="${media(block.clip)}.mp4" type="video/mp4"></video>${inside}
        </div>`;
}

/** The ending: the clay couple's last frame turns into real people, then the real bed, in exactly the same
    framing (Patrick, 2026-11-30). Two stills laid over the clip, faded in by js/story/main.js once it ends. */
const realStages = () => story.real.stages.map((still, index) =>
  `<img class="real-stage real-stage-${index + 1}" src="${toRoot}media/story/${still.file}" width="1080" height="1440" alt="${escapeHtml(still.alt)}" loading="lazy" decoding="async">`).join("");

/** A block of words. "from" and "to" (0 to 1) say during which part of the scene it shows. */
const words = (block, { level = 2, from = 0, to = 1, name = "" } = {}) => `<div class="scene-copy${name ? ` ${name}` : ""}" data-from="${from}" data-to="${to}">
          ${h(level, block.headline)}${block.body ? `\n          <p>${escapeHtml(block.body)}</p>` : ""}
        </div>`;

/**
 * One side of the bed built in the page beside its sleeper (Patrick, 2026-11-30): as they slide the
 * controls on the glass in their clip, the blocks land one by one, bottom up. True to size: a side is
 * 30 inches wide and 80 long, three zones of 30 by 27, each zone its own near-square block. Bottom up: the
 * gray base, three coil blocks, three comfort blocks (js/shared/cube-bed.js). These are the two layers a
 * sleeper chooses, so the one-piece top is not here: it arrives in the build scene. 1 inch = 0.85cqi.
 * This is where the story says "a bed for each part of your body" (Patrick, 2026-12-02): as each comfort
 * block lands, its line lights up beside the bed: her shoulders, her hips, her feet.
 * While the camera is close it builds block by block on its own small frame, clear of the film; data-build
 * holds the clip second each block lands and, last, when the wide shot arrives: then the frame falls away,
 * the side rises big into the space where they look, and their build is named (js/story/main.js buildFrom).
 */
const FRONT_AT = 4.6;   // the camera has come round to the front
const INCH = 0.85;   // cqi per inch
/* Their builds come from the Sleep Fit body types (data/fit-presets.json): Elena is body 03 sleeping on her side,
   Nico is body 08 sleeping on his back. Each zone is [comfort, support]. Coils are gray, darker when firmer;
   comfort blocks take their foam's color (data/pages.json herSide.foam, hisSide.foam), fuller when firmer,
   so his side reads as a different construction from hers at a glance. */
const fitBodies = readData("fit-presets").bodies;
const SLEEPERS = { her: { body: 3, position: "side" }, him: { body: 8, position: "back" } };
function sleeperSide(who) {
  const levels = fitBodies.find(body => body.id === SLEEPERS[who].body).levels[SLEEPERS[who].position];
  return { support: levels.map(zone => zone[1]), comfort: levels.map(zone => zone[0]) };
}
// One block lands at a time, bottom up: the base, then the coil blocks and the comfort blocks, head to foot.
const BLOCKS = 7, FIRST_COMFORT = 4;
const BLOCK_TIMES = Array.from({ length: BLOCKS }, (_, index) => (0.8 + index * 1.17).toFixed(2)).concat("9.0").join(",");
const FOAM_OF = { her: story.herSide.foam, him: story.hisSide.foam };
const sideSlabs = (who, blocks = true) => cubeSlabsHtml(sleeperSide(who), { foam: FOAM_OF[who], blocks });
/** "Her shoulders: Plush" and so on: one line per zone, lit as that zone's comfort block lands. */
const picksHtml = block => `<ol class="side-picks" data-first="${FIRST_COMFORT}">${block.zones.map((zone, index) =>
  `<li style="--i:${index}"><b>${escapeHtml(zone)}</b><span>${escapeHtml(block.picks[index])}</span></li>`).join("")}</ol>`;
function sideBedHtml(who) {
  const tag = story.layers.tags[who];
  return `<div class="side3d cube3d side3d-${who}${who === "him" ? " is-mirrored" : ""}" aria-hidden="true" data-build="${BLOCK_TIMES}" data-front="${FRONT_AT}" style="--in:${INCH}cqi"><i class="side-frame mold"></i><div class="block-rig">${sideSlabs(who)}</div><p class="side-tag"><b>${escapeHtml(tag.title)}</b><span>${escapeHtml(tag.body)}</span></p></div>
        <p class="look-tag look-tag-${who}" aria-hidden="true"><b>${escapeHtml(tag.title)}</b><span>${escapeHtml(tag.body)}</span></p>`;
}
/** Two people, two kinds of comfort (the gap scene): their two cube sides are there from the start, a little apart, each
    named in a glass tag above it; with "One bed, built for both" they slide together and line up. */
const queenHtml = () => `<div class="cube3d queen3d" aria-hidden="true"><div class="block-rig"><div class="queen-half queen-her">${sideSlabs("her", false)}</div><div class="queen-half queen-him">${sideSlabs("him", false)}</div></div><p class="queen-names"><span class="queen-name queen-name-her">${escapeHtml(story.layers.tags.her.name)}</span><span class="queen-name queen-name-him">${escapeHtml(story.layers.tags.him.name)}</span></p><p class="queen-people"><span class="gap-part gap-part-her" style="background-image:url('${media(story.gap.clip)}.webp')"><canvas></canvas></span><span class="gap-part gap-part-him" style="background-image:url('${media(story.gap.clip)}.webp')"><canvas></canvas></span></p></div>`;
/** Callouts: a colored dot for each layer (or side) and what it does. They drop in under the words. */
const calloutsHtml = (items, colors) => `<ol class="callouts">${items.map(([name, text], index) =>
  `<li style="--i:${index}"><i class="dot" style="--c:var(--color-${colors[index]})"></i><span><b>${escapeHtml(name)}</b> ${escapeHtml(text)}</span></li>`).join("")}</ol>`;
const words2 = (block, callouts, options = {}) => words(block, options).replace(/\n        <\/div>$/, `\n          ${callouts}\n        </div>`);

/* Colour shapes behind the people, from the early scroll test (Patrick 2026-12-02): big soft squircles in the
   palette, near square, that slide in from the edges when the scene starts. They sit behind the person, never on them.
   Each is [color, alpha, class]: the class places it (css/pages/home.css, "Colour shapes"). */
const shapes = (...list) => `<div class="shapes" aria-hidden="true">${list.map(([color, alpha, name]) =>
  `<i class="shape ${name}" style="--c:var(--color-${color});--a:${alpha}"></i>`).join("")}</div>`;
/* Her thought, in a frosted squircle beside her head: three small squircles rise from her head into it, one
   after another, then the thought opens (Patrick 2026-12-02). Inside: Nico beside a bed */
const thought = block => `<div class="thought"><i class="thought-glass"></i><img src="${toRoot}media/story/${block.thought.file}" width="900" height="900" alt="${escapeHtml(block.thought.alt)}" decoding="async"><i class="thought-dot d1"></i><i class="thought-dot d2"></i><i class="thought-dot d3"></i></div>`;
const glass = (name, color, alpha) => `<i class="glass sq ${name}" style="--c:var(--color-${color});--a:${alpha}"></i>`;

// "enter" is how a scene arrives: "cut" like a film cut, or "sheet", sliding up over the scene before it
const scene = (id, act, length, block, inner, extra = "", enter = "cut") => `<section class="scene${extra}" id="scene-${id}" data-act="${act}" data-len="${length}" data-enter="${enter}" style="--ground:${block.ground || "var(--bg)"}">
        ${inner}
      </section>`;

const buildSteps = story.build.steps.map((step, index) => `<li data-step="${index}"><h3>${headlineHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></li>`).join("\n            ");

/* ---------- The landing (Patrick, 2026-11-30, option B): the promise straight on the linen, the photo in a big raised
   squircle, three see-through panes (Apricot, Orchid, Sky) crossing behind it. The story starts right under it. ---------- */
const hero = home.hero;
const heroHtml = `<section class="hero">
    <i class="hero-glass hero-glass-1" aria-hidden="true"></i><i class="hero-glass hero-glass-2" aria-hidden="true"></i><i class="hero-glass hero-glass-3" aria-hidden="true"></i>
    <picture class="hero-frame">
      <source media="(min-width: 60rem)" srcset="${photoFile(hero.photoWide, toRoot, "1600")}">
      ${photoHtml(hero.photoPhone, toRoot, { sizes: "100vw", first: true, className: "hero-photo" })}
    </picture>
    <div class="hero-text">
      <div class="wrap">
        <h1>${headlineHtml(hero.headline)}</h1>
        <p class="lede">${escapeHtml(hero.body)}</p>
        <div class="btn-row">
          <a class="btn" href="fit/">${escapeHtml(hero.cta)}</a>
          <a class="btn btn-quiet" href="#beds">${escapeHtml(hero.second)}</a>
        </div>
        <ul class="hero-points">
          ${hero.points.map(([icon, label]) => `<li>${iconHtml(icon)}<span>${escapeHtml(label)}</span></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
  </section>`;

const storyHtml = `<div class="story" id="story" data-acts="${escapeHtml(JSON.stringify(story.acts))}">
    <div class="story-stage">
      ${scene("question", "her", 1, story.question, `${shapes(["sky", 0.46, "big"], ["apricot", 0.4, "low"], ["orchid", 0.36, "small"])}
        ${clipHtml(story.question, { first: true })}
        ${thought(story.question)}
        ${words(story.question)}`)}
      ${scene("her-close", "her", 1, story.herClose, `${shapes(["sky", 0.44, "big"], ["orchid", 0.34, "small"])}
        ${clipHtml(story.herClose)}
        ${words(story.herClose)}`)}
      ${scene("her-side", "her", 1, story.herSide, `${shapes(["sky", 0.4, "big"], ["orchid", 0.3, "small"])}
        ${clipHtml(story.herSide)}
        ${sideBedHtml("her")}
        ${words2(story.herSide, picksHtml(story.herSide))}`, " scene-side scene-orbit is-boxed")}
      ${scene("him", "him", 1, story.him, `${shapes(["apricot", 0.5, "big"], ["sky", 0.38, "low"], ["orchid", 0.3, "small"])}
        ${clipHtml(story.him)}
        ${words(story.him)}`, "", "sheet")}
      ${scene("him-close", "him", 1, story.himClose, `${shapes(["apricot", 0.5, "big"], ["orchid", 0.34, "small"])}
        ${clipHtml(story.himClose)}
        ${words(story.himClose)}`, " is-flipped")}
      ${scene("his-side", "him", 1, story.hisSide, `${shapes(["apricot", 0.42, "big"], ["orchid", 0.32, "small"])}
        ${clipHtml(story.hisSide)}
        ${sideBedHtml("him")}
        ${words2(story.hisSide, picksHtml(story.hisSide))}`, " scene-side scene-orbit is-flipped is-boxed")}
      ${scene("gap", "both", 2, story.gap, `${shapes(["sky", 0.44, "her"], ["apricot", 0.5, "his"])}
        ${clipHtml(story.gap)}
        ${queenHtml()}
        ${words(story.gap, { to: 0.42 })}
        ${words2(story.overlap, calloutsHtml(story.overlap.callouts, [story.herSide.foam, story.hisSide.foam]), { from: 0.56 })}`, "", "sheet")}
      ${scene("build", "bed", story.build.steps.length - 0.5, {}, `${shapes(["apricot", 0.38, "big"], ["orchid", 0.32, "small"], ["sky", 0.32, "low"])}
        <div class="build-bed" id="bed-stage">
          <img src="${toRoot}img/bed-poster.webp" width="1200" height="900" alt="The together bed" loading="lazy" decoding="async">
          <canvas id="bed-canvas" aria-hidden="true"></canvas>
        </div>
        <div class="scene-copy build-copy">
          <p class="build-lead">${escapeHtml(story.build.headline.replace(/\*/g, ""))}</p>
          <ol class="build-steps">
            ${buildSteps}
          </ol>
        </div>`, "", "sheet")}
      ${scene("together", "both", 1, story.together, `${shapes(["sky", 0.44, "her"], ["apricot", 0.5, "his"])}
        ${clipHtml(story.together)}
        ${words(story.together)}`, "", "sheet")}
      ${scene("real", "real", 2, story.real, `${clipHtml(story.real, { inside: realStages() })}
        ${words(story.real, { to: 0.2 })}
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
      <div class="story-controls sq" role="group" aria-label="${escapeHtml(story.controls.label)}">
        <button class="menu-button" type="button" data-story="back" aria-label="${escapeHtml(story.controls.back)}">&larr;</button>
        <button class="menu-button story-play" type="button" data-story="play" aria-pressed="false" data-play="${escapeHtml(story.controls.play)}" data-pause="${escapeHtml(story.controls.pause)}">${escapeHtml(story.controls.play)}</button>
        <button class="menu-button" type="button" data-story="next" aria-label="${escapeHtml(story.controls.next)}">&rarr;</button>
        <p class="story-hint" data-scroll="${escapeHtml(story.controls.hintScroll)}" data-swipe="${escapeHtml(story.controls.hintSwipe)}">${escapeHtml(story.controls.hintScroll)}</p>
      </div>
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

/* Explore our presets and Enter your pattern: six of the twenty-six, then the pattern boxes */
const presetPeople = readData("fit-presets").bodies.flatMap(body => ["w", "m"].map(figure => ({ id: `${body.id}${figure}`, body, ...body.people[figure] })));
const presetsSection = (() => {
  const block = home.presets;
  const people = block.who.map(id => presetPeople.find(person => person.id === id));
  return `<section class="home-presets wrap reveal" aria-labelledby="home-presets-h">
      <div class="home-presets-head">
        <h2 id="home-presets-h">${headlineHtml(block.headline)}</h2>
        <p class="lede">${escapeHtml(block.body)}</p>
        <a class="btn" href="${toRoot}presets/">${escapeHtml(block.cta)}</a>
      </div>
      <ul class="home-people">
        ${people.map(person => `<li><a class="home-person mold" href="${toRoot}presets/?who=${person.id}">
          <span class="home-person-figure well"><img src="${toRoot}${person.img}" alt="" width="344" height="900" loading="lazy" decoding="async"></span>
          <strong>${escapeHtml(person.name)}</strong><span>${escapeHtml(person.body.type)}</span>
        </a></li>`).join("\n        ")}
      </ul>
      <form class="home-code well" action="${toRoot}build/" method="get" data-code-boxes>
        ${iconHtml("code")}
        <span><strong>${headlineHtml(block.codeHeadline)}</strong><span>${escapeHtml(block.codeBody)}</span></span>
        <span class="code-boxes" role="group" aria-label="${escapeHtml(block.codeLabel)}">
          ${block.codeSample.split("-").map((group, index, all) => `${index ? '<i class="code-dash" aria-hidden="true">-</i>' : ""}<input class="code-box well${index === all.length - 1 ? " is-last" : ""}" type="text" inputmode="text" maxlength="${index === all.length - 1 ? 6 : group.length}" autocomplete="${index ? "off" : "one-time-code"}" autocapitalize="characters" spellcheck="false" placeholder="${escapeHtml(group)}" aria-label="${escapeHtml(block.codeLabel)} ${index + 1} / ${all.length}">`).join("")}
        </span>
        <input type="hidden" name="code">
        <button class="btn btn-small" type="submit">${escapeHtml(block.codeCta)}</button>
      </form>
    </section>`;
})();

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
  firstImage: photoFile(hero.photoPhone, toRoot, "800"),
  schema: { "@context": "https://schema.org", "@type": "Organization", name: "together bed", description: copy.seo.home.description },
  scripts: ["js/story/main.js", "js/shared/clips.js", "js/shared/carousel.js", "js/home/code-boxes.js"],
  main: `<main id="main">
    ${heroHtml}
    ${storyHtml}
    ${bedsSection}
    ${presetsSection}
    ${carouselHtml(home.life, toRoot)}
    ${feature(home.inside, "inside/", false)}
    ${feature(home.stores, "stores/", true)}
  </main>`
}));
