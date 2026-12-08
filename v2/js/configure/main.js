/**
 * Customize your own (configure/): the bed built by hand, one card at a time (Patrick, 2026-12-02).
 *
 *   Start      Start fresh, start from your fitting (if this browser tab has one), or start from someone
 *              like you (the twelve body types). No fitting yet: a link to get fitted.
 *   The cards  Top, the feel zone by zone, the support zone by zone, then each zone with its picks and a
 *              foam swap. The card flips to the next one and back. Everything stays on this one page.
 *   The bed    Nothing is built before a path is picked. Then glass cubes: the layers stay lifted apart while
 *              they are set (the comfort blocks sit down on the coils for the feel, and lift off them for
 *              the support), and everything closes at the end under a top you can still see through.
 *   One or two One sleeper: every change is the whole bed. "Add a partner's side" opens a second set of
 *              cards on the same screen for the other side.
 *   The end    The glass bed closes. A beat later the real bed is built from the same choices (./real-bed.js,
 *              the 3D model), and "Look inside" opens it up to turn by hand.
 *   The price  Not shown until a path is picked. Then it follows every pick.
 *
 * The build is kept for this tab only (session storage). Nothing is sent anywhere.
 * The logic is in ./builder.js; the words are in data/pages.json ("customizePage"), stamped into the page.
 */
import { saveState, readState, clearState } from "../shared/storage.js";
import { showBlockBed, clearBlockBed } from "../shared/block-bed.js";
import { addLine } from "../shared/cart-store.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { MODELS, foamColor, coilColor, topColor } from "../shared/lineup.js";
import { newBuild, validBuild, withStart, withTop, withSize, withFoam, withLevel, withPartner, withStep, stepsFor, sideLevel, lineOf, priceOf, topAdd, foamAdd, patternOf, supportNote, layersShown } from "./builder.js";
import { siteUrl } from "../shared/paths.js";

const STORE = "customize";
const data = JSON.parse(document.getElementById("customize-data").textContent), text = data.text;
const root = document.querySelector("[data-cz]");
const bedHolder = root.querySelector("[data-bed]"), priceBox = root.querySelector("[data-price]"), tabsBox = root.querySelector("[data-tabs]"), foot = root.querySelector("[data-foot]");
const panels = [...root.querySelectorAll("[data-panel]")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const fill = (words, values) => words.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole);
const headline = words => escapeHtml(words).replace(/\*(.+?)\*/g, "<strong>$1</strong>");
const money = dollars => "$" + Math.round(dollars).toLocaleString("en-US");

let build = (saved => (validBuild(saved) ? saved : newBuild()))(readState(STORE, null));
/** What each panel is showing besides the build: the grid of people to start from, and whether zones are set one by one. */
const view = [{ picking: false, figure: "w", zones: {} }, { picking: false, figure: "w", zones: {} }];
let fitting = null;        // a finished fitting found in this tab: { names, solo, top, size, sides: [{ levels, foams }] }
let topDown = build.started[0];   // the top joins the bed a beat after the blocks have landed

const nameOf = side => build.sides[side].name || text.sleepers[side];
const lineById = id => data.lines.find(line => line.id === id);
const foamLabel = foam => data.foams.find(each => each.id === foam)?.label || foam;

/* ---------- The fitting, if there is one in this tab ---------- */

/** A finished Sleep Fit in this tab becomes a way to start. Its engine is only loaded when there is one. */
async function findFitting() {
  const flow = readState("fit-flow", null);
  if (!flow || !(flow.screen === "result" || flow.resume === "result") || flow.manual || flow.skipped) return;
  try {
    const [{ buildBed }, { foamsFor, lineIdOf }, { isSolo }, { loadJson }] = await Promise.all([import("../fit-page/build-bed.js"), import("../fit-page/foams.js"), import("../fit-page/flow.js"), import("../shared/load-json.js")]);
    const [beds, presets] = await Promise.all([loadJson("data/beds.json"), loadJson("data/fit-presets.json")]);
    const bed = buildBed({ ...flow, screen: "result" }, { ...beds, bodies: presets.bodies });
    const pickedFlow = { ...flow, model: { ...(flow.model || {}), bed: bed.line.slug } };
    fitting = {
      names: flow.names || ["", ""], solo: isSolo(flow), top: lineIdOf(pickedFlow) || bed.line.id, size: flow.model?.size || "Q",
      sides: [0, 1].map(side => ({ levels: { support: bed.sides[side].support, comfort: bed.sides[side].comfort }, foams: foamsFor(pickedFlow, side) }))
    };
    render();
  } catch (error) { /* no fitting to offer: the other ways to start are still there */ }
}

