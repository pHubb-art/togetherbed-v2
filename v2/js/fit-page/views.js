/**
 * Sleep Fit screens. Each function returns the HTML for one screen.
 * All visible words come from data/copy.json; nothing is written here.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { reasonsFor, EXPLAIN_ZONES } from "../fit/explain.js";
import { zoneColors } from "./build-panes.js";
import { pairMarkHtml } from "../shared/zone-pairs.js";
import { blocksDifferent } from "../fit/bed-lines.js";

const escapeHtml = text => String(text ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const sleeperLabel = (copy, index) => copy.ui.sleepers[index];

/** A headline from the copy: words marked *like this* are set heavy, the rest light. */
const headline = text => escapeHtml(text).replace(/\*(.+?)\*/g, "<strong>$1</strong>");

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const slugFor = line => line.name.toLowerCase();

/** "Starting from Fit 1.6.1, Performance, Queen", when the visitor came from a bed page. */
export function modelChip(copy, flow, bedData) {
  const model = flow.model, text = copy.fit.model;
  if (!model) return "";
  const line = bedData.lines.find(each => slugFor(each) === model.bed);
  if (!line) return "";
  const size = bedData.sizes.find(each => each.id === model.size)?.label || bedData.sizes[0].label;
  return `<p class="fit-from pill">${escapeHtml(fill(text.from, { name: line.name, code: text.codes[line.id], cover: text.covers[model.cover] || "", size }))} <a href="../beds/${escapeHtml(model.bed)}/index.html">${escapeHtml(text.change)}</a></p>`;
}

export function introView(copy, flow, bedData) {
  const { quick, engineer, skip } = copy.fit.paths;
  return `
    ${modelChip(copy, flow, bedData)}
    <h1 class="is-set-light" tabindex="-1">${headline(copy.fit.headline)}</h1>
    <p class="lede">${escapeHtml(copy.fit.intro)}</p>
    <div class="choices fit-paths">
      <button class="choice sq" type="button" data-action="next"><strong>${escapeHtml(quick.label)}</strong><span>${escapeHtml(quick.blurb)}</span></button>
      <button class="choice sq" type="button" data-action="engineer"><strong>${escapeHtml(engineer.label)}</strong><span>${escapeHtml(engineer.blurb)}</span></button>
      <button class="choice sq" type="button" data-action="skip"><strong>${escapeHtml(skip.label)}</strong><span>${escapeHtml(skip.blurb)}</span></button>
    </div>`;
}

export function questionView(copy, flow, bedData) {
  const question = copy.fit.questions[flow.screen];
  const chosen = flow.answers[flow.sleeper][flow.screen];
  const many = flow.screen === "pain";
  const options = Object.entries(question.options).map(([id, label]) => {
    const checked = many ? chosen.includes(id) : chosen === id;
    return `<label class="choice sq"><input type="${many ? "checkbox" : "radio"}" name="answer" value="${escapeHtml(id)}"${checked ? " checked" : ""}><strong>${escapeHtml(label)}</strong></label>`;
  }).join("");
  const canContinue = many || chosen;
  return `
    <p class="fit-who" data-sleeper="${flow.sleeper}">${escapeHtml(sleeperLabel(copy, flow.sleeper))}</p>
    <fieldset class="fit-question">
      <legend><h1 tabindex="-1">${escapeHtml(question.prompt)}</h1></legend>
      <div class="choices">${options}</div>
    </fieldset>
    ${many ? `<p class="field-hint">${escapeHtml(question.none)}</p>` : ""}
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next"${canContinue ? "" : " disabled"}>${escapeHtml(copy.ui.next)}</button>
    </div>`;
}

export function partnerView(copy, bedData) {
  const pass = copy.fit.passThePhone;
  return `
    <p class="fit-who" data-sleeper="1">${escapeHtml(sleeperLabel(copy, 1))}</p>
    <h1 class="is-set-light" tabindex="-1">${headline(pass.headline)}</h1>
    <p class="lede">${escapeHtml(pass.body)}</p>
    <div class="btn-row">
      <button class="btn sq" type="button" data-action="next">${escapeHtml(pass.cta)}</button>
      <button class="btn btn-quiet" type="button" data-action="solo">${escapeHtml(copy.ui.justMe)}</button>
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
    </div>`;
}

