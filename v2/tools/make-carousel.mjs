/**
 * Renders the designed carousel images for the bed pages: six SQUARE cards per bed (1080 x 1080, Patrick 2026-12-01), each a
 * finished graphic with the bed's name, a headline, a line of copy and its art (glass layers, a
 * character, or a photo), on a soft gradient in the brand colors ; or a full-bleed photo with the words on frosted glass. Written to img/carousel/<slug>-<n>.webp
 * (1080 and 540 wide). build-beds.mjs shows them when they exist.
 * Needs Playwright and ffmpeg, and no server: the browser is handed the site's files straight from disk
 * (set PREVIEW to a running preview's address to use that instead). Run by hand:
 *   node tools/make-carousel.mjs
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readData, escapeHtml, headlineHtml, artHtml } from "./page.mjs";
import { modelTagHtml } from "../js/shared/model-tag.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = new URL("../", import.meta.url);
const pages = readData("pages"), beds = readData("beds"), photos = readData("photos");
const LOCAL = "http://together-bed.test/v2/";
const BASE = process.env.PREVIEW || LOCAL;
const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json", svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg", woff2: "font/woff2", mp4: "video/mp4" };
/** Answer the browser's requests for the site from the files on disk. */
const fromDisk = route => {
  const file = new URL(decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/v2\//, "")) || "index.html", root);
  const path = file.pathname.endsWith("/") ? new URL("index.html", file) : file;
  if (!fs.existsSync(path)) return route.fulfill({ status: 404, body: "" });
  return route.fulfill({ body: fs.readFileSync(path), contentType: TYPES[path.pathname.split(".").pop()] || "application/octet-stream" });
};

/* Each card's ground: a soft gradient from the page color into one brand color */
const GROUNDS = ["#f8e0cb", "#d9effa", "#f6cfdc", "#f2dcef", "#f8e0cb", "#d9effa"];   /* Apricot, Sky, Rose, Orchid washes (color system 2026-12-02) */
const PEOPLE = { elena: "03w", nico: "08m" };
/* Each bed's six cards are data/pages.json beds[].designed: a photo card (full-bleed photo, words on frosted glass,
   its glass drawing as a small tile), a character card ("who") or a warranty badge ("badge"). Photography mixed in
   (Patrick 2026-11-29), and materials, guarantees and warranty as well as customization. */
const TINT = { elena: ["sky", "orchid", "apricot"], nico: ["apricot", "orchid", "sky"] };   /* her memory foam is Sky, his natural latex foam Apricot */

const art = (card, slug) => {
  if (card.badge) return `<div class="c-badge"><i class="pane sq" style="--c:var(--color-apricot);--a:.55"></i><i class="pane sq" style="--c:var(--color-orchid);--a:.5"></i><i class="pane sq" style="--c:var(--color-sky);--a:.5"></i><b>${escapeHtml(card.badge.value)}</b><span>${escapeHtml(card.badge.unit)}</span></div>`;
  if (card.pair) return `<div class="c-pair">${card.pair.map((id, side) => `<div class="c-one" style="--side:${side}">${(side ? TINT.nico : TINT.elena).map((color, i) => `<i class="pane sq" style="--c:var(--color-${color});--a:${0.3 + i * 0.12};--i:${i}"></i>`).join("")}<img src="img/characters/${id}.webp" alt=""></div>`).join("")}</div>`;
  if (card.art) return `<div class="c-art c-${card.art.kind}">${artHtml(card.art)}</div>`;
  if (card.kind === "photo") {
    const photo = photos[card.photo];
    return `<div class="c-photo"><i class="pane sq c-behind" style="--c:var(--color-orchid);--a:.4"></i><img src="${photo.files["1600"] || photo.files["800"]}" alt=""></div>`;
  }
  if (card.kind === "person" || card.who) {
    const tint = TINT[card.who] || (card.who.endsWith("w") ? TINT.elena : TINT.nico);
    return `<div class="c-person">${tint.map((color, i) => `<i class="pane sq" style="--c:var(--color-${color});--a:.45;--i:${i}"></i>`).join("")}<img src="img/characters/${PEOPLE[card.who] || card.who}.webp" alt=""></div>`;
  }
  return `<div class="c-art c-${card.kind}">${artHtml(card)}</div>`;
};

const photoSrc = id => { const photo = photos[id]; return photo.files["1600"] || photo.files["800"]; };
const fullPage = (bed, line, card, index, total, photoId) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/mold.css"><link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/components.css">
<style>
  html, body { margin: 0; width: 1080px; height: 1080px; overflow: hidden; background: #000; }
  .c { position: relative; width: 1080px; height: 1080px; overflow: hidden; color: var(--text); font-family: var(--font-sans); }
  .c > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: var(--focus, 50% 50%); }
  /* layout "top" (wide photos): the photo across the top, the words below on the card's own ground, nothing over the photo's action */
  .c.is-top { background: radial-gradient(120% 70% at 85% 100%, var(--ground) 0%, #fff7f1 70%); }
  .c.is-top > img { bottom: auto; height: 780px; }
  .c.is-top::after { bottom: auto; height: 780px; background: linear-gradient(to bottom, rgb(0 0 0 / .16), transparent 24%); }
  .c.is-top .c-panel { left: 0; right: 0; bottom: 0; top: 780px; padding: 64px 72px 56px; border-radius: 0; background: none; box-shadow: none; backdrop-filter: none; display: flex; flex-direction: column; }
  .c.is-top .c-foot { margin-top: auto; }
  .c.is-top .c-panel .pane { top: -80px; right: 80px; }
  .c.is-top .c-panel .pane + .pane { top: -52px; right: 180px; }
  .c.is-top .c-panel .pane { z-index: 1; }
  /* One format for every photo card (Patrick 2026-11-29 9:15 PM): photo on top, words below, no frosted boxes or pills.
     The labels sit right on the photo, white, over the top shade. */
  /* The bed name and count sit on the words side, never over a face in the photo */
  .c.is-top .c-top { top: 820px; left: 72px; right: auto; justify-content: flex-start; gap: 28px; }
  .c.is-top .c-top > span { padding: 0; }
  .c.is-top .c-panel { padding-top: 116px; }
  .c-split { position: absolute; left: 0; right: 0; top: 0; height: 780px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #fff7f1; }
  .c-split figure { position: relative; margin: 0; overflow: hidden; }
  .c-split img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: var(--focus); }
  .c-split figcaption { position: absolute; left: 40px; top: 40px; color: #fff; font-size: 40px; font-weight: 700; text-shadow: 0 2px 18px rgb(0 0 0 / .45); }
  .c-split::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom, rgb(40 20 25 / .35), transparent 30%); pointer-events: none; }
  .c-row { position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: 40px; }
  /* The glass drawing is laid out at its full card size and scaled down, so its frame always fits it */
  .c-inart { flex: none; position: relative; width: 220px; height: 220px; }
  .c-inart > div { position: absolute; left: 0; top: 0; width: 640px; height: 640px; transform: scale(0.34375); transform-origin: 0 0; }
  .c-inart .art { width: 100%; height: 100%; border-image: none; padding: 8%; }
  .c-inart .art-tier { grid-template-columns: minmax(0, 1fr) 2.4em; }
  .c-inart .art-row { height: 120px; gap: 8px; }
  .c-inart .art-tier b { font-size: 84px; }
  .c-inart .art-bed { gap: 10px; }
  .c::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom, rgb(0 0 0 / .18), transparent 22%, transparent 55%, rgb(40 20 25 / .25)); pointer-events: none; }
  .frost { background: linear-gradient(150deg, rgb(255 255 255 / .86), rgb(255 247 241 / .72)); backdrop-filter: blur(22px) saturate(1.2); box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / .7), 0 30px 60px -30px rgb(40 20 25 / .5); }
  .c-top { position: absolute; z-index: 2; left: 48px; right: 48px; top: 48px; display: flex; justify-content: space-between; align-items: center; font-size: 26px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; }
  .c-top > span { padding: 16px 26px; border-radius: 26px; }
  .c-top > .num { white-space: nowrap; flex: none; }   /* "1 / 7" never breaks, even beside the longest bed name */
  .c-top .num { letter-spacing: 0; font-weight: 400; color: rgb(35 31 32 / .65); }
  .c-panel { position: absolute; z-index: 2; left: 48px; right: 48px; bottom: 48px; padding: 52px 56px 44px; border-radius: 56px; }
  .c-panel h2 { margin: 0; font-size: 88px; line-height: .98; font-weight: 300; letter-spacing: -.02em; }
  .c-panel h2 strong { font-weight: 700; }
  .c-panel p { margin: 22px 0 0; font-size: 34px; line-height: 1.3; max-width: 26ch; color: rgb(35 31 32 / .8); }
  .c-foot { margin-top: 40px; display: flex; justify-content: space-between; align-items: center; font-size: 24px; }
  .c-foot svg { width: 200px; height: auto; }
  .c-panel .pane { position: absolute; left: auto; bottom: auto; width: 150px; height: 134px; top: -70px; right: 70px; rotate: 6deg; z-index: -1; }
  .c-panel .pane + .pane { right: 170px; top: -46px; rotate: -5deg; }
  .c-tile { position: absolute; z-index: 2; right: 48px; top: 140px; width: 300px; height: 300px; border-radius: 48px; display: grid; place-items: center; }
  .c-tile .art { width: 100%; height: 100%; border-image: none; padding: 12%; }
  .c-tile .art-tier { grid-template-columns: minmax(0, 1fr) 1.6em; }
  .c-tile .art-row { height: 50px; gap: 4px; }
  .c-tile .art-tier b { font-size: 40px; }
  .c-tile .art-bed { gap: 5px; }
  /* Square cards (Patrick 2026-12-01): the photo sits whole inside the card as a framed print, so the bed
     (or the small part) is always in it, never cropped away. The words sit below it on the card's ground. */
  .c.is-top::after { display: none; }
  .c.is-top > img.c-shot { inset: auto; left: 50%; top: 128px; translate: -50% 0; width: auto; height: auto; max-width: 944px; max-height: 520px;
    object-fit: contain; border-radius: 40px; corner-shape: squircle; box-shadow: 0 40px 70px -36px rgb(90 40 50 / .55), 0 0 0 10px rgb(255 255 255 / .75); }
  .c-glass { position: absolute; inset: auto; width: 360px; height: 330px; z-index: 0; }
  .c-glass.g1 { left: 40px; top: 96px; rotate: -6deg; } .c-glass.g2 { right: 36px; top: 360px; rotate: 5deg; }
  .c.is-top .c-top { top: 52px; left: 72px; right: 72px; justify-content: space-between; }
  .c.is-top .c-panel { top: 690px; padding: 0 72px 48px; }
  .c.is-top .c-panel > .pane { display: none; }
  .c.is-top .c-panel h2 { font-size: 72px; }
  .c.is-top .c-panel p { margin-top: 16px; font-size: 30px; max-width: 34ch; }
  .c.is-top .c-foot { margin-top: auto; }
  .c.is-top .c-inart { width: 180px; height: 180px; }
  .c.is-top .c-inart > div { transform: scale(0.28125); }
  .c-split { left: 64px; right: 64px; top: 128px; height: 520px; gap: 16px; background: none; }
  .c-split figure { border-radius: 40px; corner-shape: squircle; box-shadow: 0 40px 70px -36px rgb(90 40 50 / .5); }
  .c-split::after { border-radius: 40px; }