/* ---------- The cards ---------- */

const optionHtml = ({ name, value, checked, title, body, tag, extra = "", swatch = "" }) => `
  <label class="choice cz-choice sq"><input type="radio" name="${name}" value="${escapeHtml(value)}"${checked ? " checked" : ""}>
    <strong>${swatch}${escapeHtml(title)}</strong>${body ? `<span>${escapeHtml(body)}</span>` : ""}
    ${tag || extra ? `<span class="cz-tags">${tag ? `<b class="cz-add num">${escapeHtml(tag)}</b>` : ""}${extra}</span>` : ""}</label>`;
const recommended = `<b class="cz-rec">${escapeHtml(text.recommended)}</b>`;
const swatchHtml = color => `<i class="cz-swatch" style="--c:${color}" aria-hidden="true"></i>`;
const addWords = (amount, perSide) => (amount ? fill(perSide ? text.price.addSide : text.price.add, { amount: money(amount) }) : text.price.included);

const segHtml = ({ name, options, value, label, extra = "" }) => `
  <div class="seg-row well" style="--seg-count:${options.length}" role="group" aria-label="${escapeHtml(label)}"${extra}>${options.map(option =>
    `<label class="seg"><input type="radio" name="${name}" value="${escapeHtml(option.id)}"${option.id === value ? " checked" : ""}${option.off ? " disabled" : ""}><span class="sq">${escapeHtml(option.label)}${option.rec ? '<i class="cz-dot" aria-hidden="true"></i>' : ""}</span></label>`).join("")}</div>`;

function startCard(side) {
  const words = side === 0 ? text.start : text.partnerStart, first = build.sides[0];
  const fitName = fitting?.names[side], fitted = fitting && (side === 0 || !fitting.solo);
  const row = (id, title, body, icon) => `<button class="choice cz-choice cz-start sq" type="button" data-start="${id}"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span></button>`;
  return `
    <p class="cz-eyebrow">${escapeHtml(words.eyebrow)}</p>
    <h2 class="cz-title" tabindex="-1">${headline(words.headline)}</h2>
    <p class="cz-lede">${escapeHtml(words.lede)}</p>
    <div class="field cz-name"><label for="cz-name-${side}">${escapeHtml(words.name)}</label><input id="cz-name-${side}" name="name" type="text" autocomplete="off" maxlength="20" value="${escapeHtml(build.sides[side].name)}">${side === 0 ? `<span class="field-hint">${escapeHtml(text.start.nameHint)}</span>` : ""}</div>
    <div class="choices cz-starts">
      ${fitted ? row("fitting", fitName ? fill(words.fitting.title, { name: fitName }) : words.fitting.titleNoName, words.fitting.body) : ""}
      ${side === 0 ? row("fresh", words.fresh.title, words.fresh.body) : row("same", first.name ? fill(words.same.title, { name: first.name }) : words.same.titleNoName, words.same.body)}
      ${row("preset", words.preset.title, words.preset.body)}
    </div>
    ${side === 0 && !fitted ? `<p class="cz-unsure">${escapeHtml(text.start.unsure)} <a href="${siteUrl("fit/")}">${escapeHtml(text.start.unsureLink)}</a></p>` : ""}`;
}

function presetsCard(side) {
  const words = text.presets, figure = view[side].figure;
  return `
    <button class="cz-chip" type="button" data-presets="close">${escapeHtml(words.back)}</button>
    <h2 class="cz-title" tabindex="-1">${headline(side === 0 ? words.headline : words.headlinePartner)}</h2>
    ${segHtml({ name: "figure", label: words.figure, value: figure, options: Object.entries(words.figures).map(([id, label]) => ({ id, label })) })}
    <div class="cz-people">${data.bodies.map(body => { const person = body.people[figure];
      return `<button class="choice cz-person sq" type="button" data-person="${body.id}"><img src="${escapeHtml(siteUrl(person.img))}" alt="" width="90" height="180" loading="lazy"><strong>${escapeHtml(person.name)}</strong><span>${escapeHtml(body.type)}</span></button>`; }).join("")}</div>`;
}

