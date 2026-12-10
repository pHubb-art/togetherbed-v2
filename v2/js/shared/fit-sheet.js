/**
 * The Sleep Fit build sheet: the page a person saves as a PDF when they finish Sleep Fit.
 *
 * sheetHtml() and blockBedSvg() are pure: give them a finished build and they return the HTML of a two-page
 * Letter sheet (and the bed drawing as SVG). They run in the browser and in Node (tests, sample PDFs).
 * printSheet() is the browser part: it draws the sheet in a hidden corner of the page, opens the browser's own
 * print dialog ("Save as PDF") and takes the sheet away again. The sheet's styles travel with it (SHEET_CSS)
 * and sit in a shadow root, so the site's styles and the sheet's never touch.
 *
 * Words: data/copy.json fit.sheet (pass them as `words`); WORDS below is the same text, used when none are passed.
 *
 * Nothing in here stores or sends anything. The only person data on the sheet is the first names the
 * visitor typed and how each one sleeps, and those never go into the pattern code.
 *
 * build = {
 *   names:   ["Elena", "Nico"]        one entry for a sleeper on their own
 *   anonymous: true when the names are only side labels ("Left side"), as on Enter your pattern: no "Made for" line
 *   solo:    true when one sleeper has the whole bed
 *   sleeps:  ["side", "back"]          each sleeper's usual position (left out: not shown)
 *   model:   1 Hybrid, 2 Performance, 3 Natural
 *   top:     "smooth" | "quilted"       the bed's one-piece top (it follows the model)
 *   size:    "Q" | "K" | "X"
 *   sides:   [{ support: [3 levels], comfort: [3 levels], foams: [3 foams] }, side two]   any block can carry any of the three foams
 *   code:    "NQ1H-232-343-BH"          from js/shared/bed-code.js
 *   qrSvg:   SVG markup of the QR for build/?code=…   (js/shared/pattern-qr.js)
 *   link:    the link inside the QR, printed small under it
 *   store:   { name, address, city, region, zip, phone } or null (the visitor picked one on the store finder)
 *   date:    "December 1, 2026"
 *   assets:  { logoSvg, icons: { name: svg markup } }
 * }
 */

import { COLORS as LINEUP } from "./lineup.js";

/* ---------- Words (the same text as data/copy.json fit.sheet) ---------- */

export const WORDS = {
  title: "Your bed build",
  kicker: "Sleep Fit",
  madeFor: { one: "Made for {a}", two: "Made for {a} and {b}" },
  models: { 1: ["Hybrid", "Hybrid foam, quilted top"], 2: ["Performance", "Memory foam, quilted top"], 3: ["Natural", "Natural latex foam, quilted wool top"] },
  tops: { smooth: "Quilted top", quilted: "Quilted wool top" },
  sizes: { Q: "Queen", K: "King", C: "California King", X: "Twin XL" },
  sleeps: { side: "Side sleeper", back: "Back sleeper", stomach: "Stomach sleeper", combo: "Moves around" },
  sidesLine: { one: "The whole bed is yours, both sides built for you", two: "Two sides, each built for one of you" },
  head: "Head end",
  pattern: "Your pattern",
  patternNote: "Your pattern describes the bed, never you. Type it on Enter your pattern, or show it in a store, to see this bed again.",
  scan: "Scan to open this bed",
  splitTitle: "We recommend your support. You choose your comfort.",
  support: {
    title: "Support is what you need",
    body: "The coils underneath hold your spine in line. How firm they need to be follows your body, mostly your weight and where you carry it, so we set them for you, zone by zone."
  },
  comfort: {
    title: "Comfort is what you feel",
    body: "The comfort blocks are about how you like a bed to feel: sinking in, or lying on top. Their feel and their foam are yours to choose, and yours to change, in store or on Sleep Fit."
  },
  suit: "Think of a good suit: it is cut to your body, and the lining is your pick.",
  layersTitle: "Your build, layer by layer",
  layersIntro: "Seen from above, head end at the top. The fuller the color, the firmer the piece.",
  layerNames: { top: "Top", comfort: "Comfort", support: "Support" },
  layerHow: { sheet: "One solid piece across the bed", shared: "One solid piece across the bed", zones: "Three blocks per side" },
  zones: ["Shoulders", "Hips", "Legs"],
  materials: {
    coil: "Quad pocket coils",
    memory: "Memory foam",
    hybrid: "Hybrid foam",
    latex: "Natural latex foam",
    smooth: "Quilted top",
    quilted: "Quilted top with wool"
  },
  means: {
    coil: "Pocketed springs that hold your spine straight. Set by your body type.",
    memory: "A slow, close hug. It shapes around you and takes pressure off shoulders and hips.",
    hybrid: "In between: it contours a little and bounces back, so it is easy to turn over.",
    latex: "Springy and lifted. You lie on it more than in it, and it bounces back fast.",
    smooth: "One solid piece with about an inch of foam inside. It zips over the blocks, so six pieces feel like one bed.",
    quilted: "One solid piece, quilted with wool, with a layer of foam inside. It zips over the blocks, so six pieces feel like one bed."
  },
  materialsTitle: "What each piece is",
  nextTitle: "What happens next",
  steps: [
    ["store", "Lie on it in a store", "Bring this page or your pattern. The team sets up your sides so you can feel your build before you buy."],
    ["tune", "Change what you feel", "Your comfort is yours to change. Swap a block in store, or go back to Sleep Fit and adjust it."],
    ["box", "Built for you, in pieces", "Your bed arrives in labelled boxes, every piece marked by layer, zone and side. Zip it together in minutes."]
  ],
  storeTitle: "Your nearest store",
  walkIn: "Walk in any time. No booking needed. A quick call ahead lets them set up your build before you arrive.",
  noStore: "Find your nearest store with the store finder on our site. Walk in any time, no booking needed.",
  privacyTitle: "Nothing about you was stored",
  privacy: "This page was made on your own device. Your answers stayed in your browser, and we kept nothing. Your pattern describes a bed, never a person: no names, no body details. The names on this page are here only because you typed them.",
  privacyAnonymous: "This page was made on your own device from your pattern alone. A pattern describes a bed, never a person: no names, no body details.",
  bedLabel: "Your bed, layer by layer"
};

