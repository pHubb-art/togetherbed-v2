/**
 * Explore our presets (presets/index.html, written by tools/build-presets.mjs).
 * - Filters: who (everyone, women, men) and how they mostly sleep. Cards that don't match hide.
 * - Tap a card: their stats pop up in a sheet (height, weight, where they carry weight, their build).
 * - "See their build": a tour where their side of the bed goes together piece by piece, base first,
 *   then support zone by zone, comfort, the cover, and last which of the three beds it is.
 *   Switching how they sleep re-lays the layers. The other side stays empty: it's for their partner.
 * The address carries who you're looking at (?who=3w), so Back and a shared link both work.
 */
import { lineForSide } from "../fit/bed-lines.js";
import { bedArtHtml } from "../shared/bed-art.js";
import { encodeBed } from "../shared/bed-code.js";

const data = JSON.parse(document.getElementById("presets-data").textContent);
const { text } = data, tourText = text.tour, toRoot = "../";
const grid = document.querySelector(".preset-grid"), list = document.getElementById("presets");
const tour = document.getElementById("tour"), sheet = document.querySelector(".preset-sheet");
const empty = document.querySelector(".presets-empty"), filters = document.querySelector("[data-filters]");

const person = id => data.people.find(each => each.id === id);
const bodyOf = who => data.bodies.find(body => body.id === who.body);
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const headline = value => escape(value).replace(/\*(.+?)\*/g, "<strong>$1</strong>");
const feet = inches => `${Math.floor(inches / 12)}′${inches % 12}″`;
const money = dollars => "$" + Number(dollars).toLocaleString("en-US");

/* ---------- Filters ---------- */
function applyFilters() {
  const who = filters.elements.who.value, sleeps = filters.elements.sleeps.value;
  let shown = 0;
  for (const item of grid.children) {
    const match = (who === "all" || item.dataset.figure === who) && (sleeps === "all" || item.dataset.sleeps === sleeps);
    item.hidden = !match;
    if (match) shown++;
  }
  empty.hidden = shown > 0;
}
filters.addEventListener("change", applyFilters);

/* ---------- One side of the bed, as levels ---------- */
const sideFor = (body, pose) => ({ comfort: body.levels[pose].map(([top]) => top), support: body.levels[pose].map(([, support]) => support) });
const lineOf = side => data.lines.find(line => line.id === lineForSide(side));