/** The top of a step card: whose side, where it started, which step. */
function stepHead(side, step) {
  const steps = stepsFor(side).filter(each => each !== "done"), at = steps.indexOf(step), own = build.sides[side];
  const from = own.from === "preset" ? fill(text.from.preset, { name: own.like || "" }) : text.from[own.from] || "";
  return `
    <div class="cz-head">
      <p class="cz-who"><i class="cz-side-dot" data-side="${side}" aria-hidden="true"></i><b>${escapeHtml(build.partner || own.name ? nameOf(side) : text.start.eyebrow)}</b>${from ? `<span>${escapeHtml(from)}</span>` : ""}</p>
      <ol class="cz-steps" aria-label="${escapeHtml(fill(text.stepOf, { n: at + 1, total: steps.length }))}">${steps.map((each, index) =>
        `<li><button type="button" data-goto="${each}"${index === at ? ' aria-current="step"' : ""}${index < at ? ' class="is-done"' : ""}><span>${index + 1}</span>${escapeHtml(text.steps[each])}</button></li>`).join("")}</ol>
    </div>`;
}

function stepFoot(side, step) {
  const steps = stepsFor(side), at = steps.indexOf(step), last = steps[at + 1] === "done";
  return `<div class="cz-nav">
      ${at > 0 ? `<button class="cz-chip" type="button" data-move="-1">${escapeHtml(text.back)}</button>` : `<button class="cz-chip" type="button" data-restart-side>${escapeHtml(text.back)}</button>`}
      <button class="btn" type="button" data-move="1">${escapeHtml(text.next)}</button>
    </div>`;
}

/** The size picked, as data/beds.json describes it. */
const sizeNow = () => data.sizes.find(size => size.id === build.size) || data.sizes[0];

function topCard(side) {
  const words = text.top, sizes = data.sizes.map(size => ({ id: size.id, label: size.short || size.label, off: size.sides === 1 && build.partner }));
  return `${stepHead(side, "top")}
    <h2 class="cz-title" tabindex="-1">${headline(words.headline)}</h2>
    <p class="cz-lede">${escapeHtml(words.body)}</p>
    <div class="choices">${data.lines.map(line => optionHtml({
      name: "top", value: line.id, checked: build.top === line.id, title: words.options[line.id].title, body: words.options[line.id].body,
      tag: addWords(topAdd(line.id, data.pricing, sizeNow())), swatch: swatchHtml(topColor(line.id)) })).join("")}</div>
    <fieldset class="seg-group cz-size"><legend>${escapeHtml(words.size)}</legend>${segHtml({ name: "size", label: words.size, value: build.size, options: sizes })}<p class="cz-size-note num">${escapeHtml(sizeNow().note || "")}</p></fieldset>
    ${stepFoot(side, "top")}`;
}

/** One question per zone, head to toe. A recommended answer (from a fitting or a preset) carries a dot. */
const zoneRows = (layer, questions, options, values, fit) => `<div class="cz-zones">${questions.map((question, at) => `
    <fieldset class="seg-group cz-zone" data-zone="${at}"><legend>${escapeHtml(question)}</legend>${segHtml({ name: `${layer}-${at}`, label: question, value: values[at], options: options.map(option => ({ ...option, rec: fit?.[at] === option.id })) })}</fieldset>`).join("")}</div>`;

function feelCard(side) {
  const words = text.feel, own = build.sides[side], one = sideLevel(own, "comfort"), levels = COMFORT_LEVELS.map(level => ({ id: level, label: level }));
  return `${stepHead(side, "feel")}
    <h2 class="cz-title" tabindex="-1">${headline(words.headline)}</h2>
    <p class="cz-lede">${escapeHtml(words.body)}</p>
    <fieldset class="seg-group cz-all"><legend>${escapeHtml(words.all)}</legend>${segHtml({ name: "comfort-all", label: words.all, value: one || "", options: levels })}</fieldset>
    ${zoneRows("comfort", words.questions, levels, own.comfort, own.fit?.comfort)}
    ${stepFoot(side, "feel")}`;
}