/** One zone of one side in words: its color, its feel and why. */
function zoneExplained(copy, side, zone, zoneIndex, pair, reasonIds) {
  const text = copy.fit.explain, zoneKey = EXPLAIN_ZONES[zoneIndex];
  const feel = text.feel.replace("{comfort}", side.comfort[zoneIndex]).replace("{support}", side.support[zoneIndex]);
  const why = reasonIds.map(id => text[zoneKey][id]).filter(Boolean).join(" ");
  return `
      <li class="zone-why">
        ${pairMarkHtml(pair)}
        <div>
          <h3>${escapeHtml(zone.label)}</h3>
          <p><strong>${escapeHtml(feel)}</strong></p>
          <p class="muted">${escapeHtml(why)}</p>
        </div>
      </li>`;
}

function sideExplained(copy, flow, bed, side, index, zones) {
  const reasons = reasonsFor(flow.skipped ? {} : flow.answers[index]);
  // Each zone's small mark shows both sleepers' colors for that zone, never one flat swatch
  const both = bed.sides.map((each, sideIndex) => zoneColors(each, sideIndex));
  const pairs = [0, 1, 2].map(zone => flow.solo ? { left: both[0][zone] } : { left: both[0][zone], right: both[1][zone] });
  return `
    <section class="card fit-side" data-sleeper="${index}">
      <p class="fit-who" data-sleeper="${index}">${escapeHtml(sleeperLabel(copy, index))}</p>
      <ul class="zone-list">${zones.map((zone, zoneIndex) =>
        zoneExplained(copy, side, zone, zoneIndex, pairs[zoneIndex], reasons[EXPLAIN_ZONES[zoneIndex]])).join("")}</ul>
      <p class="muted">${escapeHtml(copy.ui.pillow)}: ${escapeHtml(side.pillow)} · ${escapeHtml(copy.fit.tune.alignment)}: ${escapeHtml(side.alignment)}</p>
    </section>`;
}

/** The closest ready-made bed in words: one pre-build per side. */
function readyMadeLine(text, sides) {
  const [left, right = left] = sides.map(side => side.prebuild.name);
  return left === right ? text.same.replace("{name}", left) : text.both.replace("{left}", left).replace("{right}", right);
}

/**
 * Two ways to buy, shown together: the custom build to take to a store,
 * and the closest ready-made bed to order online.
 */
function buildChoices(copy, bed, sides, color) {
  const text = copy.fit.result, alreadyReadyMade = bed.line.where === "online";
  const changed = sides.reduce((count, side) => count + blocksDifferent(side, side.prebuild), 0);
  const number = `<p class="build-number">${escapeHtml(copy.fit.color.label)} ${escapeHtml(copy.fit.color.number.replace("{number}", color.number))}</p>`;
  const custom = alreadyReadyMade ? "" : `
      <section class="card fit-choice">
        <p class="eyebrow">${escapeHtml(text.custom.eyebrow)}</p>
        <h2>${escapeHtml(text.custom.headline)} <span class="pill pill-honey">${escapeHtml(bed.line.name)}</span></h2>
        <p>${escapeHtml(text.custom.body)}</p>
        ${number}
        <a class="btn sq" href="../stores/index.html">${escapeHtml(copy.ui.sendToStore)}</a>
      </section>`;
  const ready = `
      <section class="card fit-choice">
        <p class="eyebrow">${escapeHtml(text.ready.eyebrow)}</p>
        <h2>${escapeHtml(text.ready.headline)}</h2>
        <p>${escapeHtml(alreadyReadyMade ? text.exact : text.ready.body)}</p>
        <p><strong>${escapeHtml(readyMadeLine(text.ready, sides))}</strong></p>
        ${alreadyReadyMade ? "" : `<p class="muted">${escapeHtml(text.ready.differs.replace("{count}", changed).replace("{total}", sides.length * 6))}</p>`}
        ${alreadyReadyMade ? number : ""}
        <p class="field-hint">${escapeHtml(text.ready.soon)}</p>
        ${alreadyReadyMade ? `<a class="btn sq" href="../stores/index.html">${escapeHtml(copy.ui.sendToStore)}</a>` : ""}
      </section>`;
  return `<div class="fit-choices">${custom}${ready}</div>`;
}