/** The words in use. sheetHtml() swaps in the ones it is given, so the drawing and the maps read the same text. */
let W = WORDS;

/* ---------- Colors (js/shared/lineup.js: gray coils by support level, each foam in its bed's color) ---------- */

export const COLORS = {
  coil: LINEUP.coil, latex: LINEUP.foam.latex, memory: LINEUP.foam.memory, hybrid: LINEUP.foam.hybrid,
  cover: { smooth: "#C9C3D8", quilted: "#E0CFA6" },
  base: "#BDB8B4", plum: "#3B3550", paper: "#FFF7F1"
};
export const FULLNESS = { Plush: 0.66, Medium: 0.66, Firm: 0.66 };   // firmness is the tint now (2026-12-02), not how full the glass is
const COIL_FULLNESS = 0.92, TOP_FULLNESS = 0.16;
/** Every bed is built the same way: six coil blocks, six comfort blocks, one top piece. */
const LAYER_FORM = { support: "zones", comfort: "zones", top: "sheet" };
export const MODEL_LAYERS = { 1: LAYER_FORM, 2: LAYER_FORM, 3: LAYER_FORM };

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));

/** A piece's solid color on paper: the material, deepened a little and filled in by how firm it is (as on the site).
 *  A coil's gray already says how firm it is, so it is not deepened (deepen = 0). */
export function pieceColor(material, fullness, deepen = 0.16) {
  const deep = mix(material, COLORS.plum, fullness * deepen);
  return mix(COLORS.paper, deep, fullness * 0.9 + 0.06);
}

function pieceOf(build, layer, side, zone) {
  const s = build.sides[side] || build.sides[0];
  if (layer === "support") return { material: "coil", level: s.support[zone], color: COLORS.coil[s.support[zone]] || COLORS.coil.Firm, full: COIL_FULLNESS, deepen: 0 };
  if (layer === "comfort") { const foam = s.foams?.[zone] || "memory"; return { material: foam, level: s.comfort[zone], color: LINEUP.foamTints[foam]?.[s.comfort[zone]] || COLORS[foam], full: FULLNESS[s.comfort[zone]] }; }
  return { material: build.top, level: "", color: COLORS.cover[build.top] || COLORS.cover.smooth, full: TOP_FULLNESS };
}

/* ---------- The bed drawing: the block bed, as flat SVG for print ---------- */

const BED = { base: 1, support: 8, comfort: 4, top: 2, gap: 4.6 };
/** Print is paler than a screen, so the drawing fills each piece a little more (firmer still reads fuller). */
const inkOf = full => 0.22 + full * 0.78;

/**
 * The block bed in the site's cube style, seen from the foot end and a little above.
 * Built from rounded boxes; each wall that faces us is drawn and shaded, then the top.
 * Support walls carry the quad pocket coil etch (ellipses that point inward, in pairs).
 */