/** Support is always set zone by zone (Patrick, 2026-12-02). */
function supportCard(side) {
  const words = text.support, own = build.sides[side], note = supportNote(own);
  return `${stepHead(side, "support")}
    <h2 class="cz-title" tabindex="-1">${headline(words.headline)}</h2>
    <p class="cz-lede">${escapeHtml(words.body)}</p>
    ${zoneRows("support", words.questions, SUPPORT_LEVELS.map(level => ({ id: level, label: words.answers[level] || level })), own.support, own.fit?.support)}
    ${note ? `<p class="cz-note" role="status">${escapeHtml(words[note])}</p>` : ""}
    ${stepFoot(side, "support")}`;
}

const listed = values => [...new Set(values)];
function doneCard(side) {
  const words = text.done, own = build.sides[side], size = sizeNow();
  const title = !build.partner ? words.headlineSolo : own.name ? fill(words.headline, { name: own.name }) : side === 0 ? words.headlineYou : fill(words.headline, { name: text.sleepers[1] });
  const blocks = build.partner || size.sides === 1 ? 1 : 2;   // one sleeper's zone is that zone on both sides
  const foamOptions = data.foams.map(foam => ({ id: foam.id, label: words.foamShort[foam.id] || foam.label }));
  const change = (step, label) => `<button class="cz-chip" type="button" data-goto="${step}">${escapeHtml(label)}</button>`;
  return `
    <p class="cz-who"><i class="cz-side-dot" data-side="${side}" aria-hidden="true"></i><b>${escapeHtml(nameOf(side))}</b></p>
    <h2 class="cz-title" tabindex="-1">${headline(title)}</h2>
    <p class="cz-lede">${escapeHtml(words.body)}</p>
    <div class="cz-top-row"><span>${swatchHtml(topColor(build.top))}<b>${escapeHtml(text.top.options[build.top].title)}</b></span>${side === 0 ? change("top", words.changeTop) : `<span class="cz-shared">${escapeHtml(fill(text.top.shared, { name: nameOf(0), top: text.top.options[build.top].title }))}</span>`}</div>
    <ol class="cz-each">${text.zones.map((zone, at) => `
      <li class="cz-each-zone">
        <h3>${swatchHtml(foamColor(own.foams[at], own.comfort[at]))}${escapeHtml(zone)}</h3>
        <dl><div><dt>${escapeHtml(words.feel)}</dt><dd>${escapeHtml(own.comfort[at])}</dd></div><div><dt>${escapeHtml(words.support)}</dt><dd>${escapeHtml(text.support.answers[own.support[at]] || own.support[at])}</dd></div></dl>
        <fieldset class="seg-group cz-swap"><legend>${escapeHtml(words.foam)}</legend>${segHtml({ name: `foam-${at}`, label: `${zone}: ${words.foam}`, value: own.foams[at], options: foamOptions })}</fieldset>
      </li>`).join("")}</ol>
    <p class="cz-zone-price num">${escapeHtml(data.foams.map(foam => fill(words.foamPrice, { foam: words.foamShort[foam.id] || foam.label, price: addWords(foamAdd(foam.id, data.pricing, size) * blocks).toLowerCase() })).join(" · "))} ${escapeHtml(words.aBlock)}</p>
    <div class="cz-chips">${change("feel", words.changeFeel)}${change("support", words.changeSupport)}</div>`;
}

const CARDS = { start: startCard, presets: presetsCard, top: topCard, feel: feelCard, support: supportCard, done: doneCard };
const ORDER = ["start", "presets", "top", "feel", "support", "done"];
const cardOf = side => (build.started[side] ? build.step[side] : view[side].picking ? "presets" : "start");

/**
 * Show a panel's card. A different card flips in (forward or back); the same card is redrawn in place and the
 * control being used keeps the keyboard.
 */
