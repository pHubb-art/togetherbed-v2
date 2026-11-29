/**
 * Renders the designed carousel images for the bed pages: six 4:5 cards per bed (1080 x 1350), each a
 * finished graphic with the bed's name, a headline, a line of copy and its art (glass layers, a
 * character, or a photo), on a soft gradient in the brand colors. Written to img/carousel/<slug>-<n>.webp
 * (1080 and 540 wide). build-beds.mjs shows them when they exist.
 * Needs the local preview server (serve.cjs on :8766 serving the repo) and Playwright. Run by hand:
 *   node tools/make-carousel.mjs
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readData, escapeHtml, headlineHtml, artHtml } from "./page.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = new URL("../", import.meta.url);
const pages = readData("pages"), beds = readData("beds"), photos = readData("photos");
const BASE = process.env.PREVIEW || "http://localhost:8766/v2/";

/* Which six story cards each bed shows, in order */
const PICKS = { fit: [0, 1, 2, 3, 4, 5], tailored: [0, 1, 2, 3, 4, 5], bespoke: [0, 1, 2, 4, 5, 6] };
/* Each card's ground: a soft gradient from the page color into one brand color */
const GROUNDS = ["#f9d9c6", "#f8e3b0", "#f6cfdc", "#e4dbf1", "#f9d9c6", "#f6cfdc"];
const PEOPLE = { elena: "03w", nico: "08m" };
const TINT = { elena: ["rose", "apricot", "lilac"], nico: ["apricot", "honey", "lilac"] };

const art = (card, slug) => {
  if (card.kind === "photo") {
    const photo = photos[card.photo];
    return `<div class="c-photo"><i class="pane sq c-behind" style="--c:var(--color-lilac);--a:.4"></i><img src="${photo.files["1600"] || photo.files["800"]}" alt=""></div>`;
  }
  if (card.kind === "person") {
    const tint = TINT[card.who];
    return `<div class="c-person">${tint.map((color, i) => `<i class="pane sq" style="--c:var(--color-${color});--a:.45;--i:${i}"></i>`).join("")}<img src="img/characters/${PEOPLE[card.who]}.webp" alt=""></div>`;
  }
  return `<div class="c-art c-${card.kind}">${artHtml(card)}</div>`;
};

const cardPage = (bed, line, card, index, total) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/mold.css"><link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/components.css">
<style>
  html, body { margin: 0; width: 1080px; height: 1350px; overflow: hidden; background: var(--bg); }
  .c { position: relative; width: 1080px; height: 1350px; overflow: hidden; color: var(--text);
       background: radial-gradient(120% 80% at 80% 10%, ${GROUNDS[index % GROUNDS.length]} 0%, #fff7f1 70%); font-family: var(--font-sans); }
  .c-top { position: absolute; left: 72px; right: 72px; top: 64px; display: flex; justify-content: space-between; align-items: center; font-size: 26px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; }
  .c-top .num { letter-spacing: 0; font-weight: 400; color: rgb(35 31 32 / .6); }
  .c-stage { position: absolute; left: 72px; right: 72px; top: 150px; height: 720px; display: grid; place-items: center; }
  .c-words { position: absolute; left: 72px; right: 72px; bottom: 150px; }
  .c-words h2 { margin: 0; font-size: 92px; line-height: .98; font-weight: 300; letter-spacing: -.02em; }
  .c-words h2 strong { font-weight: 700; }
  .c-words p { margin: 26px 0 0; font-size: 36px; line-height: 1.3; max-width: 22ch; color: rgb(35 31 32 / .78); }
  .c-foot { position: absolute; left: 72px; right: 72px; bottom: 64px; display: flex; justify-content: space-between; align-items: center; font-size: 24px; }
  .c-foot svg { width: 210px; height: auto; }
  .c-art { width: 640px; height: 640px; }
  .c-art .art { width: 100%; height: 100%; border-image: none; padding: 8%; }
  .c-art .art-tier { grid-template-columns: minmax(0, 1fr) 2.4em; }
  .c-art .art-row { height: 120px; gap: 8px; }
  .c-art .art-tier b { font-size: 84px; }
  .c-art .art-bed { gap: 10px; }
  .c-photo { position: relative; width: 820px; height: 640px; }
  .c-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 48px; corner-shape: squircle; rotate: -2deg; box-shadow: 0 40px 70px -40px rgb(90 40 50 / .55); }
  .c-behind { inset: 40px -30px -30px 40px !important; rotate: 4deg; }
  .c-person { position: relative; width: 640px; height: 720px; }
  .c-person .pane { inset: auto; width: 300px; height: 270px; right: calc(var(--i) * 30px); bottom: calc(40px + var(--i) * 210px); left: auto; rotate: calc(var(--i) * 3deg - 3deg); }
  .c-person img { position: absolute; left: 40px; bottom: 0; height: 720px; width: auto; }
</style></head><body>
<div class="c">
  <div class="c-top"><span>The ${escapeHtml(line.name)} <span class="num">${escapeHtml(bed.code)}</span></span><span class="num">${index + 1} / ${total}</span></div>
  <div class="c-stage">${art(card, bed.slug)}</div>
  <div class="c-words"><h2>${headlineHtml(card.title.replace(/^(\S+)/, "*$1*"))}</h2><p>${escapeHtml(card.text)}</p></div>
  <div class="c-foot"><svg viewBox="0 0 492.3 120.56" role="img" aria-label="together bed"><use href="img/logo.svg#wordmark"></use></svg><span>Build yours at togetherbed.com</span></div>
</div></body></html>`;

const out = new URL("img/carousel/", root);
fs.mkdirSync(out, { recursive: true });
const tmpName = "_carousel-card.html";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
for (const bed of pages.beds) {
  const line = beds.lines.find(each => each.id === bed.line);
  const cards = PICKS[bed.slug].map(i => bed.story.cards[i]);
  for (const [index, card] of cards.entries()) {
    fs.writeFileSync(new URL(tmpName, root), cardPage(bed, line, card, index, cards.length));
    await page.goto(BASE + tmpName, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const png = new URL(`${bed.slug}-${index + 1}.png`, out).pathname;
    await page.screenshot({ path: png });
    for (const width of [1080, 540]) {
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", png, "-vf", `scale=${width}:-1:flags=lanczos`, "-c:v", "libwebp", "-quality", "82", new URL(`${bed.slug}-${index + 1}-${width}.webp`, out).pathname]);
    }
    fs.unlinkSync(png);
    console.log(`${bed.slug}-${index + 1}`);
  }
}
await browser.close();
fs.unlinkSync(new URL(tmpName, root));