export function blockBedSvg(build, { yaw = 32, pitch = 24, width = 620 } = {}) {
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
  const view = ([x, y, z]) => {
    const x1 = x * Math.cos(a) - z * Math.sin(a), z1 = x * Math.sin(a) + z * Math.cos(a);
    return [x1, -(y * Math.cos(b) - z1 * Math.sin(b)), y * Math.sin(b) + z1 * Math.cos(b)];
  };
  const facing = ([nx, ny, nz]) => view([nx, ny, nz])[2] - view([0, 0, 0])[2];
  const pieces = [];
  const layers = MODEL_LAYERS[build.model] || MODEL_LAYERS[3];
  let y = 0;
  pieces.push({ layer: "base", cx: 0, cz: 0, w: 61, d: 81, y, h: BED.base, color: mix(COLORS.paper, COLORS.base, 0.62), etch: false, order: 0 });
  y += BED.base + BED.gap;
  ["support", "comfort", "top"].forEach((layer, index) => {
    const h = BED[layer];
    if (layers[layer] === "sheet") {
      const p = pieceOf(build, layer, 0, 1);
      pieces.push({ layer, cx: 0, cz: 0, w: 60, d: 80, y, h, color: pieceColor(p.color, layer === "top" ? p.full : inkOf(p.full), p.deepen), etch: layer === "support", glass: layer === "top", order: index + 1 });
    } else {
      for (const side of [0, 1]) for (const zone of [0, 1, 2]) {
        const p = pieceOf(build, layer, build.solo ? 0 : side, zone);
        pieces.push({ layer, cx: (side ? 1 : -1) * 15, cz: (zone - 1) * 26.67, w: 29, d: 25.7, y, h, color: pieceColor(p.color, layer === "top" ? p.full : inkOf(p.full), p.deepen), etch: layer === "support", glass: layer === "top", order: index + 1 });
      }
    }
    y += h + BED.gap;
  });

  // rounded rectangle outline (x, z) of a box top, counter-clockwise seen from above, with straight runs kept whole
  const outline = (p, r = 2.2, steps = 5) => {
    const pts = [], hw = p.w / 2, hd = p.d / 2;
    const corners = [[hw - r, hd - r, 0], [-hw + r, hd - r, 90], [-hw + r, -hd + r, 180], [hw - r, -hd + r, 270]];
    for (const [ox, oz, start] of corners) for (let s = 0; s <= steps; s++) {
      const t = (start + s * 90 / steps) * Math.PI / 180;
      pts.push([p.cx + ox + r * Math.cos(t), p.cz + oz + r * Math.sin(t)]);
    }
    return pts;
  };

  const shapes = [];
  const sorted = pieces.map(p => ({ p, depth: view([p.cx, p.y, p.cz])[2] })).sort((m, n) => m.p.order - n.p.order || m.depth - n.depth);
  for (const { p } of sorted) {
    const ring = outline(p), group = [];
    const op = p.glass ? ' fill-opacity="0.34"' : "";   // the top is thin and clear: the comfort colors read through it
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
      const nx = z1 - z0, nz = -(x1 - x0), len = Math.hypot(nx, nz) || 1;   // outward for this winding
      const f = facing([nx / len, 0, nz / len]);
      if (f <= 0.02) continue;
      const light = nx / len * -0.35 + nz / len * 0.75;   // light from the front left
      const shade = light > 0 ? mix(p.color, "#ffffff", light * 0.22) : mix(p.color, COLORS.plum, -light * 0.16);
      const quad = [[x0, p.y + p.h, z0], [x1, p.y + p.h, z1], [x1, p.y, z1], [x0, p.y, z0]].map(view);
      group.push(`<path d="M${quad.map(q => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z" fill="${shade}" stroke="${shade}" stroke-width="0.25"${op}/>`);
      // the coil etch on long flat walls
      const run = Math.hypot(x1 - x0, z1 - z0);
      if (p.etch && run > 10) {
        const count = Math.max(2, Math.floor(run / 5.2)), ux = (x1 - x0) / run, uz = (z1 - z0) / run;
        for (let k = 0; k < count; k++) {
          const u = (k + 0.5) * run / count;
          for (const dir of [-1, 1]) {
            const cx = x0 + ux * u + ux * dir * 1.05, cz = z0 + uz * u + uz * dir * 1.05, cy = p.y + p.h / 2;
            const ell = [];
            for (let s = 0; s < 14; s++) {
              const t = s / 14 * Math.PI * 2, tilt = dir * 0.42;   // each pair leans in toward its partner
              const ex = Math.cos(t) * 0.75, ey = Math.sin(t) * 2.3;
              const rx = ex * Math.cos(tilt) - ey * Math.sin(tilt), ry = ex * Math.sin(tilt) + ey * Math.cos(tilt);
              ell.push(view([cx + ux * rx + nx / len * 0.01, cy + ry, cz + uz * rx + nz / len * 0.01]));
            }
            group.push(`<path d="M${ell.map(q => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.32"/>`);
          }
        }
      }
    }
    const top = ring.map(([x, z]) => view([x, p.y + p.h, z]));
    group.push(`<path d="M${top.map(q => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z" fill="${mix(p.color, "#ffffff", 0.2)}" stroke="#ffffff" stroke-opacity="0.75" stroke-width="0.35"${op}/>`);
    shapes.push(`<g data-layer="${p.layer}">${group.join("")}</g>`);
  }

  // names under each side at the foot end, and a small head-end mark
  const labels = [];
  const names = build.solo ? [build.names[0]] : build.names;
  names.forEach((name, index) => {
    const x = build.solo ? 0 : (index ? 15 : -15);
    const [sx, sy] = view([x, -2, 46]);
    const dot = build.solo ? COLORS.memory : index ? COLORS.hybrid : COLORS.memory;
    labels.push(`<g transform="translate(${sx.toFixed(2)} ${(sy + 5).toFixed(2)})"><rect x="-${(name.length * 1.35 + 3.4).toFixed(2)}" y="-2.3" width="2.6" height="2.6" rx="0.8" fill="${dot}"/><text x="${(-name.length * 1.35 + 0.2).toFixed(2)}" y="0.25" font-size="3.7" font-weight="700" fill="#231F20">${esc(name)}</text></g>`);
  });
  const [hx, hy] = view([0, y + 1.5, -40]);
  labels.push(`<text x="${hx.toFixed(2)}" y="${(hy - 2.5).toFixed(2)}" font-size="2.6" letter-spacing="0.25" fill="#6E5A63" text-anchor="middle">${esc(W.head.toUpperCase())}</text>`);

  // fit the view box to everything drawn
  const all = [];
  for (const p of pieces) for (const [x, z] of [[-p.w / 2, -p.d / 2], [p.w / 2, -p.d / 2], [p.w / 2, p.d / 2], [-p.w / 2, p.d / 2]])
    for (const yy of [p.y, p.y + p.h]) all.push(view([p.cx + x, yy, p.cz + z]));
  const xs = all.map(q => q[0]), ys = all.map(q => q[1]);
  const pad = 6, minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad - 4, w = Math.max(...xs) - minX + pad, h = Math.max(...ys) - minY + pad + 8;
  return `<svg class="sheet-bed" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" width="${width}" role="img" aria-label="${esc(W.bedLabel)}" font-family="Albert Sans, sans-serif">${shapes.join("")}${labels.join("")}</svg>`;
}

