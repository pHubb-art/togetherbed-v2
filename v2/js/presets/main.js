/**
 * Explore our presets (presets/index.html, written by tools/build-presets.mjs): a character select.
 * - The picked sleeper stands large in their looping idle clip. Picking another slides the lineup
 *   left or right, like a game's player select. Arrows on the stage and arrow keys step through.
 * - Next to them: their side of the bed in glass (the other side is left for a partner), the bed line
 *   it makes and the price. Beside that: their stats as bars.
 * - Height and weight sliders find the closest of the twelve bodies (women or men), so the
 *   character, the stats and the bed all change as you drag. The pose switch re-lays the layers.
 * - "See their build": a tour where their side goes together piece by piece, base first,
 *   then support zone by zone, comfort, the cover, and last which of the three beds it is.
 * The address carries who you're looking at (?who=3w) and the tour (&view=build), so Back and a
 * shared link both work. Nothing is saved.
 */
import { typicalLevel } from "../fit/bed-lines.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { cubeSideHtml, dropBlocks } from "../shared/cube-bed.js";
import { encodeBed } from "../shared/bed-code.js";
import { modelTagHtml } from "../shared/model-tag.js";
import { drawCutout } from "../story/cutout.js";

const data = JSON.parse(document.getElementById("presets-data").textContent);
const { text } = data, tourText = text.tour, toRoot = "../";
const select = document.getElementById("presets"), tour = document.getElementById("tour");
const track = select.querySelector("[data-track]"), plate = select.querySelector("[data-plate]");
const build = select.querySelector("[data-build]"), panel = select.querySelector("[data-panel]");
const stats = panel.querySelector("[data-stats]"), match = panel.querySelector("[data-match]");
const roster = select.querySelector(".roster");
const still = matchMedia("(prefers-reduced-motion: reduce)");

const person = id => data.people.find(each => each.id === id);
const bodyOf = who => data.bodies.find(body => body.id === who.body);
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const headline = value => escape(value).replace(/\*(.+?)\*/g, "<strong>$1</strong>");
const feet = inches => `${Math.floor(inches / 12)}′${inches % 12}″`;
const money = dollars => "$" + Number(dollars).toLocaleString("en-US");
/* The idle loop and its first frame: img/characters/idle/08m.mp4 (+ .webp). A host that serves the
   clips from elsewhere puts their addresses in data.clips ({ "8m": { mp4, webp } }). */
const clip = (who, kind) => data.clips?.[who.id]?.[kind] || `${toRoot}img/characters/idle/${who.id.padStart(3, "0")}.${kind}`;

/* ---------- One side of the bed, as levels ---------- */
const sideFor = (body, pose) => ({ comfort: body.levels[pose].map(([top]) => top), support: body.levels[pose].map(([, support]) => support) });
/* The three models (Patrick 2026-11-29): Fit (zoned comfort) = one support under the side, comfort by zone;
   Tailored (zoned support) = support by zone, one comfort layer; Bespoke (fully zoned) = every block by zone.
   The best match is the simplest model that holds what this body needs. */
const varies = levels => levels.some(level => level !== levels[0]);
const bestLine = side => varies(side.support) ? (varies(side.comfort) ? 3 : 2) : 1;
function shapeFor(side, lineId) {
  if (lineId === 1) return { comfort: side.comfort, support: side.support.map(() => typicalLevel(side.support, SUPPORT_LEVELS)) };
  if (lineId === 2) return { comfort: side.comfort.map(() => typicalLevel(side.comfort, COMFORT_LEVELS)), support: side.support };
  return side;
}
const lineById = id => data.lines.find(line => line.id === id);
/** The model being shown (the one picked, else the best match) and their side shaped for it */
function onModel(body, pose, picked) {
  const need = sideFor(body, pose), best = bestLine(need), line = lineById(picked || best);
  return { need, best, line, side: shapeFor(need, line.id) };
}
const STEP = { Plush: 1, Medium: 2, Firm: 3, "Extra Firm": 4 };
const average = levels => levels.reduce((sum, level) => sum + STEP[level], 0) / levels.length;