function showCard(side, { focusTitle = false } = {}) {
  const panel = panels[side], flip = panel.querySelector("[data-flip]"), faces = [...flip.querySelectorAll("[data-face]")];
  const card = cardOf(side), was = flip.dataset.card;
  let front = Number(flip.dataset.front || 0);
  if (was === card) {
    const active = document.activeElement, held = faces[front].contains(active) && active.name ? { name: active.name, value: active.value, type: active.type } : null;
    const caret = held && active.type === "text" ? active.selectionStart : null;
    if (held?.type === "text") return;   // typing a name: nothing on this card depends on it
    faces[front].innerHTML = CARDS[card](side);
    if (held) faces[front].querySelector(`[name="${held.name}"]${held.type === "radio" ? `[value="${CSS.escape(held.value)}"]` : ""}`)?.focus({ preventScroll: true });
    return caret;
  }
  const first = was === undefined, dir = first || ORDER.indexOf(card) >= ORDER.indexOf(was) ? 1 : -1;
  const next = first ? front : 1 - front;
  faces[next].innerHTML = CARDS[card](side);
  faces[next].inert = false;
  faces[next].classList.remove("is-away");
  flip.dataset.card = card;
  flip.dataset.front = next;
  if (!first) {
    const old = faces[front];
    old.inert = true;
    const turn = Number(flip.dataset.turn || 0) + dir;
    flip.dataset.turn = turn;
    flip.style.setProperty("--turn", turn);
    const settle = () => { if (Number(flip.dataset.front) === next) { old.classList.add("is-away"); old.innerHTML = ""; } };
    calm.matches ? settle() : setTimeout(settle, 620);
  }
  if (focusTitle) faces[next].querySelector(".cz-title")?.focus({ preventScroll: true });
  // A new card starts at its top: on a phone the last card may have been scrolled half way down
  if (!first && Math.abs(panel.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).scrollMarginTop)) > 24 && panel.getBoundingClientRect().top < parseFloat(getComputedStyle(panel).scrollMarginTop)) panel.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
}

/* ---------- The bed, the price and the rest of the screen ---------- */

function drawBed(pop) {
  const started = build.started[0], card = cardOf(build.showing);
  if (!started) { clearBlockBed(bedHolder); return; }   // no bed until a path is picked
  const shown = [0, 1].map(side => layersShown(build, build.partner ? side : 0));
  const open = { top: "top", feel: "comfort", support: "support" }[card];   // the layer being set is in clear view
  showBlockBed(bedHolder, {
    model: lineOf(build), sides: build.sides, solo: !build.partner, flights: true, size: sizeNow(),
    shown: { support: shown.map(each => each.comfort), comfort: shown.map(each => each.comfort) },   // the coils arrive with the comfort blocks, so nothing ever floats
    focus: build.partner ? build.showing : null,
    top: topDown ? MODELS[build.top].top : null, topColor: topColor(build.top), etched: true,
    open,
    pop, names: build.partner ? [nameOf(0), nameOf(1)] : [],
    words: { layers: text.bed.layers, foams: Object.fromEntries(data.foams.map(foam => [foam.id, foam.label])), coils: text.bed.coils, topNote: "" }
  });
}

let lastPrice = null;
function drawPrice() {
  const cost = priceOf(build, data.pricing, data.sizes), line = lineById(lineOf(build));
  const foams = listed(build.sides.flatMap(side => side.foams)).map(foamLabel).join(" + ");
  const started = build.started[0];
  if (!started) { priceBox.innerHTML = ""; lastPrice = null; return; }
  priceBox.innerHTML = `
    <p class="cz-price-what"><b>${escapeHtml(started ? text.top.options[build.top].title : line.name)}</b><span>${escapeHtml(started ? `${foams} · ${cost.size.label}` : cost.size.label)}</span></p>
    <p class="cz-price-now"><span>${escapeHtml(text.price.label)}</span><b class="num${lastPrice !== null && lastPrice !== cost.price ? " is-tick" : ""}" data-dir="${cost.price < lastPrice ? "down" : "up"}">${money(cost.price)}</b></p>`;
  lastPrice = cost.price;
}