/**
 * The bed these answers point to, against the bed the visitor started from,
 * with a way to keep the build: their own email, or a store.
 */
function modelCard(copy, flow, bed, bedData, color) {
  const text = copy.fit.model, line = bed.line, code = text.codes[line.id];
  const chosen = flow.model && bedData.lines.find(each => slugFor(each) === flow.model.bed);
  const verdict = !chosen || chosen.id === line.id ? text.match : chosen.id < line.id ? text.more : text.less;
  const sides = (flow.solo ? [bed.sides[0]] : bed.sides).map((side, index) =>
    `${copy.ui.sleepers[index]}: ${["shoulders", "hips", "legs"].map((zone, z) => `${zone} ${side.comfort[z]} on ${side.support[z]}`).join(", ")}`).join("\n");
  const link = new URL("./", location.href).href;
  const mail = `mailto:?subject=${encodeURIComponent(text.emailSubject)}&body=${encodeURIComponent(fill(text.emailBody, { name: line.name, code, number: color.number, sides, link }))}`;
  return `
    <section class="card fit-model mold">
      <p class="eyebrow">${escapeHtml(text.eyebrow)}</p>
      <h2><strong>${escapeHtml(line.name)}</strong> <span class="num">${escapeHtml(code)}</span> <span class="pill">${escapeHtml(copy.fit.color.label)} ${escapeHtml(copy.fit.color.number.replace("{number}", color.number))}</span></h2>
      <p>${escapeHtml(fill(verdict, { name: line.name, code, chosen: chosen ? `${chosen.name} ${text.codes[chosen.id]}` : "" }))}</p>
      <p class="fit-code"><span>${escapeHtml(text.codeLabel)}</span> <strong class="num">${escapeHtml(color.number)}</strong></p>
      <div class="btn-row">
        <button class="btn" type="button" data-action="add-bed">${escapeHtml(text.add)}</button>
        <button class="btn btn-quiet" type="button" data-action="tune">${escapeHtml(text.customize)}</button>
      </div>
      <div class="btn-row">
        <a class="btn btn-quiet" href="../beds/${slugFor(line)}/index.html">${escapeHtml(fill(text.see, { name: line.name }))}</a>
        <a class="btn btn-quiet" href="${mail}">${escapeHtml(text.email)}</a>
        <a class="btn btn-quiet" href="../stores/index.html">${escapeHtml(copy.ui.sendToStore)}</a>
      </div>
      <p class="field-hint">${escapeHtml(text.emailNote)}</p>
    </section>`;
}

export function resultView(copy, flow, bed, bedData, color) {
  const sides = flow.solo ? [bed.sides[0]] : bed.sides;
  return `
    <div class="fit-hero">
      <h1 class="is-set-light" tabindex="-1">${headline(copy.fit.reveal.headline)}</h1>
      <p class="lede">${escapeHtml(copy.fit.reveal.body)}</p>
    </div>
    ${modelCard(copy, flow, bed, bedData, color)}
    <div class="real-bed" id="real-bed">
      <button class="btn btn-quiet" type="button" data-action="real-bed">${escapeHtml(copy.fit.realBed.cta)}</button>
    </div>
    <div class="fit-sides" data-count="${sides.length}">${sides.map((side, index) => sideExplained(copy, flow, bed, side, index, bedData.zones)).join("")}</div>
    ${buildChoices(copy, bed, sides, color)}
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="tune">${escapeHtml(copy.fit.paths.engineer.label)}</button>
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn btn-quiet" type="button" data-action="restart">${escapeHtml(copy.ui.startOver)}</button>
    </div>`;
}

/* ---------- Engineer path: tune each zone by hand ---------- */

const HEIGHTS = Array.from({ length: 27 }, (_, step) => 56 + step);   // 4 ft 8 in to 6 ft 10 in
const feetAndInches = inches => `${Math.floor(inches / 12)} ft ${inches % 12} in`;