/* ---------- The address: ?who=3w, &bed=2 when a model is picked, &view=build for the tour ---------- */
const address = (id, view) => `?who=${id}${state.line ? `&bed=${state.line}` : ""}${view ? `&view=${view}` : ""}`;

/* ---------- The select screen ---------- */
const state = { who: null, pose: null, height: 0, weight: 0, line: 0 };   // line 0 = best match

/* The cut-out clips on the stage, drawn every animation frame while they are on the page */
const cutouts = new Set();
let drawing = false;
function drawLoop() {
  if (drawing) return;
  drawing = true;
  const frame = () => {
    for (const entry of cutouts) { if (entry.box.isConnected) drawCutout(entry); else cutouts.delete(entry); }
    if (cutouts.size) requestAnimationFrame(frame); else drawing = false;
  };
  requestAnimationFrame(frame);
}

/** The character stands in the lineup; the old one slides out the side we're moving away from. */
function standUp(who, direction) {
  const figure = document.createElement("figure");
  figure.className = "select-figure-clip";
  // To scale: every clip frames its sleeper a little differently (who.clip: head top and feet, as shares of
  // the frame), so the clip is sized for the figure itself: the tallest body stands 88% of the stage, the rest
  // in proportion to their height, feet on the same floor line.
  const { top = 0.1, foot = 0.92 } = who.clip || {};
  figure.style.setProperty("--k", (0.88 * bodyOf(who).height / 75 / (foot - top)).toFixed(4));
  figure.style.setProperty("--foot", `${(foot * 100).toFixed(2)}%`);
  // A cut-out clip (AI matted, colors over mask, see story/cutout.js): drawn on the canvas with real
  // transparency, so the sleeper stands on the stage itself. Until then the box shows the clip's first frame.
  figure.style.backgroundImage = `url("${clip(who, "webp")}")`;
  figure.innerHTML = `<canvas class="cutout" aria-hidden="true"></canvas><video muted loop playsinline autoplay preload="auto" width="540" height="1920">
      <source src="${clip(who, "mp4")}" type="video/mp4"></video>`;
  const old = [...track.children];
  track.append(figure);
  const video = figure.querySelector("video");
  cutouts.add({ video, cutout: figure.querySelector("canvas"), box: figure });
  drawLoop();
  video.play?.().catch(() => {});
  if (!direction || still.matches || !old.length) { old.forEach(each => each.remove()); return; }
  const ease = "cubic-bezier(.2,.8,.2,1)", time = 520;
  figure.animate([{ translate: `calc(${direction} * max(100%, 100cqw)) 0` }, { translate: "0 0" }], { duration: time, easing: ease });
  old.forEach(each => each.animate([{ translate: "0 0" }, { translate: `calc(${-direction} * max(100%, 100cqw)) 0` }], { duration: time, easing: ease, fill: "forwards" })
    .finished.then(() => each.remove(), () => each.remove()));
}

function bar(label, value, max, words) {
  const share = Math.max(0.06, Math.min(1, value / max));
  return `<div class="stat"><dt>${escape(label)}</dt><dd><span class="stat-words num">${escape(words)}</span>
      <span class="stat-bar" aria-hidden="true"><i style="--v:${share.toFixed(3)}"></i></span></dd></div>`;
}

function renderStats() {
  const { who, pose } = state, body = bodyOf(who), side = sideFor(body, pose);
  const [minH, maxH] = data.range.height, [minW, maxW] = data.range.weight;
  const support = average(side.support), comfort = average(side.comfort);
  stats.innerHTML = [
    bar(text.stats.height, body.height - minH + 2, maxH - minH + 2, feet(body.height)),
    bar(text.stats.weight, body.weight - minW + 10, maxW - minW + 10, `${body.weight} lb`),
    bar(text.bars.support, support, 4, side.support.every(level => level === side.support[0]) ? side.support[0] : side.support.join(" · ")),
    bar(text.bars.comfort, 5 - comfort, 4, side.comfort.every(level => level === side.comfort[0]) ? side.comfort[0] : side.comfort.join(" · ")),
    `<div class="stat is-words"><dt>${escape(text.stats.carries)}</dt><dd>${escape(text.carries[body.sits] || body.sits)}</dd></div>`,
    `<div class="stat is-words"><dt>${escape(text.stats.sleeps)}</dt><dd>${escape(text.positions[body.usual])}</dd></div>`
  ].join("");
}