function drawTabs() {
  tabsBox.hidden = !build.partner;
  if (!build.partner) { tabsBox.innerHTML = ""; return; }
  tabsBox.innerHTML = segHtml({ name: "showing", label: text.partner.tabs, value: String(build.showing), options: [0, 1].map(side => ({ id: String(side), label: nameOf(side) })) });
}

const allDone = () => build.started[0] && build.step[0] === "done" && (!build.partner || (build.started[1] && build.step[1] === "done"));
function drawFoot() {
  const words = text.finish, done = allDone(), code = done ? patternOf(build) : null;
  foot.innerHTML = `
    ${build.started[0] ? `<div class="cz-partner">${build.partner
      ? `<button class="cz-chip" type="button" data-partner="off">${escapeHtml(text.partner.remove)}</button>`
      : `<button class="cz-chip" type="button" data-partner="on">${escapeHtml(text.partner.add)}</button><span>${escapeHtml(text.partner.addNote)}</span>`}</div>` : ""}
    ${done ? `<div class="cz-finish mold sq">
      <p class="cz-pattern"><span>${escapeHtml(words.pattern)}</span><a class="num" href="${siteUrl("build/?code=")}${code}">${code}</a></p>
      <p class="cz-pattern-note">${escapeHtml(words.patternNote)}</p>
      <button class="btn" type="button" data-add>${escapeHtml(words.add)} · ${money(priceOf(build, data.pricing, data.sizes).price)}</button>
      <p class="cz-finish-links"><a class="cz-chip" href="${siteUrl("build/?code=")}${code}">${escapeHtml(words.see)}</a><button class="cz-chip" type="button" data-restart>${escapeHtml(words.restart)}</button></p>
    </div>` : build.partner && build.started[0] && build.step[0] === "done" ? `<p class="cz-waiting">${escapeHtml(build.sides[1].name ? fill(text.done.waiting, { name: build.sides[1].name }) : text.done.waitingNoName)}</p>` : ""}
    ${build.started[0] && !done ? `<p class="cz-finish-links"><button class="cz-chip" type="button" data-restart>${escapeHtml(words.restart)}</button></p>` : ""}`;
}

/* ---------- The real bed, at the end ---------- */

const realBox = root.querySelector("[data-real]"), viewBox = root.querySelector("[data-view]");
/** view: "glass" (the cubes) or "real" (the 3D model); open: its layers lifted apart; scene: ./real-bed.js once loaded. */
const real = { view: "glass", open: false, scene: null, loading: false, failed: false, wasDone: false, timer: null };

const realColors = () => {
  const side = at => build.sides[build.partner ? at : 0];
  return { foams: [0, 1].map(at => side(at).foams.map((foam, zone) => foamColor(foam, side(at).comfort[zone]))), coils: [0, 1].map(at => side(at).support.map(coilColor)), top: topColor(build.top) };
};

/** Switch to the real bed and build it piece by piece. The 3D code and model load now, the first time. */
async function showReal() {
  real.view = "real";
  if (!real.scene && !real.failed) {
    real.loading = true;
    drawView();
    try {
      const { createRealBed } = await import("./real-bed.js");
      const scene = createRealBed(realBox.querySelector("canvas"));
      await scene.ready;
      real.scene = scene;
    } catch { real.failed = true; real.view = "glass"; }
    real.loading = false;
  }
  if (real.scene && allDone() && real.view === "real") { real.scene.setColors(realColors()); real.scene.setOpen(real.open); real.scene.build(); }
  drawView();
}