/* ---------- The layer maps: each layer seen from above ---------- */

function layerMap(build, layer) {
  const how = (MODEL_LAYERS[build.model] || MODEL_LAYERS[3])[layer];
  const cell = (side, zone, span) => {
    const p = pieceOf(build, layer, build.solo ? 0 : side, zone);
    const bg = pieceColor(p.color, p.full, p.deepen), ink = p.full > 0.75 && layer !== "top" ? "#231F20" : "#231F20";
    const name = W.materials[p.material];
    const level = layer === "top" ? "" : `<b>${esc(p.level)}</b>`;
    return `<div class="cell sq${span ? " is-sheet" : ""}" style="background:${bg};color:${ink}${span ? ";grid-column:1 / -1;grid-row:1 / -1" : `;grid-column:${side + 1};grid-row:${zone + 1}`}">${level}<span>${esc(name)}</span></div>`;
  };
  let cells = "";
  if (how === "sheet") cells = cell(0, 1, true);
  else for (const side of [0, 1]) for (const zone of [0, 1, 2]) cells += cell(side, zone, false);
  return `<figure class="map">
      <figcaption><strong>${esc(W.layerNames[layer])}</strong><span>${esc(W.layerHow[how === "sheet" && !build.solo ? "shared" : how])}</span></figcaption>
      <div class="map-who">${how === "sheet" && !build.solo ? `<span class="span2">${esc(build.names.join(" + "))}</span>` : build.solo ? `<span class="span2">${esc(build.names[0])}</span>` : build.names.map((n, i) => `<span><i class="dot" data-sleeper="${i}"></i>${esc(n)}</span>`).join("")}</div>
      <div class="map-grid">${cells}</div>
    </figure>`;
}

/* ---------- Small pieces ---------- */