/* Their side as the cube bed (Patrick, 2026-11-30): true-size glass blocks, firmer = darker, so every body type
   and every model shows its own build. A layer that is one piece on this model is one long block. */
const WHOLE = { 1: { support: true, top: true }, 2: { comfort: true, top: true }, 3: {} };
function cubeFor(who, side, lineId, options = {}) {
  const top = WHOLE[lineId].top ? side.comfort.map(() => typicalLevel(side.comfort, COMFORT_LEVELS)) : side.comfort;
  return cubeSideHtml({ support: side.support, comfort: side.comfort, top }, { comfortColor: who.id.endsWith("w") ? "rose" : "apricot", blocks: true, whole: WHOLE[lineId], extra: "select-cube", ...options });
}
function renderBuild({ fresh = true } = {}) {
  const { who, pose } = state, body = bodyOf(who), { side, line, best } = onModel(body, pose, state.line);
  const code = encodeBed({ sides: [side, side], line: line.id });
  build.innerHTML = `${cubeFor(who, side, line.id)}
    <p class="select-cube-name">${escape(fill(text.sideOf, { name: who.name }))}</p>
    <fieldset class="seg-group select-model">
      <legend>${escape(text.bedLabel)}</legend>
      <div class="seg-row well" style="--seg-count:3">${data.lines.map(each =>
        `<label class="seg"><input type="radio" name="line" value="${each.id}"${each.id === line.id ? " checked" : ""}><span>${escape(each.name)}<small>${modelTagHtml(each.code, each.id)}</small>${each.id === best ? `<em class="seg-best">${escape(text.best)}</em>` : ""}</span></label>`).join("")}</div>
    </fieldset>
    <div class="select-line">
      <p class="select-line-name"><a href="${toRoot}beds/${line.slug}/">${escape(line.name)} ${modelTagHtml(line.code, line.id)}</a> <span class="num">${escape(fill(text.from, { price: money(line.fromPrice) }))}</span></p>
      <p class="select-line-shape">${escape(fill(text.shape[line.id], { support: side.support[0].toLowerCase(), comfort: side.comfort[0].toLowerCase() }))}</p>
      <p class="select-line-code">${escape(text.codeLabel)} <a class="num" href="${toRoot}build/?code=${code}">${code}</a></p>
    </div>`;
  dropBlocks(build, { quiet: !fresh || still.matches, gap: 70 });
}

function renderPlate() {
  const { who } = state, body = bodyOf(who);
  plate.innerHTML = `<p class="select-name">${escape(who.name)}</p><p class="select-type">${escape(body.type)}</p>`;
}

function renderMatch(exact) {
  const { who } = state, body = bodyOf(who);
  match.textContent = exact ? fill(text.matchExact, { name: who.name }) : fill(text.match, { name: who.name, type: body.type.toLowerCase() });
}

function setSliders() {
  for (const name of ["height", "weight"]) {
    panel.elements[name].value = state[name];
    paintSlider(name);
  }
}
function paintSlider(name) {
  const input = panel.elements[name], value = Number(input.value);
  input.style.setProperty("--fill", ((value - input.min) / (input.max - input.min)).toFixed(3));
  panel.querySelector(`[data-out="${name}"]`).textContent = name === "height" ? feet(value) : `${value} lb`;
}