function drawView() {
  const done = allDone();
  if (done && !real.wasDone) { clearTimeout(real.timer); real.timer = setTimeout(() => { if (allDone()) showReal(); }, calm.matches ? 0 : 2100); }   // the glass bed closes first
  if (!done) { clearTimeout(real.timer); real.view = "glass"; real.open = false; }
  real.wasDone = done;
  const on = done && real.view === "real";
  root.classList.toggle("shows-real", on);
  realBox.hidden = !on;
  viewBox.hidden = !done;
  if (!done) { viewBox.innerHTML = ""; return; }
  if (on) real.scene?.setColors(realColors());
  const words = text.real, held = viewBox.contains(document.activeElement) ? document.activeElement : null;
  const key = (label, items) => `<li><b>${escapeHtml(label)}</b>${items.map(([color, name]) => `<span>${swatchHtml(color)}${escapeHtml(name)}</span>`).join("")}</li>`;
  const sides = build.partner ? build.sides : [build.sides[0]];
  viewBox.innerHTML = `
    ${segHtml({ name: "view", label: words.label, value: on ? "real" : "glass", options: Object.entries(words.views).map(([id, label]) => ({ id, label })) })}
    ${real.failed ? `<p class="cz-view-note">${escapeHtml(words.failed)}</p>` : real.loading ? `<p class="cz-view-note">${escapeHtml(words.loading)}</p>` : on ? `
    <p class="cz-view-row"><button class="cz-chip" type="button" data-inside aria-pressed="${real.open}">${escapeHtml(real.open ? words.close : words.open)}</button><span class="cz-view-note">${escapeHtml(words.hint)}${sizeNow().id === "Q" ? "" : ` ${escapeHtml(words.queen)}`}</span></p>
    ${real.open ? `<ul class="cz-key">
      ${key(words.top, [[topColor(build.top), text.top.options[build.top].title]])}
      ${key(words.comfort, listed(sides.flatMap(side => side.foams)).map(foam => [foamColor(foam), foamLabel(foam)]))}
      ${key(words.coils, SUPPORT_LEVELS.filter(level => sides.some(side => side.support.includes(level))).map(level => [coilColor(level), text.support.answers[level] || level]))}
    </ul>` : ""}` : ""}`;
  if (held) (held.name ? viewBox.querySelector(`[name="${held.name}"]:checked`) : viewBox.querySelector("[data-inside]"))?.focus({ preventScroll: true });
}

function render({ pop, focusSide = null } = {}) {
  root.classList.toggle("has-partner", build.partner);
  root.classList.toggle("is-started", build.started[0]);
  root.dataset.showing = build.showing;
  panels[1].hidden = !build.partner;
  for (const side of build.partner ? [0, 1] : [0]) showCard(side, { focusTitle: focusSide === side });
  panels.forEach((panel, side) => panel.classList.toggle("is-showing", side === build.showing));
  drawBed(pop);
  drawPrice();
  drawTabs();
  drawFoot();
  drawView();
  saveState(STORE, build);
}

/* ---------- What the visitor does ---------- */

/** Begin a side. The blocks fly in first; the top comes down once they have landed. */
function begin(side, start) {
  const name = build.sides[side].name;
  const first = !build.started[0];
  build = withStart(build, side, start);
  build.sides[side].name = start.name || name;
  if (start.like) build.sides[side].like = start.like;
  if (!build.partner) build.sides[1] = { ...build.sides[0] };
  view[side].picking = false;
  if (first) topDown = true;
  render({ focusSide: side });
}

function startFrom(side, how) {
  if (how === "preset") { view[side].picking = true; render({ focusSide: side }); return; }
  if (how === "fitting" && fitting) {
    if (side === 0 && !fitting.solo) {   // a fitting for two brings both sides with it
      build = withPartner(build, true);
      build = withStart(build, 1, { from: "fitting", name: fitting.names[1], ...fitting.sides[1] });
      build = withStep({ ...build, showing: 0 }, 1, "done");
    }
    begin(side, { from: "fitting", name: fitting.names[side], top: fitting.top, size: fitting.size, ...fitting.sides[side] });
    return;
  }
  if (how === "same") { begin(side, { from: "same", levels: { support: build.sides[0].support, comfort: build.sides[0].comfort }, foams: build.sides[0].foams }); build.sides[side].fit = null; return; }
  begin(side, { from: "fresh" });
}

function restart() {
  clearState(STORE);
  build = newBuild();
  view.forEach(each => { each.picking = false; each.zones = {}; });
  lastPrice = null; topDown = false;
  clearBlockBed(bedHolder);
  render({ focusSide: 0 });
}

function toast(html) {
  let box = document.querySelector(".toast");
  if (!box) { box = document.createElement("div"); box.className = "toast"; box.setAttribute("role", "status"); document.body.append(box); }
  box.innerHTML = html;
  box.hidden = false;
  clearTimeout(box.timer);
  box.timer = setTimeout(() => { box.hidden = true; }, 4200);
}