/* Every bed is built the same way (2026-12-02 lineup): one-piece top over zoned comfort over zoned coils. */
const BUILD = ["sheet", "zoned", "zoned"];   // top to bottom
function modelIcon() {
  const rows = BUILD.map((form, row) => {
    const y = 1 + row * 7;
    return form === "sheet" ? `<rect x="1" y="${y}" width="22" height="5" rx="1.6"/>`
      : [0, 1, 2].map(k => `<rect x="${1 + k * 7.67}" y="${y}" width="6.67" height="5" rx="1.6"/>`).join("");
  }).join("");
  return `<svg class="model-icon" viewBox="0 0 24 22" width="22" height="20" fill="currentColor" aria-hidden="true">${rows}</svg>`;
}

const icon = (build, name) => build.assets?.icons?.[name] ? `<span class="icon" aria-hidden="true">${build.assets.icons[name]}</span>` : "";

/* ---------- The sheet ---------- */

export function sheetHtml(build, words) {
  W = words || WORDS;
  const [modelName, modelWords] = W.models[build.model];
  const names = build.solo ? [build.names[0]] : build.names;
  const madeFor = build.anonymous ? W.title : build.solo ? fill(W.madeFor.one, { a: names[0] }) : fill(W.madeFor.two, { a: names[0], b: names[1] });
  const sleeps = (build.sleeps || []).slice(0, names.length).map((pose, i) => `<span><i class="dot" data-sleeper="${i}"></i>${esc(names[i])}, ${esc(W.sleeps[pose] || pose).toLowerCase()}</span>`).join("");
  const usedFoams = [...new Set((build.solo ? [build.sides[0]] : build.sides).flatMap(s => s.foams))];
  const glossary = ["coil", ...usedFoams, build.top].map(key => `<li><i class="swatch sq" style="background:${key === "coil" ? COLORS.coil.Firm : pieceColor(key === build.top ? COLORS.cover[key] : COLORS[key], key === build.top ? 0.5 : 0.7)}"></i><div><strong>${esc(W.materials[key])}</strong><span>${esc(W.means[key])}</span></div></li>`).join("");
  const store = build.store
    ? `<p class="store-name"><strong>${esc(build.store.name)}</strong></p><p>${esc(build.store.address)}<br>${esc(build.store.city)}, ${esc(build.store.region)} ${esc(build.store.zip)}<br>${esc(build.store.phone)}</p><p class="muted">${esc(W.walkIn)}</p>`
    : `<p>${esc(W.noStore)}</p>`;

  return `
<section class="page page-1">
  <div class="wash" aria-hidden="true"><i class="w1"></i><i class="w2"></i><i class="w3"></i></div>
  <header class="top">
    <div class="logo">${build.assets?.logoSvg || "together bed"}</div>
    <p class="kicker">${esc(W.kicker)} · ${esc(build.date)}</p>
  </header>

  <div class="hero">
    <p class="eyebrow">${esc(madeFor)}</p>
    <h1>${esc(modelName)} <span class="model-tag">${modelIcon(build.model)}<span>${esc(modelWords)}</span></span></h1>
    <p class="facts"><span class="chip">${esc(W.tops[build.top])}</span><span class="chip">${esc(W.sizes[build.size])}</span><span class="chip chip-quiet">${esc(build.solo ? W.sidesLine.one : W.sidesLine.two)}</span></p>
    ${sleeps ? `<p class="sleeps">${sleeps}</p>` : ""}
  </div>

  <div class="bed-art">${blockBedSvg(build)}</div>

  <div class="pattern mold sq">
    <div class="pattern-text">
      <p class="label">${esc(W.pattern)}</p>
      <p class="code num${build.code.length > 15 ? " long" : ""}">${esc(build.code)}</p>
      <p class="note">${esc(W.patternNote)}</p>
    </div>
    <div class="qr">${build.qrSvg || ""}<span>${esc(W.scan)}</span></div>
  </div>

  <section class="split">
    <h2>${esc(W.splitTitle)}</h2>
    <div class="split-cols">
      <div class="split-col">${icon(build, "support")}<div><h3>${esc(W.support.title)}</h3><p>${esc(W.support.body)}</p></div></div>
      <div class="split-col">${icon(build, "comfort")}<div><h3>${esc(W.comfort.title)}</h3><p>${esc(W.comfort.body)}</p></div></div>
    </div>
    <p class="suit">${esc(W.suit)}</p>
  </section>
  <footer class="foot"><span>together bed</span><span>${esc(build.code)}</span><span>1 / 2</span></footer>
</section>

<section class="page page-2">
  <header class="top top-small">
    <div class="logo logo-small">${build.assets?.logoSvg || "together bed"}</div>
    <p class="kicker">${esc(modelName)} · ${esc(W.tops[build.top])} · ${esc(W.sizes[build.size])} · ${esc(build.code)}</p>
  </header>

  <section class="layers">
    <h2>${esc(W.layersTitle)}</h2>
    <p class="muted">${esc(W.layersIntro)}</p>
    <div class="maps">
      <div class="map-key" aria-hidden="true"><span class="key-spacer"></span>${W.zones.map(z => `<span>${esc(z)}</span>`).join("")}</div>
      <div class="map-row">${["top", "comfort", "support"].map(layer => layerMap(build, layer)).join("")}</div>
    </div>
  </section>

  <section class="glossary">
    <h2>${esc(W.materialsTitle)}</h2>
    <ul>${glossary}</ul>
  </section>

  <section class="next">
    <h2>${esc(W.nextTitle)}</h2>
    <div class="next-grid">
      <ol class="steps">${W.steps.map(([ic, title, body], i) => `<li>${icon(build, ic)}<div><h3><span class="n">${i + 1}</span>${esc(title)}</h3><p>${esc(body)}</p></div></li>`).join("")}</ol>
      <div class="store mold sq">${icon(build, "pin")}<div><p class="label">${esc(W.storeTitle)}</p>${store}</div></div>
    </div>
  </section>

  <section class="privacy sq">
    ${icon(build, "check")}
    <div><h3>${esc(W.privacyTitle)}</h3><p>${esc(build.anonymous ? W.privacyAnonymous : W.privacy)}</p></div>
  </section>
  ${build.sampleNote ? `<p class="sample-note">${esc(build.sampleNote)}</p>` : ""}
  <footer class="foot"><span>together bed</span><span>${esc(build.link || "")}</span><span>2 / 2</span></footer>
</section>`;
}

