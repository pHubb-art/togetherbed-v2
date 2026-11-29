/**
 * Writes "Inside the bed" (inside/index.html): the 3D bed that opens up as you scroll.
 * The chapters come from data/copy.json ("home.chapters", the name it had when this was the homepage).
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml } from "./page.mjs";

const copy = readData("copy"), toRoot = "../";

function chapterHtml(chapter, index) {
  const heading = index === 0 ? "h1" : "h2";
  const toFit = chapter.cta && /fit/i.test(chapter.cta.href || "");
  const cta = toFit ? `\n          <a class="btn" href="${toRoot}fit/">${escapeHtml(chapter.cta.label)}</a>` : "";
  return `
      <section class="chapter wrap" data-chapter="${escapeHtml(chapter.id)}">
        <div class="chapter-card">
          <p class="eyebrow">${escapeHtml(chapter.eyebrow)}</p>
          <${heading}>${headlineHtml(chapter.headline)}</${heading}>
          <p>${escapeHtml(chapter.body)}</p>${cta}
        </div>
      </section>`;
}

writePage("inside/index.html", pageHtml({
  madeBy: "build-inside.mjs", toRoot, current: "inside", styles: ["inside"], bodyClass: "inside-page", threeD: true,
  title: copy.seo.inside.title, description: copy.seo.inside.description,
  firstImage: `${toRoot}img/bed-poster.webp`,
  scripts: ["js/home/main.js"],
  main: `<main class="story" id="main">
    <div class="bed-stage" id="bed-stage" aria-hidden="true">
      <div class="story-pair" id="story-pair"><i class="sq"></i><i class="sq"></i></div>
      <img src="${toRoot}img/bed-poster.webp" width="1200" height="900" alt="" decoding="async" fetchpriority="high">
      <canvas id="bed-canvas"></canvas>
    </div>
    <div class="chapters">${copy.home.chapters.map(chapterHtml).join("")}
    </div>
  </main>`
}));