function markRoster() {
  // the lineup shows one person per body type: if the picked one is not standing in it, show their group
  if (!roster.querySelector(`[data-who="${state.who.id}"]`)?.offsetParent) {
    roster.dataset.show = state.who.figure;
    const filter = select.querySelector(`input[name="show"][value="${state.who.figure}"]`);
    if (filter) filter.checked = true;
  }
  for (const link of roster.querySelectorAll("[data-who]")) {
    const on = link.dataset.who === state.who.id;
    link.classList.toggle("is-on", on);
    if (on) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
  }
  const on = roster.querySelector(".is-on")?.closest("li");
  if (on && roster.scrollWidth > roster.clientWidth) {
    const left = on.offsetLeft - (roster.clientWidth - on.offsetWidth) / 2;
    roster.scrollTo({ left, behavior: still.matches ? "auto" : "smooth" });
  }
}

/** Pick a sleeper. `direction` slides the lineup; `fromSliders` leaves the sliders where they are. */
function choose(id, { direction = 0, fromSliders = false, push = false, replace = false } = {}) {
  const who = person(id);
  if (!who) return;
  const changed = state.who?.id !== who.id;
  state.who = who;
  const body = bodyOf(who);
  if (!fromSliders) { state.pose = body.usual; state.height = body.height; state.weight = body.weight; setSliders(); }
  panel.elements.figure.value = who.figure;
  panel.elements.pose.value = state.pose;
  if (changed) {
    if (!direction && track.children.length) {
      const order = data.people.map(each => each.id);
      direction = Math.sign(order.indexOf(who.id) - order.indexOf(track.dataset.who || who.id)) || 1;
    }
    track.dataset.who = who.id;
    standUp(who, direction);
    renderPlate();
  }
  renderStats();
  renderBuild({ fresh: changed });
  renderMatch(!fromSliders || (state.height === body.height && state.weight === body.weight));
  markRoster();
  const url = address(who.id);
  if (push && location.search !== url) history.pushState({ who: who.id }, "", url);
  else if (replace) history.replaceState({ who: who.id }, "", url);
}

/** The closest body to the sliders, among the women or the men */
function closest() {
  const figure = panel.elements.figure.value;
  let best = null, gap = Infinity;
  for (const who of data.people.filter(each => each.figure === figure)) {
    const body = bodyOf(who);
    const distance = ((state.height - body.height) / 5) ** 2 + ((state.weight - body.weight) / 35) ** 2;
    if (distance < gap) { gap = distance; best = who; }
  }
  return best;
}

let replaceTimer = 0;
panel.addEventListener("input", event => {
  const { name } = event.target;
  if (name === "height" || name === "weight") {
    state[name] = Number(event.target.value);
    paintSlider(name);
    const who = closest();
    choose(who.id, { fromSliders: true });
    clearTimeout(replaceTimer);
    replaceTimer = setTimeout(() => history.replaceState({ who: who.id }, "", address(who.id)), 300);
  }
});
panel.addEventListener("change", event => {
  const { name, value } = event.target;
  if (name === "pose") { state.pose = value; renderStats(); renderBuild({ fresh: false }); }
  if (name === "figure") {
    const twin = `${state.who.body}${value}`;          // the same body, the other figure
    choose(twin, { fromSliders: true, replace: true });
  }
});
panel.addEventListener("submit", event => event.preventDefault());
/* The lineup filter: a mix, the women or the men */
select.querySelector(".lineup-filter").addEventListener("change", event => { roster.dataset.show = event.target.value; });
build.addEventListener("change", event => {
  if (event.target.name !== "line") return;
  state.line = Number(event.target.value);
  renderBuild({ fresh: false });
  history.replaceState({ who: state.who.id }, "", address(state.who.id));
  build.querySelector(`input[name="line"][value="${state.line}"]`).focus();
});

/* On phones the stage dissolves into the page grid (display: contents), so it has no box of its own */
const stage = select.querySelector("[data-stage]");
const stageBox = () => stage.getClientRects().length ? stage : select;
function move(by) {
  const list = data.people.filter(each => each.figure === state.who.figure);
  const index = list.findIndex(each => each.id === state.who.id);
  choose(list[(index + by + list.length) % list.length].id, { direction: by, push: true });
}
/* Swipe (or drag with a mouse) sideways on the stage: left for the next sleeper, right for the one before.
   Up and down still scrolls the page (touch-action: pan-y in the css). */