/* ---------- Styles: US Letter, two pages, Warm Layers palette, Albert Sans ---------- */

export const SHEET_CSS = `
.fit-sheet {
  --apricot: #E8A875; --rose: #EB86A6; --mulberry: #8E2F5E; --honey: #78C2E8; --lilac: #D199CC; --sky: #78C2E8; --orchid: #D199CC;
  --cream: #FFF7F1; --linen: #F3E8DF; --ink: #231F20; --muted: #6E5A63;
  font-family: "Albert Sans", system-ui, sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact;
  font-size: 9.6pt; line-height: 1.38;
}
.fit-sheet * { box-sizing: border-box; }
.fit-sheet h1, .fit-sheet h2, .fit-sheet h3, .fit-sheet p, .fit-sheet ul, .fit-sheet ol, .fit-sheet figure { margin: 0; padding: 0; }
.fit-sheet .sq { border-radius: 14px; corner-shape: squircle; }
.fit-sheet .num { font-variant-numeric: tabular-nums; }
.fit-sheet .muted { color: var(--muted); }

.page { position: relative; width: 8.5in; height: 11in; overflow: hidden; background: var(--cream); padding: 0.5in 0.6in 0.55in; page-break-after: always; break-after: page; display: flex; flex-direction: column; }
.page:last-child { page-break-after: auto; break-after: auto; }

/* color fills the frame, behind everything, never the hero */
.wash { position: absolute; inset: 0; pointer-events: none; }
.wash i { position: absolute; border-radius: 38%; filter: blur(46px); opacity: 0.55; }
.wash .w1 { width: 4.6in; height: 4.2in; left: -1.2in; top: 2.2in; background: var(--apricot); opacity: 0.34; }
.wash .w2 { width: 4.4in; height: 4in; right: -1.4in; top: 1.4in; background: var(--rose); opacity: 0.26; }
.wash .w3 { width: 5in; height: 3in; right: 0.6in; top: 4.6in; background: var(--lilac); opacity: 0.3; }
.page > :not(.wash) { position: relative; }

.top { display: flex; justify-content: space-between; align-items: center; }
.logo svg { height: 26px; width: 106px; display: block; }
.logo-small svg { height: 18px; width: 73.5px; }
.kicker { font-size: 8.2pt; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); font-weight: 600; }

.hero { margin-top: 0.34in; }
.eyebrow { font-size: 10pt; font-weight: 600; color: var(--mulberry); }
.hero h1 { font-size: 38pt; line-height: 1.02; font-weight: 700; letter-spacing: -0.02em; margin-top: 4px; display: flex; align-items: center; gap: 14px; }
.model-tag { display: inline-flex; align-items: center; gap: 7px; font-size: 11pt; font-weight: 600; letter-spacing: 0; padding: 6px 12px 6px 10px; background: var(--linen); border-radius: 12px; corner-shape: squircle; box-shadow: 3px 3px 7px rgb(166 138 120 / 0.28), -3px -3px 7px rgb(255 255 255 / 0.9); }
.facts { display: flex; gap: 6px; margin-top: 12px; flex-wrap: wrap; align-items: center; }
.chip { font-size: 8.8pt; font-weight: 600; padding: 4px 10px; border-radius: 10px; corner-shape: squircle; background: var(--ink); color: #fff; }
.chip-quiet { background: transparent; color: var(--muted); font-weight: 500; padding-left: 4px; }
.sleeps { display: flex; gap: 18px; margin-top: 12px; font-size: 9pt; color: var(--muted); }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; background: #F7A980; margin-right: 6px; vertical-align: -0.5px; }
.dot[data-sleeper="1"] { background: #F09BB8; }

.bed-art { flex: 1; display: grid; place-items: center; min-height: 0; margin: 0.05in 0 0.08in; }
.sheet-bed { width: 100%; max-width: 6.9in; height: auto; max-height: 4.5in; }

.pattern { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 16px 20px; background: var(--linen); border-radius: 22px; corner-shape: squircle;
  box-shadow: 6px 6px 14px rgb(166 138 120 / 0.3), -6px -6px 14px rgb(255 255 255 / 0.95), inset 0 0 0 1px rgb(255 255 255 / 0.5); }
.label { font-size: 8pt; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; color: var(--muted); }
.pattern .code { font-size: 30pt; font-weight: 700; letter-spacing: 0.06em; line-height: 1.1; margin: 2px 0 4px; white-space: nowrap; }
.pattern .code.long { font-size: 24pt; letter-spacing: 0.04em; }
.pattern .note { max-width: 4.1in; color: var(--muted); font-size: 8.6pt; }
.qr { display: grid; justify-items: center; gap: 4px; font-size: 7.4pt; color: var(--muted); }
.qr svg { width: 1.05in; height: 1.05in; display: block; border-radius: 10px; }

.fit-sheet .split { margin-top: 0.2in; }
.split h2 { font-size: 15pt; font-weight: 700; letter-spacing: -0.01em; }
.fit-sheet .split-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 10px; }
.split-col { display: grid; grid-template-columns: 34px 1fr; gap: 10px; align-items: start; }
.split h3 { font-size: 10.4pt; font-weight: 700; margin-bottom: 2px; }
.split p { color: #3d3438; }
.fit-sheet .suit { margin-top: 12px; font-style: italic; color: var(--muted); }
.icon { display: block; width: 32px; height: 32px; }
.icon svg { width: 100%; height: 100%; display: block; color: var(--ink); }

.foot { position: absolute !important; left: 0.6in; right: 0.6in; bottom: 0.26in; display: flex; justify-content: space-between; font-size: 7.2pt; color: var(--muted); }

/* page 2 */
.page-2 { padding-top: 0.42in; }
.page-2 h2 { font-size: 15pt; font-weight: 700; letter-spacing: -0.01em; margin-bottom: 3px; }
.layers { margin-top: 0.26in; }
.maps { display: grid; grid-template-columns: 0.62in 1fr; gap: 6px; margin-top: 12px; }
.map-key { display: flex; flex-direction: column; font-size: 7.8pt; color: var(--muted); font-weight: 600; }
.map-key span { display: flex; align-items: center; height: 0.78in; margin-bottom: 5px; }
.map-key .key-spacer { height: 64px; margin: 0; }
.map-who { display: grid; grid-template-columns: 1fr 1fr; font-size: 8pt; font-weight: 700; padding: 0 2px 4px; }
.map-who span { text-align: center; }
.map-who .span2 { grid-column: 1 / -1; }
.map-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.map { display: grid; grid-template-rows: 46px 18px auto; }
.map figcaption { display: grid; align-content: end; padding-bottom: 6px; }
.map figcaption strong { font-size: 10.5pt; }
.map figcaption span { font-size: 7.8pt; color: var(--muted); }
.map-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(3, 0.78in); gap: 5px; }
.cell { display: grid; align-content: center; justify-items: center; text-align: center; padding: 6px; border-radius: 12px; corner-shape: squircle;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.6), 2px 3px 6px rgb(120 70 80 / 0.14); }
.cell b { font-size: 9.6pt; }
.cell span { font-size: 7.3pt; line-height: 1.2; }
.cell.is-sheet { border-radius: 16px; }
.cell.is-sheet b { font-size: 11pt; }
.cell.is-sheet span { font-size: 8pt; }
.glossary { margin-top: 0.24in; }
.glossary ul { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 22px; margin-top: 8px; }
.glossary li { display: grid; grid-template-columns: 22px 1fr; gap: 9px; align-items: start; }
.swatch { width: 22px; height: 22px; border-radius: 7px; display: block; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.6); }
.glossary strong { display: block; font-size: 9.2pt; }
.glossary span { color: #3d3438; font-size: 8.6pt; }

.next { margin-top: 0.24in; }
.next-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; margin-top: 10px; align-items: start; }
.steps { list-style: none; display: grid; gap: 10px; }
.steps li { display: grid; grid-template-columns: 32px 1fr; gap: 10px; align-items: start; }
.steps h3 { font-size: 10pt; font-weight: 700; display: flex; align-items: center; gap: 6px; }
.steps .n { display: inline-grid; place-items: center; width: 16px; height: 16px; border-radius: 5px; background: var(--ink); color: #fff; font-size: 7.6pt; }
.steps p { color: #3d3438; font-size: 8.8pt; }
.store { display: grid; grid-template-columns: 30px 1fr; gap: 10px; padding: 14px 16px; background: var(--linen); border-radius: 20px; corner-shape: squircle;
  box-shadow: 5px 5px 12px rgb(166 138 120 / 0.28), -5px -5px 12px rgb(255 255 255 / 0.95); }
.store .icon { width: 28px; height: 28px; }
.store p { font-size: 8.8pt; margin-top: 3px; }
.store .store-name { font-size: 10pt; margin-top: 4px; }

.privacy { margin-top: auto; margin-bottom: 0.18in; display: grid; grid-template-columns: 28px 1fr; gap: 10px; padding: 12px 16px; border-radius: 16px; corner-shape: squircle; background: rgb(183 163 217 / 0.22); }
.privacy .icon { width: 26px; height: 26px; }
.privacy h3 { font-size: 9.6pt; font-weight: 700; }
.privacy p { font-size: 8.4pt; color: #3d3438; }
.sample-note { font-size: 7pt; color: var(--muted); margin-top: -0.1in; margin-bottom: 0.1in; }
`;