/** "firm at the shoulders, extra firm at the hips and firm at the legs", or "Firm all the way down" */
function levelsInWords(levels) {
  if (levels.every(level => level === levels[0])) return fill(tourText.same, { level: levels[0] });
  const parts = levels.map((level, zone) => `${level.toLowerCase()} at the ${text.zones[zone]}`);
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/* ---------- The stats sheet ---------- */
const FULLNESS = { Plush: 0.22, Medium: 0.42, Firm: 0.64, "Extra Firm": 0.82 };
const swatch = (level, color) => `<i class="sq" style="--c:${color};--a:${FULLNESS[level] ?? 0.42}" aria-hidden="true"></i>`;

function openSheet(who) {
  const body = bodyOf(who), side = sideFor(body, body.usual);
  sheet.innerHTML = `<div class="sheet-inner mold">
      <button class="sheet-close" type="button" aria-label="${escape(text.close)}" data-close>×</button>
      <span class="sheet-figure well"><img src="${toRoot}${who.img}" alt="" width="344" height="900"></span>
      <div class="sheet-words">
        <h2 id="sheet-name">${escape(who.name)}</h2>
        <p class="sheet-type">${escape(body.type)}</p>
        <dl class="sheet-stats">
          <div><dt>${escape(text.stats.height)}</dt><dd class="num">${feet(body.height)}</dd></div>
          <div><dt>${escape(text.stats.weight)}</dt><dd class="num">${body.weight} lb</dd></div>
          <div><dt>${escape(text.stats.carries)}</dt><dd>${escape(text.carries[body.sits] || body.sits)}</dd></div>
          <div><dt>${escape(text.stats.sleeps)}</dt><dd>${escape(text.positions[body.usual])}</dd></div>
        </dl>
      </div>
        <table class="sheet-build">
          <caption>${escape(text.buildLabel)}</caption>
          <thead><tr><td></td><th scope="col">${escape(text.comfortLabel)}</th><th scope="col">${escape(text.supportLabel)}</th></tr></thead>
          <tbody>${text.zones.map((zone, index) => `<tr><th scope="row">${escape(zone[0].toUpperCase() + zone.slice(1))}</th><td>${swatch(side.comfort[index], "#F7A980")}${escape(side.comfort[index])}</td><td>${swatch(side.support[index], "#D9B3C6")}${escape(side.support[index])}</td></tr>`).join("")}</tbody>
        </table>
        <div class="sheet-actions">
          <button class="btn" type="button" data-tour="${who.id}">${escape(text.see)}</button>
          <button class="btn btn-quiet" type="button" data-close>${escape(text.close)}</button>
        </div>
    </div>`;
  sheet.showModal();
  sheet.querySelector("[data-tour]").focus();
}
sheet.addEventListener("click", event => {
  if (event.target === sheet || event.target.closest("[data-close]")) sheet.close();
  const go = event.target.closest("[data-tour]");
  if (go) { sheet.close(); showTour(go.dataset.tour, { push: true }); }
});

grid.addEventListener("click", event => {
  const link = event.target.closest("[data-who]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  openSheet(person(link.dataset.who));
});

/* ---------- The tour ---------- */
const STEPS = tourText.steps.length;           // base, support, comfort, cover, the bed
let current = null;                             // { who, body, pose, step, shown }

/** Their side (left) and the empty side for their partner (right), three zones head to foot. */
function bedHtml() {
  const { who, body, pose, step } = current, layers = Math.min(step, 3);
  const html = bedArtHtml({ sides: [sideFor(body, pose), null], layers, fresh: current.shown, baseNew: step === 0,
    names: [who.name, { text: tourText.partner, muted: true }] });
  current.shown = layers;
  return html;
}

function stepWords() {
  const { who, body, pose, step } = current, side = sideFor(body, pose), line = lineOf(side);
  const values = {
    name: who.name, line: line.name,
    list: step === 1 ? levelsInWords(side.support) : levelsInWords(side.comfort),
    why: tourText.why[line.id]
  };
  const words = tourText.steps[step];
  const code = encodeBed({ sides: [side, side] });        // their build on both sides, queen
  return { h: fill(words.h, values), p: fill(words.p, values), line, code };
}

function renderTour({ focus = false, still = false } = {}) {
  const { who, body, pose, step } = current;
  const words = stepWords(), last = step === STEPS - 1;
  tour.innerHTML = `<div class="tour-head wrap">
      <button class="btn btn-quiet tour-other" type="button" data-other>← ${escape(tourText.other)}</button>
      <p class="tour-label">${escape(fill(tourText.label, { name: who.name }))}</p>
    </div>
    <div class="tour-body wrap">
      <div class="tour-stage mold">
        <img class="tour-figure" src="${toRoot}${who.img}" alt="${escape(who.name)}" width="344" height="900">
        <div class="tour-bed bed-art">${bedHtml()}</div>
      </div>
      <div class="tour-panel${still ? " is-still" : ""}">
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
  if (focus) tour.querySelector(".tour-title").focus({ preventScroll: true });
}

function showTour(id, { push = false } = {}) {
  const who = person(id);
  if (!who) return showGrid();
  const body = bodyOf(who);
  current = { who, body, pose: body.usual, step: 0, shown: 0 };
  if (push) history.pushState({ who: id }, "", `?who=${id}`);
  list.hidden = true;
  tour.hidden = false;
  renderTour();
  scrollTo({ top: 0 });
  tour.querySelector(".tour-title").focus({ preventScroll: true });
}

function showGrid({ push = false } = {}) {
  const was = current?.who.id;
  current = null;
  if (push) history.pushState({}, "", location.pathname);
  tour.hidden = true;
  tour.innerHTML = "";
  list.hidden = false;
  const card = was && grid.querySelector(`[data-who="${was}"]`);
  if (card) { card.scrollIntoView({ block: "center" }); card.focus({ preventScroll: true }); }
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
  if (event.target.closest("[data-other]")) history.length > 1 && history.state?.who ? history.back() : showGrid({ push: true });
});
tour.addEventListener("change", event => {
  if (event.target.name !== "pose") return;
  current.pose = event.target.value;
  current.shown = Math.min(current.step, 3);                     // same layers, new levels: no drop
  renderTour({ still: true });
  tour.querySelector(`input[name="pose"][value="${current.pose}"]`).focus();
});
document.addEventListener("keydown", event => {
  if (!current || sheet.open || event.target.matches("input, select, textarea")) return;
  if (event.key === "ArrowRight") goTo(current.step + 1);
  if (event.key === "ArrowLeft") goTo(current.step - 1);
});

/* ---------- The address ---------- */
function fromAddress() {
  const id = new URLSearchParams(location.search).get("who");
  if (id && person(id)) showTour(id); else if (current) showGrid();
}
addEventListener("popstate", fromAddress);
fromAddress();
applyFilters();
