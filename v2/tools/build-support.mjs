/**
 * Writes the help pages (help/, help/trial/, help/warranty/, help/delivery/, help/faq/), about/,
 * how-to-build/ (the page the QR code on every box opens) and associate/ (store associate mode).
 * One small set of blocks (cards, steps, faq, list, compare, boxes, cta, partner) builds them all,
 * so a CMS can fill them later. Words: data/support.json. Terms marked "ph" are tagged as placeholders.
 * Blocks reveal as they scroll in (js/shared/clips.js); associate mode runs js/associate/main.js.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml, partnerLogo } from "./page.mjs";

const data = readData("support");
const depth = path => "../".repeat(path.split("/").filter(Boolean).length);
const tag = `<span class="ph-tag">${escapeHtml(data.placeholderTag)}</span>`;

const buttons = (list, toRoot) => `<div class="info-buttons">${list.map(([label, href, quiet]) =>
  `<a class="btn${quiet ? " btn-quiet" : ""}" href="${toRoot}${href}">${escapeHtml(label)}</a>`).join("")}</div>`;

const crumbs = (page, toRoot) => {
  const parent = page.parent ? data.pages.find(each => each.id === page.parent) : null;
  return `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(data.crumbHome)}</a> / ${parent ? `<a href="${toRoot}${parent.path}">${escapeHtml(parent.crumb)}</a> / ` : ""}<span aria-current="page">${escapeHtml(page.crumb)}</span></nav>`;
};

const heroHtml = (page, extra = "") => `<header class="info-hero wrap">
      <div class="info-hero-text">
        <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
        <h1>${headlineHtml(page.headline)}</h1>
        <p class="lede">${escapeHtml(page.lede)}</p>${extra}
      </div>
      <div class="info-hero-art" aria-hidden="true"><i class="pane sq"></i><i class="pane sq"></i><span class="info-hero-icon mold">${iconHtml(page.icon)}</span></div>
    </header>${page.facts ? `
    <dl class="info-facts wrap">${page.facts.map(([label, value, ph], index) => `
      <div class="info-fact mold reveal" style="--i:${index}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}${ph ? ` ${tag}` : ""}</dd></div>`).join("")}
    </dl>` : ""}`;

const section = (block, inner, name) => `<section class="info-block is-${name} wrap">
      <h2 class="reveal">${headlineHtml(block.headline)}</h2>
      ${inner}
    </section>`;

const BLOCKS = {
  cards: (block, toRoot) => section(block, `<ul class="info-cards">${block.items.map((item, index) => {
    const body = `${iconHtml(item.icon)}<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.body)}</span>`;
    return `
        <li class="reveal" style="--i:${index}">${item.href ? `<a class="info-card mold" href="${toRoot}${item.href}">${body}<i class="info-go" aria-hidden="true">→</i></a>` : `<div class="info-card mold">${body}</div>`}</li>`;
  }).join("")}
      </ul>`, "cards"),
  steps: block => section(block, `<ol class="info-steps">${block.items.map((item, index) => `
        <li class="info-step mold reveal" style="--i:${index}"><span class="info-num">${index + 1}</span>${iconHtml(item.icon)}<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.body)}</span></li>`).join("")}
      </ol>`, "steps"),
  faq: block => section(block, `<div class="faq-list">${block.items.map(([question, answer]) => `
        <details class="reveal"><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join("")}
      </div>`, "faq"),
  list: block => section(block, `<ul class="info-list">${block.items.map(item => `<li class="reveal">${escapeHtml(item)}</li>`).join("")}</ul>`, "list"),
  compare: block => section(block, `<div class="info-compare">${block.items.map((item, index) => `
        <div class="info-option mold reveal${item.featured ? " is-featured" : ""}" style="--i:${index}">
          ${iconHtml(item.icon)}<h3>${escapeHtml(item.title)}</h3><p class="info-price">${escapeHtml(item.price)}</p>
          <ul>${item.points.map(point => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
        </div>`).join("")}
      </div>`, "compare"),
  boxes: block => section(block, `<ol class="info-boxes">${block.items.map(([number, name, body], index) => `
        <li class="info-box reveal" style="--i:${index}"><span class="box-art" aria-hidden="true"><i class="pane sq"></i></span><span class="box-text"><b>${escapeHtml(number)}</b> <strong>${escapeHtml(name)}</strong><span>${escapeHtml(body)}</span></span></li>`).join("")}
      </ol>`, "boxes"),
  cta: (block, toRoot) => `<section class="info-cta wrap"><div class="info-cta-card mold reveal">
      <h2>${headlineHtml(block.headline)}</h2><p>${escapeHtml(block.body)}</p>${buttons(block.buttons, toRoot)}
    </div></section>`,
  partner: (block, toRoot) => `<section class="info-cta wrap"><div class="info-cta-card mold reveal is-partner">
      ${partnerLogo(toRoot)}<h2>${headlineHtml(block.headline)}</h2><p>${escapeHtml(block.body)}</p>${buttons(block.buttons, toRoot)}
    </div></section>`
};

/* ---------- The help pages and About ---------- */
for (const page of data.pages) {
  const toRoot = depth(page.path);
  const faqs = page.blocks.filter(block => block.type === "faq").flatMap(block => block.items);
  writePage(`${page.path}index.html`, pageHtml({
    madeBy: "build-support.mjs", toRoot, current: page.id, styles: ["info"], bodyClass: "info-page",
    title: page.title, description: page.description, scripts: ["js/shared/clips.js"],
    schema: faqs.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
      : { "@context": "https://schema.org", "@type": "WebPage", name: page.crumb, description: page.description },
    main: `<main id="main">
    ${crumbs(page, toRoot)}
    ${heroHtml(page)}
    ${page.blocks.map(block => BLOCKS[block.type](block, toRoot)).join("\n    ")}
  </main>`
  }));
}