/* ---------- The browser part: draw it, print it, take it away ---------- */

/** What the page itself needs while printing: Letter with no margin, and only the sheet on paper. */
const PRINT_CSS = `@page { size: letter; margin: 0; }
@media screen { .fit-sheet-host { position: absolute; left: -200vw; top: 0; width: 8.5in; visibility: hidden; } }
@media print { html, body { margin: 0 !important; padding: 0 !important; background: none !important; } body > :not(.fit-sheet-host) { display: none !important; } }`;

const SHEET_ICONS = ["support", "comfort", "store", "tune", "box", "pin", "check"];

/**
 * Print the build sheet with the browser's own dialog, where "Save as PDF" makes the file on the device.
 * Nothing is sent anywhere: the logo and icons are this site's own files, the QR is drawn in the page.
 * @param build    as above, without qrSvg, link and assets (they are made here)
 * @param options  { toRoot: path from the page to the site root, words: copy.fit.sheet, qr: (code) => Promise<svg markup> }
 */
export async function printSheet(build, { toRoot = "../", words, qr } = {}) {
  const text = path => fetch(new URL(toRoot + path, location.href)).then(reply => (reply.ok ? reply.text() : "")).catch(() => "");
  // every icon keeps its own gradient ids, so two icons on the sheet never share one
  const [logoSvg, qrSvg, ...icons] = await Promise.all([text("img/logo.svg"), qr ? qr(build.code).catch(() => "") : "",
    ...SHEET_ICONS.map(name => text(`img/icons/icon_${name}.svg`).then(svg => svg.replace(/id="/g, `id="${name}-`).replace(/url\(#/g, `url(#${name}-`).replace(/href="#/g, `href="#${name}-`)))]);
  const link = new URL(`${toRoot}build/?code=${encodeURIComponent(build.code)}`, location.href).href.replace(/^https?:\/\//, "");
  const full = { ...build, qrSvg, link, assets: { logoSvg: logoSvg.replace(/<\?xml[^>]*>/, "").replace(/<\/svg>\s*$/, '<use href="#wordmark"/></svg>'),   // img/logo.svg holds the lockup as a symbol
     icons: Object.fromEntries(SHEET_ICONS.map((name, index) => [name, icons[index]])) },
    date: build.date || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) };

  document.querySelector(".fit-sheet-host")?.remove();
  const host = document.createElement("div"), pageStyle = document.createElement("style");
  host.className = "fit-sheet-host";
  host.setAttribute("aria-hidden", "true");
  pageStyle.textContent = PRINT_CSS;
  host.attachShadow({ mode: "open" }).innerHTML = `<style>${SHEET_CSS}</style><div class="fit-sheet">${sheetHtml(full, words)}</div>`;
  document.head.append(pageStyle);
  document.body.append(host);
  const tidy = () => { host.remove(); pageStyle.remove(); };
  window.addEventListener("afterprint", tidy, { once: true });
  try { await document.fonts?.ready; } catch (error) { /* print with the fonts there are */ }
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.print();
  return host;
}