</style></head><body>
<div class="c is-top${card.split ? " is-split" : ""}" style="--focus:${card.focus || "50% 50%"};--ground:${GROUNDS[index % GROUNDS.length]}">
  ${card.split ? `<div class="c-split">${card.split.map(half => `<figure style="--focus:${half.focus || "50% 50%"}"><img src="${photoSrc(half.photo)}" alt=""><figcaption>${escapeHtml(half.label)}</figcaption></figure>`).join("")}</div>`
               : `<i class="pane sq c-glass g1" style="--c:var(--color-${["orchid", "sky", "apricot"][index % 3]});--a:.5"></i><i class="pane sq c-glass g2" style="--c:var(--color-${["apricot", "orchid", "sky"][index % 3]});--a:.45"></i><img class="c-shot" src="${photoSrc(photoId)}" alt="">`}
  <div class="c-top"><span>The ${escapeHtml(line.name)} ${modelTagHtml(bed.code, bed.line)}</span><span class="num">${index + 1} / ${total}</span></div>
  <div class="c-panel frost">
    <i class="pane sq" style="--c:var(--color-${["orchid", "sky", "apricot"][index % 3]});--a:.55"></i><i class="pane sq" style="--c:var(--color-${["apricot", "orchid", "sky"][index % 3]});--a:.45"></i>
    <div class="c-row"><div><h2>${headlineHtml(card.title.replace(/^(\S+)/, "*$1*"))}</h2><p>${escapeHtml(card.text)}</p></div>${card.art ? `<div class="c-inart"><div>${artHtml(card.art)}</div></div>` : ""}</div>
    <div class="c-foot"><svg viewBox="0 0 471.62 120.56" role="img" aria-label="together bed"><use href="img/logo.svg#wordmark"></use></svg><span>Build yours at togetherbed.com</span></div>
  </div>