/* ---------- How to build your bed (the QR code on each box opens this page) ---------- */
{
  const page = data.howTo, toRoot = depth(page.path), label = page.label;
  const help = data.pages.find(each => each.id === "help");
  writePage(`${page.path}index.html`, pageHtml({
    madeBy: "build-support.mjs", toRoot, current: "how-to-build", styles: ["info"], bodyClass: "info-page howto-page",
    title: page.title, description: page.description, scripts: ["js/shared/clips.js"],
    schema: { "@context": "https://schema.org", "@type": "HowTo", name: "How to build your together bed", totalTime: "PT20M",
      step: page.steps.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.title, text: step.body })) },
    main: `<main id="main">
    ${crumbs({ ...page, parent: "help" }, toRoot)}
    ${heroHtml({ ...page, icon: "setup" }, `
        <p class="info-code-hint">${escapeHtml(page.codeHint)} <a href="${toRoot}build/">${escapeHtml(help.blocks[1].buttons[0][0])} →</a></p>`)}
    <section class="howto-video wrap" aria-label="${escapeHtml(page.video.title)}">
      <div class="video-slot mold reveal"><span class="video-play">${iconHtml("play")}</span><strong>${escapeHtml(page.video.title)}</strong><span>${escapeHtml(page.video.length)} · ${escapeHtml(page.video.note)}</span></div>
    </section>
    <section class="info-block wrap">
      <ol class="howto-steps">${page.steps.map((step, index) => `
        <li class="howto-step reveal" style="--i:${index}">
          <span class="howto-art" aria-hidden="true">${[0, 1, 2, 3, 4].slice(0, index + 1).map(layer => `<i class="pane sq layer-${layer}"></i>`).join("")}</span>
          <span class="howto-text"><span class="howto-box">${escapeHtml(step.box)}</span><strong>${index + 1}. ${escapeHtml(step.title)}</strong><span>${escapeHtml(step.body)}</span></span>
        </li>`).join("")}
      </ol>
    </section>
    <section class="info-block howto-label wrap">
      <div class="reveal"><h2>${headlineHtml(label.headline)}</h2><p>${escapeHtml(label.body)}</p></div>
      <figure class="label-card reveal">
        <dl>${label.rows.map(([name, value]) => `<div><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
        <ul class="label-langs">${label.languages.map(([code, text]) => `<li><b>${code}</b> ${escapeHtml(text)}</li>`).join("")}</ul>
        <figcaption><span class="label-qr" aria-hidden="true"></span>${escapeHtml(label.code)}</figcaption>
      </figure>
    </section>
    ${BLOCKS.cta(page.help, toRoot)}
  </main>`
  }));
}

/* ---------- Store associate mode ---------- */
{
  const page = data.associate, toRoot = depth(page.path), privacy = page.privacy;
  const side = (label, items, name) => `<div class="privacy-side ${name} mold"><h3>${escapeHtml(label)}</h3><ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div>`;
  writePage(`${page.path}index.html`, pageHtml({
    madeBy: "build-support.mjs", toRoot, current: "associate", styles: ["info"], bodyClass: "info-page associate-page",
    title: page.title, description: page.description, scripts: ["js/shared/clips.js", "js/associate/main.js"],
    main: `<main id="main">
    ${crumbs(page, toRoot)}
    ${heroHtml({ ...page, icon: "store" }, `
        <div class="associate-start" data-associate>
          <button class="btn" type="button" data-start>${escapeHtml(page.start)}</button>
          <a class="btn btn-quiet" href="${toRoot}account/">${escapeHtml(page.signIn)}</a>
          <p class="associate-status" role="status" data-status></p>
        </div>`)}
    ${BLOCKS.steps({ headline: "How it *works.*", items: page.steps })}
    <section class="info-block wrap">
      <h2 class="reveal">${headlineHtml(privacy.headline)}</h2>
      <div class="privacy-sides reveal">${side(privacy.keepsLabel, privacy.keeps, "is-keeps")}${side(privacy.neverLabel, privacy.never, "is-never")}</div>
    </section>
    <div class="associate-stage" data-stage hidden>
      <iframe title="Sleep Fit" data-frame></iframe>
      <div class="associate-bar">
        <button class="btn" type="button" data-next>${escapeHtml(page.next)}</button>
        <button class="btn btn-quiet" type="button" data-exit>${escapeHtml(page.exit)}</button>
      </div>
    </div>
    <script type="application/json" id="associate-words">${JSON.stringify({ cleared: page.cleared }).replace(/</g, "\\u003c")}</script>
  </main>`
  }));
}
