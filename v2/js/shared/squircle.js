/**
 * Squircles in every browser (Patrick 2026-12-02: "Squircle, Squircle, Squircles").
 * Chrome draws them itself (corner-shape: squircle in the CSS). Safari does not know corner-shape and fell
 * back to plain rounded corners, so here every rounded box gets a true squircle outline drawn as a path:
 * each corner is a superellipse quarter (x⁴ + y⁴ = r⁴, the same curve as corner-shape: squircle), with
 * many small steps so it reads smooth, never faceted. It follows each box's size as it changes.
 *   A box with no shadow or border (photos, plain cards, buttons) is simply cut to the squircle.
 *   A box with a shadow or a border keeps them: its own background, border and inner shadows move into a
 *   layer behind it that is cut to the squircle, and its outer shadow becomes a drop shadow of that shape.
 * Boxes that already draw their outline as a squircle picture (border-image, the molded controls) and
 * round dots are left alone. Add ?squircle=draw to the address to see this path in Chrome too.
 */
const forced = new URLSearchParams(location.search).get("squircle") === "draw";
const native = window.CSS && CSS.supports && CSS.supports("corner-shape", "squircle");

const drawPaths = !native || forced;
start();

function start() {
  const style = document.createElement("style");
  style.textContent = `
[data-sq="cut"] { clip-path: var(--sq-clip); }
[data-sq="layer"] { background: none !important; box-shadow: none !important; border-color: transparent !important;
  -webkit-backdrop-filter: none !important; backdrop-filter: none !important; filter: var(--sq-drop, none); isolation: isolate; }
[data-sq="layer"]::before { content: ""; position: absolute; z-index: -1; pointer-events: none; border-radius: 0 !important;
  inset: calc(-1 * var(--sq-bt, 0px)) calc(-1 * var(--sq-br, 0px)) calc(-1 * var(--sq-bb, 0px)) calc(-1 * var(--sq-bl, 0px));
  background: var(--sq-bg); box-shadow: var(--sq-inset, none); clip-path: var(--sq-clip);
  -webkit-backdrop-filter: var(--sq-blur, none); backdrop-filter: var(--sq-blur, none); }`;
  if (drawPaths) document.head.append(style);

  const seen = new WeakSet();
  const sizes = new ResizeObserver(entries => entries.forEach(entry => draw(entry.target)));
  const SKIP = new Set(["SCRIPT", "STYLE", "LINK", "META", "BR", "svg", "path", "g", "rect", "ellipse", "circle", "OPTION", "SOURCE"]);

  function scan(root) {
    const all = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (const el of [root, ...all]) {
      if (!(el instanceof Element) || seen.has(el) || SKIP.has(el.tagName) || el instanceof SVGElement) continue;
      const css = getComputedStyle(el);
      if (css.borderImageSource !== "none") continue;          // already a squircle picture
      if (!radii(css).some(r => r >= 6)) continue;
      seen.add(el);
      el.sqCss = { borderTopLeftRadius: css.borderTopLeftRadius, borderTopRightRadius: css.borderTopRightRadius, borderBottomRightRadius: css.borderBottomRightRadius, borderBottomLeftRadius: css.borderBottomLeftRadius };
      if (drawPaths) prepare(el, css);
      sizes.observe(el);
    }
  }

  /** Decides how a box gets its squircle (see the top of this file) and moves what needs moving. */
  function prepare(el, css) {
    const replaced = /^(IMG|VIDEO|CANVAS|IFRAME|PICTURE|INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const shadow = css.boxShadow !== "none";
    const border = ["Top", "Right", "Bottom", "Left"].some(side => parseFloat(css[`border${side}Width`]) > 0 && css[`border${side}Style`] !== "none");
    const blur = css.backdropFilter && css.backdropFilter !== "none" ? css.backdropFilter : (css.webkitBackdropFilter && css.webkitBackdropFilter !== "none" ? css.webkitBackdropFilter : "");
    const ownBefore = getComputedStyle(el, "::before").content !== "none";
    const clips = css.overflow !== "visible" || css.overflowX !== "visible";
    if (replaced || ownBefore || (!shadow && !border && !blur)) { el.dataset.sq = "cut"; return; }
    if (clips) {                                                // its content must be cut too: keep the outer shadow as a drop shadow
      el.dataset.sq = "cut";
      const drop = dropShadows(css.boxShadow);
      if (drop && el.parentElement) el.style.filter = "";    // a cut box cannot cast its own shadow; it goes without
      return;
    }
    const s = el.style;
    s.setProperty("--sq-bg", `${css.backgroundImage !== "none" ? css.backgroundImage + ", " : ""}${css.backgroundColor}`);
    const inset = splitShadows(css.boxShadow).filter(one => /\binset\b/.test(one));
    ["Top", "Right", "Bottom", "Left"].forEach(side => {
      const width = parseFloat(css[`border${side}Width`]) || 0;
      if (width && css[`border${side}Style`] !== "none") inset.push(`inset ${side === "Left" ? width : side === "Right" ? -width : 0}px ${side === "Top" ? width : side === "Bottom" ? -width : 0}px 0 0 ${css[`border${side}Color`]}`);
      s.setProperty(`--sq-b${side[0].toLowerCase()}`, `${width}px`);
    });
    if (inset.length) s.setProperty("--sq-inset", inset.join(", "));
    const drop = dropShadows(css.boxShadow);
    if (drop) s.setProperty("--sq-drop", drop);
    if (blur) s.setProperty("--sq-blur", blur);
    if (css.position === "static") s.position = "relative";
    el.dataset.sq = "layer";
  }

  function draw(el) {
    const width = el.offsetWidth, height = el.offsetHeight;
    if (!width || !height) return;
    el.sqOwn = radii(el.sqCss, width, height);
    nest(el);
    if (!drawPaths) return;
    const css = getComputedStyle(el);
    const key = `${width}x${height}:${radii(css, width, height).join()}`;
    if (el.sqKey === key) return;
    el.sqKey = key;
    el.style.setProperty("--sq-clip", `path("${squirclePath(width, height, radii(css, width, height))}")`);
  }

  /* Nested corners (Patrick 2026-12-02): a rounded picture or panel set inside a rounded card, near its corner,
     gets the card's corner less the gap between them, so the two curves run side by side. */
  function nest(el) {
    let card = el.parentElement;
    for (let up = 0; card && up < 3 && !seen.has(card); up++) card = card.parentElement;
    if (!card || !card.sqCss) return;
    card.sqOwn ||= radii(card.sqCss, card.offsetWidth, card.offsetHeight);
    const outer = card.getBoundingClientRect(), inner = el.getBoundingClientRect();
    if (!outer.width || !inner.width) return;
    const gaps = [
      [inner.left - outer.left, inner.top - outer.top], [outer.right - inner.right, inner.top - outer.top],
      [outer.right - inner.right, outer.bottom - inner.bottom], [inner.left - outer.left, outer.bottom - inner.bottom]];
    const own = el.sqOwn, fit = gaps.map(([gx, gy], i) => {
      const cardR = card.sqFit ? card.sqFit[i] : card.sqOwn[i];
      if (!cardR || gx < -0.5 || gy < -0.5 || gx > cardR || gy > cardR || Math.abs(gx - gy) > 6) return own[i];
      return Math.max(2, cardR - (gx + gy) / 2);
    });
    if (fit.every((r, i) => Math.abs(r - own[i]) < 0.5)) return;
    el.sqFit = fit;
    el.style.borderRadius = fit.map(r => `${r.toFixed(1)}px`).join(" ");
    el.style.setProperty("corner-shape", "squircle");
  }

  scan(document.body);
  let pending = 0;
  new MutationObserver(records => {
    if (pending) return;
    pending = setTimeout(() => {
      pending = 0;
      for (const record of records) record.addedNodes.forEach(node => node.nodeType === 1 && scan(node));
      scan(document.body);
    }, 120);
  }).observe(document.body, { childList: true, subtree: true });
}

/** The four corner sizes in pixels (top left, top right, bottom right, bottom left), never more than half a side. */
function radii(css, width = 1e5, height = 1e5) {
  const sides = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"];
  return sides.map(name => {
    const value = css[name] || "0";
    const first = value.split(" ")[0];
    const r = first.endsWith("%") ? parseFloat(first) / 100 * Math.min(width, height) : parseFloat(first) || 0;
    return Math.max(0, Math.min(r, width / 2, height / 2));
  });
}

/** A squircle outline: straight sides, and each corner a superellipse quarter drawn in 24 small steps. */
export function squirclePath(width, height, [tl, tr, br, bl]) {
  const STEPS = 24, points = [];
  const corner = (cx, cy, r, from) => {
    if (!r) { points.push([cx, cy]); return; }
    for (let i = 0; i <= STEPS; i++) {
      const angle = from + (i / STEPS) * (Math.PI / 2);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      // x⁴ + y⁴ = 1: the superellipse that corner-shape: squircle draws
      points.push([cx + r * Math.sign(cos) * Math.sqrt(Math.abs(cos)), cy + r * Math.sign(sin) * Math.sqrt(Math.abs(sin))]);
    }
  };
  corner(tl ? tl : 0, tl ? tl : 0, tl, Math.PI);                       // top left, from its left side to its top
  corner(width - tr, tr, tr, -Math.PI / 2);                            // top right
  corner(width - br, height - br, br, 0);                              // bottom right
  corner(bl, height - bl, bl, Math.PI / 2);                            // bottom left
  return "M" + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
}

function splitShadows(value) {
  if (!value || value === "none") return [];
  const out = []; let depth = 0, last = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")") depth--;
    else if (value[i] === "," && !depth) { out.push(value.slice(last, i).trim()); last = i + 1; }
  }
  out.push(value.slice(last).trim());
  return out;
}

/** The outer box shadows as drop shadows of the squircle (a drop shadow has no spread, so a softer, smaller blur stands in). */
function dropShadows(value) {
  const parts = splitShadows(value).filter(one => !/\binset\b/.test(one)).map(one => {
    const color = (one.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}|\b[a-z]+\b(?![-(])/i) || ["rgba(0,0,0,0.2)"])[0];
    const numbers = one.replace(color, "").match(/-?[\d.]+px|\b0\b/g) || [];
    const [x = "0", y = "0", blur = "0", spread = "0"] = numbers.map(n => parseFloat(n));
    if (Math.abs(spread) > 60) return "";                       // a page-wide dim or a ring, not a shadow
    const soft = Math.max(0, blur + Math.min(0, spread)) * 0.5;
    return `drop-shadow(${x}px ${y + Math.min(0, spread) * 0.3}px ${soft.toFixed(1)}px ${color})`;
  }).filter(Boolean);
  return parts.join(" ");
}