function addToCart() {
  const line = lineById(lineOf(build)), cost = priceOf(build, data.pricing, data.sizes), code = patternOf(build);
  addLine({
    key: `bed|${code}|${cost.size.id}`, kind: "bed", code, where: line.where,
    name: fill(data.cart.name, { name: line.name, code: data.codes[line.id] }),
    option: fill(data.cart.option, { size: cost.size.label, top: data.tops[line.top] || line.top }),
    price: cost.price, url: `beds/${line.slug}/`
  });
  toast(`${escapeHtml(text.finish.added)} <a href="${siteUrl("cart/index.html")}">${escapeHtml(text.finish.seeCart)}</a>`);
}

const sideOf = element => { const panel = element.closest("[data-panel]"); return panel ? Number(panel.dataset.panel) : build.showing; };

root.addEventListener("click", event => {
  const target = event.target.closest("button, a");
  if (!target || !root.contains(target)) return;
  const side = sideOf(target), inPanel = Boolean(target.closest("[data-panel]"));
  if (inPanel && build.showing !== side) build = { ...build, showing: side };
  if (target.dataset.start) startFrom(side, target.dataset.start);
  else if (target.dataset.presets === "close") { view[side].picking = false; render({ focusSide: side }); }
  else if (target.dataset.person) {
    const body = data.bodies.find(each => String(each.id) === target.dataset.person), person = body.people[view[side].figure];
    begin(side, { from: "preset", like: person.name, levels: { support: body.support, comfort: body.comfort } });
  }
  else if (target.dataset.move) { build = withStep(build, side, Number(target.dataset.move)); render({ focusSide: side }); }
  else if (target.dataset.goto) { build = withStep(build, side, target.dataset.goto); render({ focusSide: side }); }
  else if ("restartSide" in target.dataset) {
    const started = [...build.started]; started[side] = false;
    build = { ...build, started };
    if (side === 0 && !build.partner) { restart(); return; }
    render({ focusSide: side });
  }
  else if (target.dataset.partner) { build = withPartner(build, target.dataset.partner === "on"); view[1].picking = false; render({ focusSide: build.partner ? 1 : 0 }); }
  else if ("inside" in target.dataset) { real.open = !real.open; real.scene?.setOpen(real.open); drawView(); }
  else if ("add" in target.dataset) addToCart();
  else if ("restart" in target.dataset) restart();
  else if (inPanel) render();
});

root.addEventListener("change", event => {
  const input = event.target, side = sideOf(input), { name, value } = input;
  if (input.closest("[data-panel]") && build.showing !== side) build = { ...build, showing: side };
  const zone = Number(name.split("-")[1]);
  let pop;
  if (name === "view") { if (value === "real") showReal(); else { real.view = "glass"; drawView(); } return; }
  if (name === "showing") { build = { ...build, showing: Number(value) }; }
  else if (name === "figure") { view[side].figure = value; }
  else if (name === "top") { build = withTop(build, Number(value)); }
  else if (name === "size") { build = withSize(build, value); }
  else if (name.startsWith("foam-")) { build = withFoam(build, side, value, zone); pop = { side, layer: "comfort", zone }; }
  else if (name.startsWith("support-")) { build = withLevel(build, side, "support", zone, value); pop = { side, layer: "support", zone }; }
  else if (name === "comfort-all") { build = withLevel(build, side, "comfort", null, value); pop = { side, layer: "comfort", zone: null }; }
  else if (name.startsWith("comfort-")) { build = withLevel(build, side, "comfort", zone, value); pop = { side, layer: "comfort", zone }; }
  else return;
  if (pop && !build.partner) pop.both = true;
  render({ pop });
});

root.addEventListener("input", event => {
  if (event.target.name !== "name") return;
  const side = sideOf(event.target), sides = build.sides.map(each => ({ ...each }));
  sides[side].name = event.target.value.trim().slice(0, 20);
  build = { ...build, sides };
  saveState(STORE, build);
  drawTabs();
});

render();
findFitting();