const hero = select.querySelector(".select-hero");
let swipeFrom = null, swiped = false;
hero.addEventListener("pointerdown", event => { swipeFrom = event.isPrimary ? { x: event.clientX, y: event.clientY } : null; swiped = false; });
hero.addEventListener("pointerup", event => {
  if (!swipeFrom) return;
  const dx = event.clientX - swipeFrom.x, dy = event.clientY - swipeFrom.y;
  swipeFrom = null;
  if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  swiped = true;               // the click that follows a drag must not also press a caret
  move(dx < 0 ? 1 : -1);
});
hero.addEventListener("pointercancel", () => { swipeFrom = null; });
select.addEventListener("click", event => {
  if (swiped) { swiped = false; return event.preventDefault(); }
  const step = event.target.closest("[data-move]");
  if (step) return move(Number(step.dataset.move));
  if (event.target.closest("[data-tour]")) return showTour(state.who.id, { push: true });
  const link = event.target.closest(".roster [data-who]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  choose(link.dataset.who, { push: true });
  stageBox().scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
});

/* ---------- The tour ---------- */
const STEPS = tourText.steps.length;           // base, support, comfort, cover, the bed
let current = null;                             // { who, body, pose, step, shown }

/** "firm at the shoulders, extra firm at the hips and firm at the legs", or "Firm all the way down" */
function levelsInWords(levels) {
  if (levels.every(level => level === levels[0])) return fill(tourText.same, { level: levels[0] });
  const parts = levels.map((level, zone) => `${level.toLowerCase()} at the ${text.zones[zone]}`);
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** Their side (left) and the empty side for their partner (right), three zones head to foot. */
function bedHtml() {
  const { who, body, pose, step } = current, { side, line } = onModel(body, pose, state.line);
  return cubeFor(who, side, line.id, { upTo: Math.min(step, 3) + 1, extra: "tour-cube" });
}

function stepWords() {
  const { who, body, pose, step } = current, { side, line } = onModel(body, pose, state.line);
  const values = { name: who.name, line: line.name, list: step === 1 ? levelsInWords(side.support) : levelsInWords(side.comfort), why: tourText.why[line.id] };
  const words = tourText.steps[step];
  return { h: fill(words.h, values), p: fill(words.p, values), line, code: encodeBed({ sides: [side, side], line: line.id }) };
}

function renderTour({ focus = false, still: quiet = false } = {}) {
  const { who, pose, step } = current;
  const words = stepWords(), last = step === STEPS - 1;
  tour.innerHTML = `<div class="tour-head wrap">
      <button class="btn btn-quiet tour-other" type="button" data-other>← ${escape(tourText.other)}</button>
      <p class="tour-label">${escape(fill(tourText.label, { name: who.name }))}</p>
    </div>
    <div class="tour-body wrap">
      <div class="tour-stage mold">
        <img class="tour-figure" src="${toRoot}${who.img}" alt="${escape(who.name)}" width="344" height="900">
        <div class="tour-bed">${bedHtml()}<p class="select-cube-name">${escape(fill(text.sideOf, { name: who.name }))}</p></div>
      </div>
      <div class="tour-panel${quiet ? " is-still" : ""}">
        <fieldset class="seg-group tour-pose">
          <legend>${escape(tourText.positionLabel)}</legend>
          <div class="seg-row well" style="--seg-count:3">${["side", "back", "stomach"].map(each =>
            `<label class="seg"><input type="radio" name="pose" value="${each}"${each === pose ? " checked" : ""}><span>${escape(text.positions[each])}</span></label>`).join("")}</div>
        </fieldset>
        <ol class="tour-progress" aria-hidden="true">${tourText.steps.map((_, index) => `<li class="${index <= step ? "is-done" : ""}"></li>`).join("")}</ol>
        <p class="tour-count">${escape(fill(tourText.stepOf, { n: step + 1, total: STEPS }))}</p>
        <h2 class="tour-title" tabindex="-1">${headline(words.h)}</h2>
        <p class="tour-text">${escape(words.p)}</p>
        ${last ? `<p class="tour-price num">${escape(fill(tourText.from, { price: money(words.line.fromPrice) }))}</p>
        <p class="tour-code">${escape(tourText.codeLabel)} <a class="num" href="${toRoot}build/?code=${words.code}">${words.code}</a></p>
        <div class="tour-ctas">
          <a class="btn" href="${toRoot}fit/">${escape(tourText.ctaFit)}</a>
          <a class="btn btn-quiet" href="${toRoot}beds/${words.line.slug}/">${escape(fill(tourText.ctaBed, { line: words.line.name }))}</a>
          <a class="btn btn-quiet" href="${toRoot}compare/">${escape(tourText.ctaCompare)}</a>
        </div>` : ""}
        <div class="tour-nav">
          <button class="btn btn-quiet" type="button" data-step="-1"${step === 0 ? " disabled" : ""}>${escape(tourText.back)}</button>
          ${last ? `<button class="btn btn-quiet" type="button" data-replay>${escape(tourText.replay)}</button>`
                 : `<button class="btn" type="button" data-step="1">${escape(tourText.next)}</button>`}
        </div>
      </div>
    </div>`;
  // layers already standing stay put; the new one drops in block by block (going back: nothing drops)
  const from = step === 0 && current.shown === 0 ? 0 : current.shown + 1;
  dropBlocks(tour.querySelector(".tour-bed"), { from, quiet: still.matches, gap: 110 });
  current.shown = Math.min(step, 3);
  if (focus) tour.querySelector(".tour-title").focus({ preventScroll: true });
}

function showTour(id, { push = false } = {}) {
  const who = person(id);
  if (!who) return showSelect();
  const body = bodyOf(who);
  current = { who, body, pose: state.who?.id === id ? state.pose : body.usual, step: 0, shown: 0 };
  if (push) history.pushState({ who: id, view: "build" }, "", address(id, "build"));
  select.hidden = true;
  tour.hidden = false;
  track.querySelectorAll("video").forEach(video => video.pause());
  renderTour();
  scrollTo({ top: 0 });
  tour.querySelector(".tour-title").focus({ preventScroll: true });
}

function showSelect() {
  current = null;
  tour.hidden = true;
  tour.innerHTML = "";
  select.hidden = false;
  track.querySelectorAll("video").forEach(video => video.play?.().catch(() => {}));
}

function goTo(step) {
  if (!current) return;
  const next = Math.max(0, Math.min(STEPS - 1, step));
  if (next < current.step) current.shown = Math.min(next, 3);    // going back: nothing drops in again
  current.step = next;
  renderTour({ focus: true });
}

tour.addEventListener("click", event => {
  const step = event.target.closest("[data-step]");
  if (step) return goTo(current.step + Number(step.dataset.step));
  if (event.target.closest("[data-replay]")) { current.shown = 0; return goTo(0); }
  if (event.target.closest("[data-other]")) {
    const id = current.who.id;
    if (history.state?.view === "build") history.back();
    else { history.pushState({ who: id }, "", address(id)); showSelect(); choose(id); }
  }
});
tour.addEventListener("change", event => {
  if (event.target.name !== "pose") return;
  current.pose = event.target.value;
  current.shown = Math.min(current.step, 3);                     // same layers, new levels: no drop
  renderTour({ still: true });
  tour.querySelector(`input[name="pose"][value="${current.pose}"]`).focus();
});
document.addEventListener("keydown", event => {
  if (event.target.matches("input, select, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
  const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (!by) return;
  if (current) goTo(current.step + by);
  else if (stageBox().getBoundingClientRect().bottom > 0) move(by);
});

/* ---------- The address ---------- */
function fromAddress() {
  const params = new URLSearchParams(location.search);
  const id = person(params.get("who")) ? params.get("who") : "3w";
  const bed = Number(params.get("bed"));
  state.line = [1, 2, 3].includes(bed) ? bed : 0;
  if (params.get("view") === "build") return showTour(id);
  showSelect();
  if (state.who?.id !== id) choose(id);
  else renderBuild({ fresh: false });
}
addEventListener("popstate", fromAddress);
fromAddress();