</div></body></html>`;

const cardPage = (bed, line, card, index, total) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/mold.css"><link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/components.css">
<style>
  html, body { margin: 0; width: 1080px; height: 1080px; overflow: hidden; background: var(--bg); }
  .c { position: relative; width: 1080px; height: 1080px; overflow: hidden; color: var(--text);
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
  .c-badge { position: relative; width: 640px; height: 640px; display: grid; place-content: center; text-align: center; }
  .c-badge .pane { inset: auto; width: 440px; height: 400px; left: 60px; top: 70px; rotate: -6deg; }
  .c-badge .pane:nth-of-type(2) { left: 120px; top: 120px; rotate: 2deg; }
  .c-badge .pane:nth-of-type(3) { left: 180px; top: 170px; rotate: 7deg; }
  .c-badge b { position: relative; font-size: 330px; line-height: .8; font-weight: 700; letter-spacing: -.05em; }
  .c-badge span { position: relative; font-size: 54px; font-weight: 300; margin-top: 18px; }
  .c-pair { position: relative; width: 900px; height: 600px; align-self: start; display: grid; grid-template-columns: 1fr 1fr; }
  .c-one { position: relative; }
  .c-one .pane { inset: auto; width: 200px; height: 180px; left: calc(50% - 100px + (var(--i) - 1) * 14px); bottom: calc(120px + var(--i) * 130px); rotate: calc((var(--i) - 1) * 4deg); }
  .c-one img { position: absolute; left: 50%; translate: -50% 0; bottom: 0; height: 590px; width: auto; }
  .c-cta { display: inline-block; margin-top: 26px; padding: 14px 26px; border-radius: 999px; background: #231f20; color: #fff; font-size: 28px; font-weight: 700; }
  .c-person { position: relative; width: 640px; height: 720px; }
  .c-person .pane { inset: auto; width: 300px; height: 270px; right: calc(var(--i) * 30px); bottom: calc(40px + var(--i) * 210px); left: auto; rotate: calc(var(--i) * 3deg - 3deg); }
  .c-person img { position: absolute; left: 40px; bottom: 0; height: 720px; width: auto; }
  /* Square cards (Patrick 2026-12-01): the same parts, set smaller so the art and the words both fit */
  .c-stage { top: 128px; height: 520px; }
  .c-stage > * { scale: 0.78; }
  .c-words { top: 680px; bottom: auto; }
  .c-words h2 { font-size: 72px; }
  .c-words p { margin-top: 16px; font-size: 30px; max-width: 34ch; }
  .c-cta { margin-top: 18px; font-size: 24px; }
  .c-foot { bottom: 48px; }
</style></head><body>
<div class="c">
  <div class="c-top"><span>The ${escapeHtml(line.name)} ${modelTagHtml(bed.code, bed.line)}</span><span class="num">${index + 1} / ${total}</span></div>
  <div class="c-stage">${art(card, bed.slug)}</div>
  <div class="c-words"><h2>${headlineHtml(card.title.replace(/^(\S+)/, "*$1*"))}</h2><p>${escapeHtml(card.text)}</p>${card.cta ? `<span class="c-cta">${escapeHtml(card.cta)} →</span>` : ""}</div>
  <div class="c-foot"><svg viewBox="0 0 471.62 120.56" role="img" aria-label="together bed"><use href="img/logo.svg#wordmark"></use></svg><span>Build yours at togetherbed.com</span></div>
</div></body></html>`;

const out = new URL("img/carousel/", root);
fs.mkdirSync(out, { recursive: true });
const tmpName = "_carousel-card.html";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
if (BASE === LOCAL) await page.route(`${LOCAL}**`, fromDisk);
for (const bed of pages.beds) {
  const line = beds.lines.find(each => each.id === bed.line);
  const cards = bed.designed;
  for (const [index, card] of cards.entries()) {
    fs.writeFileSync(new URL(tmpName, root), (card.photo || card.split) ? fullPage(bed, line, card, index, cards.length, card.photo) : cardPage(bed, line, card, index, cards.length));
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