/** One row of three choices, for example Plush, Medium, Firm. */
function levelPicker(legend, name, levels, chosen) {
  const options = levels.map(level =>
    `<label class="seg"><input type="radio" name="${name}" value="${escapeHtml(level)}"${level === chosen ? " checked" : ""}><span>${escapeHtml(level)}</span></label>`).join("");
  return `<fieldset class="seg-group"><legend>${escapeHtml(legend)}</legend><div class="seg-row sq">${options}</div></fieldset>`;
}

function zoneTuner(text, side, sideIndex, zone, zoneIndex) {
  return `
      <div class="tune-zone">
        <h3>${escapeHtml(zone.label)}</h3>
        ${levelPicker(text.comfort, `tune-${sideIndex}-comfort-${zoneIndex}`, COMFORT_LEVELS, side.comfort[zoneIndex])}
        ${levelPicker(text.support, `tune-${sideIndex}-support-${zoneIndex}`, SUPPORT_LEVELS, side.support[zoneIndex])}
      </div>`;
}

function bodyDetails(text, body, sideIndex) {
  const heights = HEIGHTS.map(inches =>
    `<option value="${inches}"${body?.height === inches ? " selected" : ""}>${feetAndInches(inches)}</option>`).join("");
  return `
      <details class="tune-body"${body ? " open" : ""}>
        <summary>${escapeHtml(text.bodyDetails)}</summary>
        <div class="tune-body-fields">
          <label>${escapeHtml(text.height)}
            <select name="body-${sideIndex}-height"><option value="">${escapeHtml(text.heightUnknown)}</option>${heights}</select>
          </label>
          <label>${escapeHtml(text.weight)}
            <input type="number" name="body-${sideIndex}-weight" inputmode="numeric" min="80" max="450" value="${body?.weight ?? ""}">
          </label>
        </div>
        <p class="field-hint">${escapeHtml(text.bodyNote)}</p>
      </details>`;
}

function sideTuner(copy, flow, side, sideIndex, zones) {
  const text = copy.fit.tune;
  return `
    <section class="card tune-side" data-sleeper="${sideIndex}">
      <p class="fit-who" data-sleeper="${sideIndex}">${escapeHtml(sleeperLabel(copy, sideIndex))}</p>
      <div class="tune-status" data-rank="${side.alignmentRank}">
        <p><span class="muted">${escapeHtml(text.alignment)}:</span> <strong>${escapeHtml(side.alignment)}</strong></p>
        <p class="muted">${escapeHtml(side.hint)}</p>
        <p class="muted">${escapeHtml(copy.ui.pillow)}: ${escapeHtml(side.pillow)}</p>
      </div>
      ${bodyDetails(text, (flow.body || [])[sideIndex], sideIndex)}
      ${zones.map((zone, zoneIndex) => zoneTuner(text, side, sideIndex, zone, zoneIndex)).join("")}
      <p class="tune-foot">
        <span class="pill">${escapeHtml(side.isTuned ? text.yourOwn : text.suggested)}</span>
        ${side.isTuned ? `<button class="btn btn-quiet" type="button" data-action="reset" data-side="${sideIndex}">${escapeHtml(text.reset)}</button>` : ""}
      </p>
    </section>`;
}

export function tuneView(copy, flow, bed, bedData) {
  const sides = flow.solo ? [bed.sides[0]] : bed.sides;
  return `
    <h1 class="is-set-light" tabindex="-1">${headline(copy.fit.tune.headline)}</h1>
    <p class="lede">${escapeHtml(copy.fit.tune.body)}</p>
    <div class="tune-sides" data-count="${sides.length}">${sides.map((side, index) => sideTuner(copy, flow, side, index, bedData.zones)).join("")}</div>
    <p class="fit-line-now" aria-live="polite"><span class="pill pill-honey">${escapeHtml(bed.line.name)}</span></p>
    <div class="btn-row">
      <button class="btn sq" type="button" data-action="next">${escapeHtml(copy.fit.tune.done)}</button>
    </div>`;
}
