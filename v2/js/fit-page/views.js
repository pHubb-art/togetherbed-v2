/**
 * Sleep Fit screens. Each function returns the HTML for one screen.
 * All visible words come from data/copy.json; nothing is written here.
 */
import { encodeBed } from "../shared/bed-code.js";
import { modelTagHtml } from "../shared/model-tag.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { reasonsFor, EXPLAIN_ZONES } from "../fit/explain.js";
import { zoneColors } from "./build-panes.js";
import { pairMarkHtml } from "../shared/zone-pairs.js";
import { zoneFlag, sideFlag } from "./guardrails.js";
import { ICONS } from "./icon-data.js";
import { FOAMS, lineIdOf, topOf, bedFoam, foamsFor, foamColor, hasSwappedFoam, careFoams } from "./foams.js";
import { isSolo } from "./flow.js";
import { posesOf, splitOf, evenSplit } from "./fit-profile.js";
import { coilColor, FOAM_FULLNESS, modelOf, bedPrice } from "../shared/lineup.js";
import { CARE_POINTS } from "../fit/care.js";

const escapeHtml = text => String(text ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const sleeperLabel = (copy, index) => copy.ui.sleepers[index];

/** A headline from the copy: words marked *like this* are set heavy, the rest light. */
const headline = text => escapeHtml(text).replace(/\*(.+?)\*/g, "<strong>$1</strong>");

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const slugFor = line => line.slug;

/** "Starting from Natural (latex, quilted wool top), Queen", when the visitor came from a bed page. */
export function modelChip(copy, flow, bedData) {
  const model = flow.model, text = copy.fit.model;
  if (!model) return "";
  const line = bedData.lines.find(each => slugFor(each) === model.bed);
  if (!line) return "";
  const size = bedData.sizes.find(each => each.id === model.size)?.label || bedData.sizes[0].label;
  return `<p class="fit-from pill">${escapeHtml(fill(text.from, { name: line.name, code: text.codes[line.id], size }))} <a href="../beds/${escapeHtml(model.bed)}/index.html">${escapeHtml(text.change)}</a></p>`;
}

export function introView(copy, flow, bedData) {
  const { quick, engineer, resume } = copy.fit.paths, manual = copy.fit.manual;
  return `
    ${modelChip(copy, flow, bedData)}
    <p class="eyebrow fit-name">${escapeHtml(copy.fit.name)}</p>
    <h1 class="is-set-light" tabindex="-1">${headline(copy.fit.headline)}</h1>
    <p class="lede">${escapeHtml(copy.fit.intro)}</p>
    <div class="choices fit-paths">
      ${flow.resume ? `<button class="choice sq is-resume" type="button" data-action="resume"><strong>${escapeHtml(resume.label)}</strong><span>${escapeHtml(resume.blurb)}</span></button>` : ""}
      <button class="choice sq" type="button" data-action="${flow.resume ? "fresh" : "next"}"><strong>${escapeHtml(flow.resume ? resume.again : quick.label)}</strong><span>${escapeHtml(quick.blurb)}</span></button>
      <button class="choice sq" type="button" data-action="engineer"><strong>${escapeHtml(engineer.label)}</strong><span>${escapeHtml(engineer.blurb)}</span></button>
    </div>
    <p class="fit-manual-link">${escapeHtml(manual.introLine)} <a href="../configure/">${escapeHtml(manual.introLink)}</a></p>
    <p class="fit-elsewhere">${escapeHtml(copy.fit.elsewhere.presets)} <a href="../presets/">${escapeHtml(copy.fit.elsewhere.presetsLink)}</a> · ${escapeHtml(copy.fit.elsewhere.code)} <a href="../build/">${escapeHtml(copy.fit.elsewhere.codeLink)}</a></p>`;
}

/** Where an icon's picture comes from: packed into icon-data.js (tools/build-fit-icons.mjs), so it never depends on a separate file being there. */
const iconSrc = name => ICONS[name] || `../img/icons/icon_${name}.svg`;
const icon = name => `<img class="icon" src="${iconSrc(name)}" alt="" width="28" height="28">`;
const feetAndInchesShort = inches => `${Math.floor(inches / 12)} ft ${inches % 12} in`;


/* ---------- The stand-in: one of the finished characters, never redrawn ---------- */

/** The top of the height scale, in inches (6 ft 10 in is the tallest height offered). */
const SCALE_TOP = 84;
const SITS_GROUP = sits => (sits === "All over" ? "Even" : sits || "Even");

/**
 * What the stand-in shows for one sleeper: which character (shape and weight pick them), how tall they stand
 * (the sleeper's own height, the whole figure simply shown taller or shorter) and where the glow sits
 * (where they carry their weight). main.js updates the figure in place from this as answers change.
 */
export function standInState(copy, profile) {
  if (!profile) return null;
  const text = copy.fit.v2.match, height = profile.height || profile.body.height;
  const sits = profile.sits ? SITS_GROUP(profile.sits) : "";   // no glow until they have said where their weight sits
  const type = text.shapes[profile.bodyId] || profile.type;
  return {
    src: `../${profile.character.img}`, name: profile.character.name, type, sits,
    inches: height, top: 0, foot: 1,   // the cut-outs run from the top of the head to the soles
    mark: fill(text.mark, { feet: Math.floor(height / 12), inches: height % 12 }), glow: !sits || text.glow[sits].toLowerCase() === type.toLowerCase() ? "" : text.glow[sits]
  };
}

/** The stand-in figure: a height scale, a soft glow where the weight sits, and the character standing at their height. */
export function standInHtml(copy, profile, { hidden = false } = {}) {
  const state = standInState(copy, profile);
  const ticks = [4, 5, 6].map(feet => `<li style="--at:${feet * 12}"><span>${feet} ft</span></li>`).join("");
  return `
      <figure class="fit-standin mold" data-standin data-sits="${state ? state.sits : ""}"${hidden || !state ? " hidden" : ""} style="--inches:${state?.inches ?? 66};--top:${state?.top ?? 0};--foot:${state?.foot ?? 1};--scale-top:${SCALE_TOP}">
        <div class="standin-stage">
          <ol class="standin-ruler" aria-hidden="true">${ticks}</ol>
          <i class="standin-glow" aria-hidden="true"></i>
          <img class="standin-img" data-standin-img src="${escapeHtml(state?.src ?? "")}" alt="${escapeHtml(state?.name ?? "")}" width="348" height="900">
          <span class="standin-mark num" data-standin-mark>${escapeHtml(state?.mark ?? "")}</span>
        </div>
        <figcaption class="glass-caption"><strong data-standin-name>${escapeHtml(state?.name ?? "")}</strong><span data-standin-type>${escapeHtml(state?.type ?? "")}</span><span class="standin-sits" data-standin-glow>${escapeHtml(state?.glow ?? "")}</span></figcaption>
      </figure>`;
}

/** The words on the match screen that follow the character: the headline and the line under the figure. */
export function matchWords(copy, profile) {
  const text = copy.fit.v2.match, name = profile.character.name;
  const notes = [profile.flipped ? fill(text.flipped, { name }) : "", profile.supportMoved ? fill(text.supportMoved, { name }) : ""].filter(Boolean).join(" ");
  return { h1: headline(fill(text.prompt, { name })), lede: fill(text.body, { name, shape: (text.shapes[profile.bodyId] || profile.type).toLowerCase() }), notes };
}

/** The question screens. Each draws its own controls; main.js reads them back by their names (a-figure, a-height ...). */
const QUESTION_BODIES = {
  how(text, answers, side, more) {
    const used = answers.how === "photo", picking = answers.how === "character", figure = answers.figure === "m" ? "m" : "w";
    // "Pick someone like me": the thirteen body types as their characters, women or men
    const pickHtml = !picking ? "" : `
      <fieldset class="fit-sub fit-pick"><legend>${escapeHtml(text.pickPrompt)}</legend>
        <div class="seg-row well fit-pick-figure" style="--seg-count:2" role="group" aria-label="${escapeHtml(text.pickFigure)}">${Object.entries(text.figures).map(([id, label]) =>
          `<label class="seg"><input type="radio" name="a-figure" value="${id}"${figure === id ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("")}</div>
        <div class="choices fit-pick-grid">${more.bodies.map(body => { const person = body.people[figure];
          return `<label class="choice choice-pick sq"><input type="radio" name="a-pick" value="${body.id}"${String(answers.pick) === String(body.id) ? " checked" : ""}><img src="../${escapeHtml(person.img)}" alt="" width="90" height="180" loading="lazy"><strong>${escapeHtml(person.name)}</strong><span>${escapeHtml(body.type)}</span></label>`; }).join("")}</div>
      </fieldset>`;
    return `
      <div class="choices fit-how">
        <div class="fit-photo fit-how-photo" data-photo>
          <button class="choice sq choice-photo${used ? " is-used" : ""}" type="button" data-action="camera">${icon("scan")}<strong>${escapeHtml(used ? text.photoUsed : text.photo)}</strong><span>${escapeHtml(text.photoBlurb)}</span><em class="pill">${escapeHtml(text.best)}</em></button>
        </div>
        <p class="fit-how-or" aria-hidden="true">${escapeHtml(text.or)}</p>
        <label class="choice sq"><input type="radio" name="a-how" value="details"${answers.how === "details" ? " checked" : ""}>${icon("height")}<strong>${escapeHtml(text.details)}</strong><span>${escapeHtml(text.detailsBlurb)}</span></label>
        <label class="choice sq"><input type="radio" name="a-how" value="character"${picking ? " checked" : ""}>${icon("body")}<strong>${escapeHtml(text.character)}</strong><span>${escapeHtml(text.characterBlurb)}</span></label>
      </div>${pickHtml}
      <p class="field-hint">${escapeHtml(text.note)}</p>`;
  },
  body(text, answers, side, more) {
    const figures = Object.entries(text.figures).map(([id, label]) =>
      `<label class="choice choice-figure sq"><input type="radio" name="a-figure" value="${id}"${answers.figure === id ? " checked" : ""}><img src="../img/characters/${id === "w" ? "03w" : "08m"}.webp" alt="" width="120" height="240" loading="lazy"><strong>${escapeHtml(label)}</strong></label>`).join("");
    const heights = HEIGHTS.map(inches => `<option value="${inches}"${answers.height === inches ? " selected" : ""}>${feetAndInchesShort(inches)}</option>`).join("");
    return `
      <fieldset class="fit-sub"><legend>${escapeHtml(text.figure)}</legend><div class="choices choices-2">${figures}</div></fieldset>
      <div class="fit-measures">
        <label class="field">${icon("height")}<span>${escapeHtml(text.height)}</span>
          <select name="a-height"><option value="">${escapeHtml(text.heightPick)}</option>${heights}</select></label>
        <label class="field">${icon("weight")}<span>${escapeHtml(text.weight)}</span>
          <span class="unit-input"><input type="number" name="a-weight" inputmode="numeric" min="80" max="450" step="1" value="${answers.weight ?? ""}" placeholder="165"><span>${escapeHtml(text.weightUnit)}</span></span></label>
      </div>
      <p class="field-hint fit-weight-note" data-weight-note role="status"${weightOutOfRange(answers.weight) ? "" : " hidden"}>${escapeHtml(text.weightRange)}</p>
      ${standInHtml(more.copy, side?.profile, { hidden: !(answers.figure && (answers.height || answers.weight)) })}
      <p class="field-hint">${escapeHtml(text.standin)}</p>
      <p class="field-hint">${escapeHtml(text.note)}</p>`;
  },
  shape(text, answers, side, more) {
    const options = Object.entries(text.options).map(([id, [label, hint]]) =>
      `<label class="choice sq"><input type="radio" name="a-sits" value="${escapeHtml(id)}"${answers.sits === id ? " checked" : ""}>${icon(text.icons[id])}<strong>${escapeHtml(label)}</strong><span>${escapeHtml(hint)}</span></label>`).join("");
    return `
      ${answers.how === "photo" ? `<p class="field-hint fit-photo-note">${escapeHtml(text.photoDone)}</p>` : ""}
      <div class="fit-with-standin">
        <div class="choices choices-icons">${options}</div>
        ${standInHtml(more.copy, side?.profile)}
      </div>`;
  },
  match(text, answers, side, more) {
    const profile = side?.profile;
    if (!profile) return "";
    const words = matchWords(more.copy, profile), figure = answers.figure === "m" ? "m" : "w", bodyText = more.copy.fit.v2.body;
    const height = answers.height || profile.body.height, sits = SITS_GROUP(answers.sits || profile.body.sits);
    const heights = HEIGHTS.map(inches => `<option value="${inches}"${height === inches ? " selected" : ""}>${feetAndInchesShort(inches)}</option>`).join("");
    const sitsRow = Object.entries(text.sitsShort).map(([id, label]) =>
      `<label class="seg"><input type="radio" name="a-sits" value="${id}"${sits === id ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("");
    // the flip: every body type as its character. Only a shape the sleeper picked themselves is checked; the closest one is marked.
    const flips = more.bodies.map(body => { const person = body.people[figure], on = profile.flipped && String(answers.shape) === String(body.id);
      return `<label class="choice choice-flip sq${!profile.flipped && body.id === profile.bodyId ? " is-closest" : ""}"><input type="radio" name="a-shape" value="${body.id}"${on ? " checked" : ""}><img src="../${escapeHtml(person.img)}" alt="" width="58" height="150" loading="lazy"><strong>${escapeHtml(person.name)}</strong></label>`; }).join("");
    return `
      <div class="fit-with-standin is-match">
        ${standInHtml(more.copy, profile)}
        <div>
          <p class="lede" data-match-lede>${escapeHtml(words.lede)}</p>
          <p class="field-hint" data-match-notes${words.notes ? "" : " hidden"}>${escapeHtml(words.notes)}</p>
          <fieldset class="fit-sub fit-adjust-you"><legend>${escapeHtml(text.adjust)}</legend>
            <div class="fit-measures">
              <label class="field">${icon("height")}<span>${escapeHtml(bodyText.height)}</span><select name="a-height">${heights}</select></label>
              <label class="field">${icon("weight")}<span>${escapeHtml(bodyText.weight)}</span>
                <span class="unit-input"><input type="number" name="a-weight" inputmode="numeric" min="80" max="450" step="1" value="${answers.weight ?? profile.body.weight}"><span>${escapeHtml(bodyText.weightUnit)}</span></span></label>
            </div>
            <p class="field-hint fit-weight-note" data-weight-note role="status"${weightOutOfRange(answers.weight) ? "" : " hidden"}>${escapeHtml(bodyText.weightRange)}</p>
            <div class="seg-row well fit-sits-row" style="--seg-count:4" role="group" aria-label="${escapeHtml(text.sits)}">${sitsRow}</div>
          </fieldset>
        </div>
      </div>
      <fieldset class="fit-sub fit-flip"><legend>${escapeHtml(text.flip)}</legend>
        <div class="fit-flip-row">${flips}</div>
        <p class="field-hint">${escapeHtml(text.flipNote)}</p>
      </fieldset>`;
  },
  sleep(text, answers) {
    const poses = posesOf(answers), split = splitOf(answers) || (poses.length > 1 ? evenSplit(poses) : null);
    const cards = Object.entries(text.options).map(([id, label]) =>
      `<label class="choice sq"><input type="checkbox" name="a-poses" value="${id}"${poses.includes(id) ? " checked" : ""}>${icon(id)}<strong>${escapeHtml(label)}</strong></label>`).join("");
    // more than one position: how much of the night in each, and the one they would keep
    const rows = !split ? "" : poses.map(pose => `
          <label class="split-row" data-pose="${pose}"><span>${escapeHtml(text.options[pose])}</span>
            <input type="range" name="s-split" data-pose="${pose}" min="5" max="${100 - 5 * (poses.length - 1)}" step="5" value="${split[pose]}">
            <output class="num" data-split-out="${pose}">${split[pose]}%</output></label>`).join("");
    const bar = !split ? "" : `<div class="split-bar sq" aria-hidden="true">${poses.map(pose => `<i data-split-bar="${pose}" data-pose="${pose}" style="flex-grow:${split[pose]}"></i>`).join("")}</div>`;
    const one = poses.map(pose => `<label class="pill-check"><input type="radio" name="a-one" value="${pose}"${answers.one === pose ? " checked" : ""}><span class="pill">${escapeHtml(text.options[pose])}</span></label>`).join("");
    return `
      <p class="fit-adjust-lede">${escapeHtml(text.hint)}</p>
      <div class="choices choices-icons">${cards}</div>
      ${split ? `<fieldset class="fit-sub fit-split"><legend>${escapeHtml(text.split)}</legend>${bar}${rows}<p class="field-hint">${escapeHtml(text.splitNote)}</p></fieldset>
      <fieldset class="fit-sub fit-one"><legend>${escapeHtml(text.one)}</legend><div class="pill-row">${one}</div></fieldset>` : ""}`;
  },
  feel(text, answers) {
    const options = Object.entries(text.options).map(([id, [label, hint]]) =>
      `<label class="choice sq"><input type="radio" name="a-feel" value="${id}"${answers.feel === id ? " checked" : ""}>${icon(id === "softer" ? "plush" : id === "firmer" ? "firm" : "medium")}<strong>${escapeHtml(label)}</strong><span>${escapeHtml(hint)}</span></label>`).join("");
    return `<div class="choices choices-icons">${options}</div><p class="field-hint">${escapeHtml(text.note)}</p>`;
  },
  care(text, answers) {
    const options = CARE_POINTS.map(id => { const [label, hint] = text.options[id];
      return `<label class="choice sq choice-care"><input type="checkbox" name="a-care" value="${id}"${(answers.care || []).includes(id) ? " checked" : ""}>${icon(text.icons[id])}<strong>${escapeHtml(label)}</strong><span>${escapeHtml(hint)}</span></label>`; }).join("");
    return `<p class="fit-adjust-lede">${escapeHtml(text.body)}</p><div class="choices choices-icons choices-care">${options}</div><p class="field-hint">${escapeHtml(text.none)}</p><p class="field-hint fit-care-note">${escapeHtml(text.note)}</p>`;
  },
  allergy(text, answers) {
    const options = Object.entries(text.options).map(([id, label]) =>
      `<label class="choice sq"><input type="checkbox" name="a-allergies" value="${id}"${(answers.allergies || []).includes(id) ? " checked" : ""}><strong>${escapeHtml(label)}</strong></label>`).join("");
    return `<div class="choices choices-2">${options}</div><p class="field-hint">${escapeHtml(text.none)}</p>`;
  }
};

/** The first card: your first name, and whether this is for you alone or for you and a partner. */
export function whoView(copy, flow) {
  const text = copy.fit.v2.who, [mine = "", theirs = ""] = flow.names || [];
  const choice = (value, [label, hint], on) => `<label class="choice sq"><input type="radio" name="w-together" value="${value}"${on ? " checked" : ""}><strong>${escapeHtml(label)}</strong><span>${escapeHtml(hint)}</span></label>`;
  return `
    <p class="eyebrow fit-name">${escapeHtml(copy.fit.name)}</p>
    <div class="fit-question fit-q-who">
      <h1 tabindex="-1">${headline(text.prompt)}</h1>
      <label class="field fit-name-field"><span>${escapeHtml(text.name)}</span><input type="text" name="w-name0" value="${escapeHtml(mine)}" autocomplete="given-name" autocapitalize="words" maxlength="24" enterkeyhint="next"></label>
      <fieldset class="fit-sub"><legend>${escapeHtml(text.forWho)}</legend><div class="choices">
        ${choice("solo", text.solo, flow.together === false)}${choice("both", text.both, flow.together === true)}</div></fieldset>
      ${flow.together === true ? `<label class="field fit-name-field"><span>${escapeHtml(text.partnerName)}</span><input type="text" name="w-name1" value="${escapeHtml(theirs)}" autocomplete="off" autocapitalize="words" maxlength="24" enterkeyhint="next"></label>` : ""}
      <p class="field-hint">${escapeHtml(text.note)}</p>
    </div>
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next"${flow.together === null || flow.together === undefined ? " disabled" : ""}>${escapeHtml(copy.ui.next)}</button>
    </div>`;
}

/** Which bed are we building? Hybrid, Performance or Natural (and "help me choose"); the block bed beside it takes that bed's foam color. */
export function bedView(copy, flow, bedData) {
  const text = copy.fit.v2.bed, codes = copy.fit.model.codes;
  const current = flow.picked || flow.model?.bed || null;
  const sizes = bedData.sizes.filter(size => size.sides !== 1 || isSolo(flow));   // a Twin XL is one side: offered to one sleeper
  const size = sizes.find(each => each.id === (flow.model?.size || flow.size)) || sizes[0];
  const hybrid = bedData.lines.find(line => line.id === 1).fromPrice;
  const card = line => {
    const slug = slugFor(line), code = codes[line.id];
    return `<label class="choice sq choice-model"><input type="radio" name="b-bed" value="${slug}"${current === slug ? " checked" : ""}>
        ${modelTagHtml(code.replace(/^./, first => first.toUpperCase()), line.id)}
        <strong>${escapeHtml(line.name)}</strong>
        <span>${escapeHtml(text.lines[line.id])}</span>
        <span class="choice-meta">${escapeHtml(fill(text.inSize, { price: `$${bedPrice(line.id, null, bedData.pricing, hybrid, size).toLocaleString("en-US")}`, size: size.label }))} · ${escapeHtml(line.where === "online" ? text.online : text.store)}</span>
      </label>`;
  };
  const [autoLabel, autoHint] = text.auto;
  return `
    <p class="eyebrow fit-name">${escapeHtml(copy.fit.name)}</p>
    <div class="fit-question fit-q-bed">
      <h1 tabindex="-1">${headline(text.prompt)}</h1>
      <p class="fit-adjust-lede">${escapeHtml(text.body)}</p>
      <fieldset class="fit-sub fit-size"><legend>${escapeHtml(text.size)}</legend>
        <div class="seg-row well" style="--seg-count:${sizes.length}" role="group" aria-label="${escapeHtml(text.size)}">${sizes.map(each =>
          `<label class="seg"><input type="radio" name="b-size" value="${each.id}"${each.id === size.id ? " checked" : ""}><span>${escapeHtml(each.short || each.label)}</span></label>`).join("")}</div>
        <p class="field-hint num">${escapeHtml(size.note || "")}</p>
      </fieldset>
      <div class="choices fit-models">${bedData.lines.map(card).join("")}
        <label class="choice sq choice-model is-auto"><input type="radio" name="b-bed" value="auto"${current === "auto" ? " checked" : ""}><strong>${escapeHtml(autoLabel)}</strong><span>${escapeHtml(autoHint)}</span></label>
      </div>
    </div>
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next"${current ? "" : " disabled"}>${escapeHtml(copy.ui.next)}</button>
    </div>`;
}

/** A weight was typed, and it is outside what the body types cover. */
export const weightOutOfRange = weight => weight !== null && weight !== undefined && weight !== "" && !(weight >= 80 && weight <= 450);

/** Can this screen move on yet? */
export function screenReady(screen, answers) {
  if (screen === "how") return answers.how === "character" ? Boolean(answers.pick) : Boolean(answers.how);
  if (screen === "body") return Boolean(answers.figure && answers.height && answers.weight >= 80 && answers.weight <= 450);
  if (screen === "shape") return Boolean(answers.sits);
  if (screen === "sleep") return answers.poses?.length ? answers.poses.length === 1 || Boolean(answers.one) : Boolean(answers.usual);
  if (screen === "feel") return Boolean(answers.feel);
  return true;
}

export function questionView(copy, flow, bedData, bed) {
  const text = copy.fit.v2[flow.screen], answers = flow.answers[flow.sleeper];
  const side = bed?.sides?.[flow.sleeper];
  const name = flow.names?.[flow.sleeper];
  const prompt = flow.screen === "match" && side?.profile ? fill(text.prompt, { name: side.profile.character.name })
    : flow.screen === "how" && name ? fill(text.promptNamed, { name }) : text.prompt;
  return `
    <p class="fit-who" data-sleeper="${flow.sleeper}">${escapeHtml(sleeperLabel(copy, flow.sleeper))}${flow.screen === "match" ? ` · <span class="muted">${escapeHtml(text.eyebrow)}</span>` : ""}</p>
    <div class="fit-question fit-q-${flow.screen}">
      <h1 tabindex="-1"${flow.screen === "match" ? " data-match-h1" : ""}>${headline(prompt)}</h1>
      ${QUESTION_BODIES[flow.screen](text, answers, side, { bodies: bedData.bodies, figures: copy.fit.v2.body.figures, copy })}
    </div>
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next"${screenReady(flow.screen, answers) ? "" : " disabled"}>${escapeHtml(copy.ui.next)}</button>
    </div>`;
}

/**
 * The three beds, asked once after everyone's questions: each one defined (top, comfort blocks, feel), the
 * one the answers point to marked "We suggest", and the one being built checked. Picking a bed sets the top
 * and the foam every comfort block starts in; any block's foam can still be swapped on the next screen.
 */
export function materialsView(copy, flow, bed, bedData) {
  const text = copy.fit.v2.materials, current = lineIdOf(flow) || bed.line.id, suggested = bed.answersLine;
  const answers = (isSolo(flow) ? flow.answers.slice(0, 1) : flow.answers).filter(Boolean);
  const noLatex = answers.some(each => (each.allergies || []).includes("latex")), noWool = answers.some(each => (each.allergies || []).includes("wool"));
  const cards = bedData.lines.map(line => {
    const info = text.beds[line.id];
    const warning = modelOf(line.id).foam === "latex" && noLatex ? text.latexWarning : modelOf(line.id).top === "quilted" && noWool ? text.woolWarning : "";
    return `
      <label class="choice sq choice-edition"><input type="radio" name="m-bed" value="${line.slug}"${line.id === current ? " checked" : ""}>
        ${modelTagHtml(copy.fit.model.codes[line.id].replace(/^./, first => first.toUpperCase()), line.id)}
        <strong>${escapeHtml(line.name)}${line.id === suggested.id ? ` <em class="pill pill-honey">${escapeHtml(text.suggest)}</em>` : ""}</strong>
        <span>${escapeHtml(info.line)}</span>
        <ul class="edition-facts">${text.facts.map((label, index) => `<li><b>${escapeHtml(label)}</b> ${escapeHtml(info.facts[index])}</li>`).join("")}</ul>
        <span class="choice-meta">${escapeHtml(fill(copy.fit.v2.bed.from, { price: `$${line.fromPrice.toLocaleString("en-US")}` }))}</span>
        ${warning ? `<p class="adjust-flag" data-level="caution">${escapeHtml(warning)}</p>` : ""}
      </label>`;
  }).join("");
  return `
    <p class="eyebrow fit-name">${escapeHtml(copy.fit.name)}</p>
    <div class="fit-question fit-q-materials">
      <h1 tabindex="-1">${headline(text.prompt)}</h1>
      <p class="fit-adjust-lede">${escapeHtml(text.body)}</p>
      <div class="choices fit-editions">${cards}</div>
      <p class="field-hint fit-suggest-why">${escapeHtml(fill(text.why[bed.why], { name: suggested.name }))}</p>
      <p class="field-hint">${escapeHtml(text.swap)}</p>
      <p class="field-hint">${escapeHtml(text.note)}</p>
    </div>
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next">${escapeHtml(text.next)}</button>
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
function zoneExplained(copy, side, zone, zoneIndex, pair, reasonIds, foamName) {
  const text = copy.fit.explain, zoneKey = EXPLAIN_ZONES[zoneIndex];
  const feel = text.feel.replace("{comfort}", side.comfort[zoneIndex]).replace("{support}", side.support[zoneIndex]).replace("{foam}", foamName);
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
  const reasons = reasonsFor(flow.skipped ? {} : side.profile ? { pose: side.profile.pose } : flow.answers[index]);
  // Care points: say so on the zones they changed (the rules are js/fit/care.js)
  const care = side.isTuned ? null : side.profile?.care;
  for (const [zone, points] of (care?.changed || []).entries()) for (const point of points) reasons[EXPLAIN_ZONES[zone]].push(`care-${point}`);
  const v2 = copy.fit.v2, profile = side.profile;
  const who = profile ? `
      <div class="fit-side-who">
        <img src="../${escapeHtml(profile.character.img)}" alt="" width="64" height="128" loading="lazy">
        <p><strong>${escapeHtml(profile.character.name)}</strong><span class="muted">${escapeHtml(profile.type)}</span>
          ${profile.combination ? `<span class="pill">${escapeHtml(v2.comboChip)}</span>` : ""}
          ${profile.split ? `<span class="muted num">${escapeHtml(Object.entries(profile.split).map(([pose, percent]) => fill(v2.sleep.share, { pose: v2.sleep.short[pose], percent })).join(" · "))}</span>` : ""}
          ${profile.supportMoved ? `<span class="muted">${escapeHtml(fill(v2.match.supportMoved, { name: profile.character.name }))}</span>` : ""}
          ${profile.allergies.length ? `<span class="muted">${escapeHtml(fill(v2.allergy.noted, { list: profile.allergies.map(id => v2.allergy.options[id]).join(", ") }))}</span>` : ""}</p>
      </div>` : "";
  // Each zone's small mark shows both sleepers' colors for that zone, never one flat swatch
  const both = bed.sides.map((each, sideIndex) => zoneColors(each, foamsFor(flow, sideIndex)));
  const pairs = [0, 1, 2].map(zone => flow.solo ? { left: both[0][zone] } : { left: both[0][zone], right: both[1][zone] });
  return `
    <section class="card fit-side" data-sleeper="${index}">
      <p class="fit-who" data-sleeper="${index}">${escapeHtml(sleeperLabel(copy, index))}</p>
      ${who}
      <ul class="zone-list">${zones.map((zone, zoneIndex) =>
        zoneExplained(copy, side, zone, zoneIndex, pairs[zoneIndex], reasons[EXPLAIN_ZONES[zoneIndex]], copy.fit.config.foams[foamsFor(flow, index)[zoneIndex]].toLowerCase())).join("")}</ul>
      <p class="muted">${escapeHtml(copy.ui.pillow)}: ${escapeHtml(side.pillow)} · ${escapeHtml(copy.fit.tune.alignment)}: ${escapeHtml(side.alignment)}</p>
      ${care?.pillow ? `<p class="muted">${escapeHtml(v2.care.pillow)}</p>` : ""}
      ${care?.flag ? `<p class="muted">${escapeHtml(v2.care.injury)}</p>` : ""}
      ${care?.points.length ? `<p class="field-hint">${escapeHtml(v2.care.note)}</p>` : ""}
    </section>`;
}

/**
 * The bed these answers point to, against the bed the visitor started from,
 * with a way to keep the build: their own email, or a store.
 */
function modelCard(copy, flow, bed, bedData, color) {
  const text = copy.fit.model, line = bed.line, code = text.codes[line.id], foamNames = copy.fit.config.foams;
  const pointsTo = bed.answersLine || line;   // the bed the answers point to, against the one being built
  // by hand there are no answers to point anywhere; otherwise: it matches, or the answers lean to another bed (both work)
  const verdict = flow.manual || flow.skipped ? "" : line.id === pointsTo.id ? text.match : text.other;
  const swapped = hasSwappedFoam(flow) ? fill(text.swapped, { top: text.tops[topOf(flow)], foams: [...new Set([0, 1].flatMap(index => foamsFor(flow, index)))].map(foam => foamNames[foam].toLowerCase()).join(" and ") }) : "";
  const sides = (isSolo(flow) ? [bed.sides[0]] : bed.sides).map((side, index) =>
    `${copy.ui.sleepers[index]}: ${["shoulders", "hips", "legs"].map((zone, z) => `${zone} ${side.comfort[z]} ${foamNames[foamsFor(flow, index)[z]].toLowerCase()} on ${side.support[z]}`).join(", ")}`).join("\n");
  const bedCode = bedCodeFor(flow, bed);
  const link = new URL(`../build/?code=${bedCode}`, location.href).href;
  const edition = text.tops[topOf(flow)];
  const mail = `mailto:?subject=${encodeURIComponent(text.emailSubject)}&body=${encodeURIComponent(fill(text.emailBody, { name: line.name, code, number: color.number, bedCode, sides, link, edition }))}`;
  return `
    <section class="card fit-model mold">
      <p class="eyebrow">${escapeHtml(text.eyebrow)}</p>
      <h2><strong>${escapeHtml(line.name)}</strong> ${modelTagHtml(code.replace(/^./, first => first.toUpperCase()), line.id)} <span class="pill">${escapeHtml(copy.fit.color.label)} ${escapeHtml(copy.fit.color.number.replace("{number}", color.number))}</span></h2>
      ${verdict ? `<p>${escapeHtml(fill(verdict, { name: line.name, code, other: pointsTo.name, otherCode: text.codes[pointsTo.id] }))}</p>` : ""}
      ${swapped ? `<p class="fit-swapped">${escapeHtml(swapped)}</p>` : ""}
      <div class="btn-row fit-buy-row">
        <button class="btn" type="button" data-action="add-bed">${escapeHtml(text.add)}</button>
        <button class="btn btn-quiet" type="button" data-action="${flow.manual ? "tune" : "back"}">${escapeHtml(flow.manual ? text.customize : copy.fit.review.change)}</button>
      </div>
      <p class="fit-code"><span class="fit-qr" data-qr="${bedCode}" data-qr-label="${escapeHtml(text.codeLabel)}"></span><span>${escapeHtml(text.codeLabel)}</span> <a class="num" href="../build/?code=${bedCode}"><strong>${bedCode}</strong></a></p>
      <p class="field-hint">${escapeHtml(text.codeNote)}</p>
      <div class="fit-keep">
        <p class="fit-keep-title"><strong>${escapeHtml(text.keep)}</strong> <span class="muted">${escapeHtml(text.emailNote)}</span></p>
        <div class="fit-keep-row">
          <a class="keep-btn mold sq is-main" href="${mail}"><img class="icon" src="${iconSrc("email")}" alt="" width="26" height="26"><span>${escapeHtml(text.email)}</span></a>
          <button class="keep-btn mold sq" type="button" data-action="save-pdf">${escapeHtml(text.save)}</button>
          <button class="keep-btn mold sq" type="button" data-action="copy-link" data-link="${escapeHtml(link)}" data-done="${escapeHtml(text.copied)}">${escapeHtml(text.copy)}</button>
        </div>
      </div>
      <div class="btn-row">
        <a class="btn btn-quiet" href="../beds/${slugFor(line)}/index.html">${escapeHtml(fill(text.see, { name: line.name }))}</a>
        <a class="btn btn-quiet" href="../stores/index.html">${escapeHtml(copy.ui.sendToStore)}</a>
      </div>
    </section>`;
}

/** The pattern (js/shared/bed-code.js): the whole bed, readable: which bed, size, build, check, each side's support, then the comfort. */
export function bedCodeFor(flow, bed) {
  return encodeBed({ sides: bed.sides, size: flow.model?.size || "Q", line: bed.line?.id, foams: [foamsFor(flow, 0), foamsFor(flow, isSolo(flow) ? 0 : 1)] });   // just me: both sides carry the one build
}

/**
 * The finished bed as the build sheet draws it (js/shared/fit-sheet.js): names as typed, how each one sleeps,
 * the bed, and each side's levels and foams. Nothing about a body goes in.
 */
export function sheetBuild(copy, flow, bed) {
  const solo = isSolo(flow);
  const sleeps = flow.answers.slice(0, solo ? 1 : 2).map(answers => (answers.usual ? ((answers.also || []).length ? "combo" : answers.usual) : null));
  return {
    names: (solo ? [0] : [0, 1]).map(index => flow.names?.[index] || sleeperLabel(copy, index)), solo,
    sleeps: sleeps.every(Boolean) ? sleeps : [],
    model: bed.line?.id || 2, top: modelOf(bed.line?.id).top, size: flow.model?.size || "Q",
    sides: [0, 1].map(index => { const side = bed.sides[solo ? 0 : index]; return { support: [...side.support], comfort: [...side.comfort], foams: foamsFor(flow, solo ? 0 : index) }; }),
    code: bedCodeFor(flow, bed), store: null
  };
}

/** A person's card: who they sleep like, their side's glass, and the side's code. */
function personCard(copy, flow, side, index, code, fit) {
  const v2 = copy.fit.v2, text = copy.fit.config, profile = side.profile;
  const flag = sideFlag(side, fit, flow.manual ? 0 : side.alignmentRank);   // by hand there is no body to check against
  const stack = [0, 1, 2].map(zone => `<span class="mini-zone"><i class="pane sq is-coil" style="--c:${coilColor(side.support[zone])};--a:0.9"></i><i class="pane sq" style="--c:${foamColor(foamsFor(flow, index)[zone], side.comfort[zone])};--a:${FOAM_FULLNESS[side.comfort[zone]]}"></i></span>`).join("");
  return `
      <button class="fit-person mold${(flow.focus ?? 0) === index ? " is-active" : ""}" type="button" data-action="focus" data-side="${index}" aria-pressed="${(flow.focus ?? 0) === index}">
        ${profile ? `<img src="../${escapeHtml(profile.character.img)}" alt="" width="80" height="160" loading="lazy">` : `<span class="fit-person-mark" aria-hidden="true"></span>`}
        <span class="fit-person-text">
          <span class="fit-who" data-sleeper="${index}">${escapeHtml(sleeperLabel(copy, index))}</span>
          <strong>${escapeHtml(profile ? fill(index === 0 ? v2.match.prompt : v2.match.partner, { name: profile.character.name }).replace(/\*/g, "") : sleeperLabel(copy, index))}</strong>
          ${profile ? `<span class="muted">${escapeHtml(profile.type)}${profile.combination ? ` · ${escapeHtml(v2.comboChip)}` : ""}</span>` : ""}
          <span class="fit-person-code"><span class="muted">${escapeHtml(text.codeLabel)}</span> <strong class="num">${escapeHtml(code)}</strong></span>
          <span class="flag-chip" data-level="${flag}">${escapeHtml(text.status[flag])}</span>
        </span>
        <span class="mini-stack" aria-hidden="true">${stack}</span>
      </button>`;
}

/** One layer of one zone: softer, the level now, firmer. */
function stepper(text, layer, side, sideIndex, zone, levels) {
  const now = side[layer][zone], at = levels.indexOf(now);
  const label = layer === "comfort" ? text.top : text.support;
  return `<div class="stepper" role="group" aria-label="${escapeHtml(`${text.zones[zone]}, ${label}`)}">
          <span class="stepper-label">${escapeHtml(label)}</span>
          <button class="step-btn mold" type="button" data-action="step" data-side="${sideIndex}" data-layer="${layer}" data-zone="${zone}" data-dir="-1" aria-label="${escapeHtml(text.softer)}"${at <= 0 ? " disabled" : ""}><img src="${iconSrc("minus")}" alt="" width="18" height="18"></button>
          <strong class="step-value" aria-live="polite">${escapeHtml(now)}</strong>
          <button class="step-btn mold" type="button" data-action="step" data-side="${sideIndex}" data-layer="${layer}" data-zone="${zone}" data-dir="1" aria-label="${escapeHtml(text.firmer)}"${at >= levels.length - 1 ? " disabled" : ""}><img src="${iconSrc("plus")}" alt="" width="18" height="18"></button>
        </div>`;
}

/**
 * The comfort foam of one zone. All three foams, whichever bed is being built: the bed's own comes first,
 * and either of the others can be swapped in (a Natural top over memory foam, and so on).
 */
function foamRow(text, flow, sideIndex, zone) {
  const now = foamsFor(flow, sideIndex)[zone], own = bedFoam(flow);
  const order = [own, ...FOAMS.filter(foam => foam !== own)];
  return `<div class="config-foam" role="group" aria-label="${escapeHtml(`${text.zones[zone]}, ${text.foam}`)}">
          <span class="stepper-label">${escapeHtml(text.foam)}</span>
          <div class="seg-row sq config-tabs" style="--seg-count:3">${order.map(foam =>
            `<button class="seg-tab${foam === now ? " is-on" : ""}" type="button" aria-pressed="${foam === now}" data-action="foam" data-side="${sideIndex}" data-zone="${zone}" data-foam="${foam}"><i class="foam-chip" data-foam="${foam}" aria-hidden="true"></i>${escapeHtml(text.foams[foam])}</button>`).join("")}</div>
        </div>`;
}

/** Hybrid, Performance or Natural: switching changes the top and puts every comfort block on that bed's foam. */
function modelSwitch(copy, bed, bedData) {
  const codes = copy.fit.model.codes;
  return `<div class="config-edition config-model">
      <p class="stepper-label" id="model-label">${escapeHtml(copy.fit.config.model)}</p>
      <div class="seg-row sq config-tabs" style="--seg-count:3" role="group" aria-labelledby="model-label">${bedData.lines.map(line =>
        `<button class="seg-tab${line.id === bed.line.id ? " is-on" : ""}" type="button" aria-pressed="${line.id === bed.line.id}" data-action="model" data-bed="${slugFor(line)}">${escapeHtml(line.name)}</button>`).join("")}</div>
      <p class="config-edition-note muted">${modelTagHtml(codes[bed.line.id].replace(/^./, first => first.toUpperCase()), bed.line.id)} ${escapeHtml(copy.fit.v2.bed.lines[bed.line.id])}</p>
      <p class="config-edition-note muted">${escapeHtml(copy.fit.config.topNote[modelOf(bed.line.id).top])}</p>
    </div>`;
}

/**
 * The configurator: the bed to build, then the side in focus zone by zone: the comfort block (softer, firmer
 * and its foam) and the coil block under it. A guardrail sits under each zone. The top is not here: it is
 * one fixed piece, so there is nothing to choose on it.
 */
function configurator(copy, flow, bed, fits, bedData) {
  const text = copy.fit.config, sideIndex = flow.solo ? 0 : (flow.focus ?? 0), side = bed.sides[sideIndex], fit = fits[sideIndex];
  const zones = [0, 1, 2].map(zone => {
    const flag = zoneFlag(side, fit, zone);
    return `
      <li class="config-zone${flow.zone === zone ? " is-open" : ""}" data-level="${flag.level}">
        <button class="config-zone-head" type="button" data-action="zone" data-zone="${zone}">
          <img class="icon" src="${iconSrc(["shoulders", "hips", "legs"][zone])}" alt="" width="28" height="28">
          <strong>${escapeHtml(text.zones[zone])}</strong>
          <span class="muted">${escapeHtml(fill(text.fit, { comfort: fit.comfort[zone], support: fit.support[zone] }))}</span>
        </button>
        <div class="config-steppers">
          ${stepper(text, "comfort", side, sideIndex, zone, COMFORT_LEVELS)}
          ${stepper(text, "support", side, sideIndex, zone, SUPPORT_LEVELS)}
        </div>
        ${foamRow(text, flow, sideIndex, zone)}
        <p class="config-flag" data-level="${flag.level}">${flag.level === "danger" ? `<strong>${escapeHtml(text.status.danger)}</strong> ` : ""}${escapeHtml(text.flags[flag.reason])}</p>
      </li>`;
  }).join("");
  // both sleepers matched to the same character: "Dana's side" twice says nothing, so name the sleepers instead
  const sameMatch = bed.sides.length > 1 && bed.sides.every(each => each.profile?.character.name === bed.sides[0].profile?.character.name);
  const tabs = flow.solo ? "" : `<div class="seg-row sq config-tabs" role="tablist">${bed.sides.map((each, index) =>
    `<button class="seg-tab${index === sideIndex ? " is-on" : ""}" type="button" role="tab" aria-selected="${index === sideIndex}" data-action="focus" data-side="${index}">${escapeHtml(each.profile && !sameMatch ? fill(text.sideTab, { name: each.profile.character.name }) : sleeperLabel(copy, index))}</button>`).join("")}</div>`;
  return `
    <section class="fit-config" id="fit-config" aria-labelledby="config-heading">
      <h2 id="config-heading" class="visually-hidden">${escapeHtml(text.eyebrow)}</h2>
      ${modelSwitch(copy, bed, bedData)}
      ${tabs}
      <ol class="config-zones">${zones}</ol>
      ${side.isTuned ? `<button class="btn btn-quiet" type="button" data-action="reset" data-side="${sideIndex}">${escapeHtml(text.reset)}</button>` : ""}
    </section>`;
}

/**
 * The result: each person's card, the bed built to the right (the 3D bed in the art panel),
 * a configurator to change any layer with guardrails, then the bed these answers point to and how to buy it.
 * @param fits  each side's fit before any hand changes: [{ comfort, support }]
 */
export function resultView(copy, flow, bed, bedData, color, fits) {
  const sides = isSolo(flow) ? [bed.sides[0]] : bed.sides;
  const codes = color.number.split(" / ");
  const text = copy.fit.config, review = copy.fit.review;
  return `
    <div class="fit-hero">
      <p class="eyebrow">${escapeHtml(text.eyebrow)}</p>
      <h1 class="is-set-light" tabindex="-1">${headline(flow.manual ? text.headline : review.headline)}</h1>
      <p class="lede">${escapeHtml(flow.manual ? text.body : review.body)}</p>
    </div>
    ${modelCard(copy, flow, bed, bedData, color)}
    <div class="fit-people" data-count="${sides.length}">${sides.map((side, index) => personCard(copy, flow, side, index, codes[index] || codes[0], fits[index])).join("")}</div>
    ${flow.manual ? configurator(copy, flow, bed, fits, bedData) : ""}
    <details class="fit-why">
      <summary>${escapeHtml(text.why)}</summary>
      <div class="fit-sides" data-count="${sides.length}">${sides.map((side, index) => sideExplained(copy, flow, bed, side, index, bedData.zones)).join("")}</div>
    </details>
    <div class="btn-row">
      ${flow.manual ? `<a class="btn" href="../fit/">${escapeHtml(copy.fit.manual.toFit)}</a>
      <button class="btn btn-quiet" type="button" data-action="restart">${escapeHtml(copy.fit.manual.restart)}</button>`
      : `<button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn btn-quiet" type="button" data-action="restart">${escapeHtml(copy.ui.startOver)}</button>`}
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

/**
 * The comfort step, after the bed is picked and before the result. Support is shown as set (it comes from the
 * body type). The comfort block we recommend is shown zone by zone, with Softer and Firmer and the foam to swap.
 * A zone a care point changed says so, and a foam our builders would try first is offered, never applied.
 * @param fits  each side's fit before any hand changes: [{ comfort, support }]
 */
export function comfortView(copy, flow, bed, fits) {
  const text = copy.fit.v2.comfort, config = copy.fit.config, care = copy.fit.v2.care;
  const solo = isSolo(flow), sideIndex = solo ? 0 : (flow.focus ?? 0), side = bed.sides[sideIndex], fit = fits[sideIndex];
  const tabs = solo ? "" : `<div class="seg-row sq config-tabs" role="tablist">${bed.sides.map((each, index) =>
    `<button class="seg-tab${index === sideIndex ? " is-on" : ""}" type="button" role="tab" aria-selected="${index === sideIndex}" data-action="focus" data-side="${index}">${escapeHtml(sleeperLabel(copy, index))}</button>`).join("")}</div>`;
  const cared = fits[sideIndex].profile?.care, tryFoams = careFoams(flow, sideIndex);
  const rows = [0, 1, 2].map(zone => {
    const now = side.comfort[zone], at = COMFORT_LEVELS.indexOf(now), flag = zoneFlag(side, fit, zone), same = now === fit.comfort[zone];
    const button = (dir, label) => `<button class="adjust-btn mold sq" type="button" data-action="step" data-side="${sideIndex}" data-layer="comfort" data-zone="${zone}" data-dir="${dir}"${(dir < 0 ? at <= 0 : at >= COMFORT_LEVELS.length - 1) ? " disabled" : ""}>${escapeHtml(label)}</button>`;
    const because = (cared?.changed[zone] || []).map(point => care.because[point]).filter(Boolean);
    return `
      <li class="adjust-zone mold sq${same ? "" : " is-changed"}">
        <p class="adjust-head"><img class="icon" src="${iconSrc(["shoulders", "hips", "legs"][zone])}" alt="" width="28" height="28"><strong>${escapeHtml(config.zones[zone])}</strong>
          <span class="adjust-support"><i class="foam-chip" style="background:${coilColor(side.support[zone])}" aria-hidden="true"></i>${escapeHtml(fill(text.support, { support: side.support[zone] }))}</span></p>
        <p class="adjust-rec muted">${escapeHtml(fill(text.recommend, { comfort: fit.comfort[zone] }))}${because.length ? ` <span class="adjust-care">${escapeHtml(because.join(" "))}</span>` : ""}</p>
        <div class="adjust-row" role="group" aria-label="${escapeHtml(`${config.zones[zone]}, ${config.top}`)}">
          ${button(-1, config.softer)}
          <strong class="adjust-value" aria-live="polite">${escapeHtml(now)}</strong>
          ${button(1, config.firmer)}
        </div>
        ${foamRow(config, flow, sideIndex, zone)}
        ${tryFoams[zone] ? `<p class="adjust-try-zone"><span>${escapeHtml(fill(care.tryFoam, { foam: config.foams[tryFoams[zone]].toLowerCase() }))} ${escapeHtml(care.tryWhy[tryFoams[zone]] || "")}</span>
          <button class="btn btn-quiet btn-small" type="button" data-action="foam" data-side="${sideIndex}" data-zone="${zone}" data-foam="${tryFoams[zone]}">${escapeHtml(fill(care.tryCta, { foam: config.foams[tryFoams[zone]].toLowerCase() }))}</button></p>` : ""}
        <p class="field-hint foam-def">${escapeHtml(text.foamMeans[foamsFor(flow, sideIndex)[zone]] || "")}</p>
        ${same ? "" : `<p class="adjust-flag" data-level="${flag.level}">${escapeHtml(config.flags[flag.reason] || "")}</p>`}
      </li>`;
  }).join("");
  return `
    <p class="eyebrow fit-name">${escapeHtml(copy.fit.name)}</p>
    <div class="fit-question fit-q-comfort">
      <h1 tabindex="-1">${headline(text.prompt)}</h1>
      <p class="fit-adjust-lede">${escapeHtml(fill(text.body, { name: bed.line.name, foam: config.foams[bedFoam(flow)].toLowerCase() }))}</p>
      ${tabs}
      <ol class="adjust-zones">${rows}</ol>
      <p class="field-hint fit-top-note">${escapeHtml(text.topNote[topOf(flow)])}</p>
      <details class="fit-words">
        <summary>${escapeHtml(text.wordsTitle)}</summary>
        <dl>${text.words.map(([term, meaning]) => `<dt>${escapeHtml(term)}</dt><dd>${escapeHtml(meaning)}</dd>`).join("")}</dl>
      </details>
      ${side.isTuned ? `<button class="btn btn-quiet" type="button" data-action="reset" data-side="${sideIndex}">${escapeHtml(text.reset)}</button>` : ""}
      <p class="field-hint">${escapeHtml(cared?.points.length ? care.note : text.note)}</p>
    </div>
    <div class="btn-row">
      <button class="btn btn-quiet" type="button" data-action="back">${escapeHtml(copy.ui.back)}</button>
      <button class="btn sq" type="button" data-action="next">${escapeHtml(text.next)}</button>
    </div>`;
}
