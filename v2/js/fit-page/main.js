/**
 * Sleep Fit page: wires the flow, the engine and the screens together.
 * Two ways in:
 * - fit/ ("Build your bed"): the fitting. The questions set the configurator, the result screen.
 *   Coming back mid-way opens on the first screen with "Pick up where you left off".
 * - configure/ ("Build it yourself", body data-fit-mode="manual"): no questions. The configurator
 *   opens on our standard build on both sides (Medium on top, Firm support, head to foot).
 *   Its state is kept apart, so building by hand never wipes a fitting.
 */
import { loadJson } from "../shared/load-json.js";
import { saveState, readState, clearState } from "../shared/storage.js";
import { isSolo, newFlow, nextScreen, previousScreen, withAnswer, skipToResult, continueSolo, progress, QUESTION_ORDER, startEngineer, openTuning, withZoneLevel, resetTuning, withBody, withWho, withBedPick, withSize } from "./flow.js";
import { buildBed } from "./build-bed.js";
import { buildColor } from "./build-panes.js";
import { showBlockBed, clearBlockBed } from "../shared/block-bed.js";
import { topOf, foamsFor, withFoam, withBedFoams, lineIdOf } from "./foams.js";
import { bedPrice } from "../shared/lineup.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { addLine } from "../shared/cart-store.js";
import { openCamera } from "./camera.js";
import { patternQrSvg } from "../shared/pattern-qr.js";
import { bedView, introView, whoView, materialsView, comfortView, questionView, partnerView, resultView, tuneView, screenReady, weightOutOfRange, bedCodeFor, sheetBuild, standInState, matchWords } from "./views.js";
import { sleepAnswers, rebalance, splitOf, posesOf, evenSplit } from "./fit-profile.js";

const app = document.getElementById("fit-app");
const bar = document.getElementById("fit-progress");
const art = document.getElementById("fit-art");
let copy, bedData, flow;
const MANUAL = document.body.dataset.fitMode === "manual";
const STORE = MANUAL ? "fit-manual" : "fit-flow";
const STANDARD = () => ({ comfort: ["Medium", "Medium", "Medium"], support: ["Firm", "Firm", "Firm"] });
/** Building by hand: no answers, both sides on the standard build, straight to the configurator. */
const manualFlow = model => ({ ...newFlow(), model, manual: true, skipped: true, screen: "result", tuned: [STANDARD(), STANDARD()] });
/** The words for this page: building by hand swaps the configurator's "your fit" wording for "standard". */
const manualWords = () => MANUAL ? { ...copy, fit: { ...copy.fit, config: { ...copy.fit.config, ...copy.fit.manual.config, flags: { ...copy.fit.config.flags, ...copy.fit.manual.config.flags }, status: { ...copy.fit.config.status, ...copy.fit.manual.config.status } } } } : copy;

/** The first names from the "who" card label the two sides everywhere ("You" and "Your partner" when left empty). */
const words = () => {
  const text = manualWords(), names = flow?.names || [];
  return names.some(Boolean) ? { ...text, ui: { ...text.ui, sleepers: text.ui.sleepers.map((label, index) => names[index] || label) } } : text;
};

function render({ moveFocus = true } = {}) {
  const bed = buildBed(flow, bedData);
  const color = buildColor(flow, bed);
  const finished = flow.screen === "result";

  const text = words();

  if (flow.screen === "intro") app.innerHTML = introView(text, flow, bedData);
  else if (flow.screen === "who") app.innerHTML = whoView(text, flow);
  else if (flow.screen === "bed") app.innerHTML = bedView(text, flow, bedData);
  else if (flow.screen === "materials") app.innerHTML = materialsView(text, flow, bed, bedData);
  else if (flow.screen === "comfort") app.innerHTML = comfortView(text, flow, bed, fitsFor(flow));
  else if (flow.screen === "partner") app.innerHTML = partnerView(text, bedData);
  else if (flow.screen === "tune") app.innerHTML = tuneView(text, flow, bed, bedData);
  else if (finished) app.innerHTML = resultView(text, flow, bed, bedData, color, fitsFor(flow));
  else app.innerHTML = questionView(text, flow, bedData, bed);
  for (const holder of app.querySelectorAll("[data-qr]")) patternQrSvg(holder.dataset.qr, { label: holder.dataset.qrLabel }).then(svg => { if (holder.isConnected) holder.innerHTML = svg; }).catch(() => holder.remove());

  // The block bed beside every screen: it lays layers down with each answer and follows every change.
  drawBed(bed);
  if (finished) rememberBuild(bed);

  app.dataset.screen = flow.screen;
  document.body.dataset.fitScreen = flow.screen;
  bar.value = progress(flow);
  saveState(STORE, flow);
  if (moveFocus) app.querySelector("h1")?.focus({ preventScroll: true });
}

/** Each side's fit before any hand changes, for the guardrails. */
function fitsFor(current) {
  return buildBed({ ...current, tuned: current.manual ? [STANDARD(), STANDARD()] : [null, null] }, bedData).sides;   // by hand, "the fit" is the standard build
}

/* Screens where the whole bed is on show. On the question screens in between, each layer has to be earned by an answer. */
const WHOLE_BED = ["intro", "who", "bed", "materials", "comfort", "tune", "result"];
/** Which layers a sleeper has earned so far: 0 none, 1 the coil support (their shape), 2 with the comfort blocks (their feel). */
function layersEarned(current, sideIndex) {
  const answers = current.answers[sideIndex];
  return (answers.sits ? 1 : 0) + (answers.feel ? 1 : 0);
}
let popZone = null;
/**
 * The block bed in the art panel (js/shared/block-bed.js): the two layers a person can change, coil blocks
 * in gray by support level and comfort blocks in their foam's color. The top is left off. The side being
 * changed stays full; a changed piece lifts out.
 */
function drawBed(bed) {
  const solo = isSolo(flow), from = index => (solo ? 0 : index);
  const changing = flow.screen === "comfort" || (flow.screen === "result" && flow.manual);
  showBlockBed(art, {
    model: bed.line.id, solo, waiting: true,   // every block is always there; an answer fills it with its color
    size: bedData.sizes.find(each => each.id === (flow.model?.size || flow.size)),
    sides: [0, 1].map(index => ({ support: bed.sides[from(index)].support, comfort: bed.sides[from(index)].comfort, foams: foamsFor(showing(bed), from(index)) })),
    earned: [0, 1].map(index => (WHOLE_BED.includes(flow.screen) || flow.skipped ? 2 : layersEarned(flow, from(index)))),
    focus: changing && !solo ? (flow.focus ?? 0) : null, zone: changing ? flow.zone ?? null : null, pop: popZone,
    names: words().ui.sleepers, words: { ...copy.fit.blockBed, foams: copy.fit.config.foams, topNote: copy.fit.blockBed.topNote[bed.line.top] }
  });
  popZone = null;
}
/** The flow with the bed on screen filled in: before a bed is picked ("Help me choose"), the one the answers point to. */
const showing = bed => (lineIdOf(flow) ? flow : { ...flow, model: { ...flow.model, bed: bed.line.slug } });

/**
 * Finished builds, one per model, kept for this browser session only (sessionStorage, nothing sent anywhere).
 * A bed page reads them: "Review and add to cart" opens the fitting on that build's final card (?review=<bed>).
 */
const BUILDS = "builds";
function rememberBuild(bed) {
  if (flow.manual || flow.skipped) return;
  const slug = bed.line.slug;
  const builds = readState(BUILDS, {}) || {};
  builds[slug] = { code: bedCodeFor(flow, bed), name: bed.line.name, flow: { ...flow, resume: undefined } };
  saveState(BUILDS, builds);
}

let wentAt = -1e4;   // when the screen last changed, so a double click cannot run through two screens
function go(nextFlow) {
  flow = nextFlow;
  // Arriving at the three beds with none picked yet ("Help me choose"): start on the one the answers point to
  if (["materials", "comfort", "result"].includes(flow.screen) && !lineIdOf(flow)) flow = { ...flow, model: { size: flow.size || "Q", ...flow.model, bed: buildBed(flow, bedData).answersLine.slug } };
  if (flow.screen === "comfort") flow = { ...flow, focus: flow.solo ? 0 : (flow.focus ?? 0), zone: null };
  wentAt = performance.now();
  render();
  window.scrollTo({ top: 0 });
}
const MOVES = ["next", "back", "skip", "solo", "engineer", "resume", "fresh"];

const ACTIONS = {
  next: () => go(nextScreen(flow)),
  back: () => go(previousScreen(flow)),
  skip: () => go(skipToResult(flow)),
  solo: () => go(continueSolo(flow)),
  engineer: () => go(startEngineer(flow)),
  tune: () => document.getElementById("fit-config")?.scrollIntoView({ behavior: "smooth", block: "start" }),
  focus: button => { retune({ ...flow, focus: Number(button.dataset.side), zone: null }); refocus(`.${button.classList[0]}[data-action="focus"][data-side="${button.dataset.side}"]`); },
  zone: button => { const zone = Number(button.dataset.zone); retune({ ...flow, zone: flow.zone === zone ? null : zone }); refocus(`[data-action="zone"][data-zone="${zone}"]`); },
  step: button => stepLevel(button),
  // another bed: its top, and every comfort block back on that bed's own foam
  model: button => { retune({ ...withBedFoams(withBedPick(flow, button.dataset.bed)), zone: null }); refocus(`[data-action="model"][data-bed="${button.dataset.bed}"]`); },
  // one block's foam, swapped: any of the three, whichever bed this is
  foam: button => {
    const side = Number(button.dataset.side), zone = Number(button.dataset.zone);
    popZone = { side, zone, layer: "comfort" };
    retune({ ...withFoam(flow, side, zone, button.dataset.foam), focus: side, zone });
    refocus(`[data-action="foam"][data-side="${side}"][data-zone="${zone}"][data-foam="${button.dataset.foam}"]`);
  },
  // The build sheet (two Letter pages), then the browser's own "Save as PDF": it is made on this device and nothing is sent.
  "save-pdf": async button => {
    button.disabled = true;
    try {
      const [{ printSheet }, { patternQrSvg }] = await Promise.all([import("../shared/fit-sheet.js"), import("../shared/pattern-qr.js")]);
      await printSheet(sheetBuild(copy, flow, buildBed(flow, bedData)), { toRoot: "../", words: copy.fit.sheet, qr: code => patternQrSvg(code, { toRoot: "../" }) });
    } catch (error) { window.print(); }   // the sheet could not be made: print the page as it is
    button.disabled = false;
  },
  "copy-link": button => navigator.clipboard?.writeText(button.dataset.link).then(() => { button.textContent = button.dataset.done; }, () => {}),
  "add-bed": () => addBedToCart(),
  reset: button => {
    const side = Number(button.dataset.side), reset = resetTuning(flow, side);
    retune(MANUAL ? { ...reset, tuned: reset.tuned.map((each, index) => index === side ? STANDARD() : each) } : reset);
  },
  resume: () => go({ ...flow, screen: flow.resume || "intro", resume: null }),
  fresh: () => { clearState(STORE); clearBlockBed(art); go(nextScreen({ ...newFlow(), model: flow.model })); },
  restart: () => { clearState(STORE); clearBlockBed(art); go(MANUAL ? manualFlow(flow.model) : { ...newFlow(), model: flow.model }); }
};

/**
 * The bed goes in the cart only from here, after the fitting: the line the answers point to,
 * in the size and top the visitor started from, with its pattern. One bed per pattern.
 */
function addBedToCart() {
  const text = copy.fit.model, bed = buildBed(flow, bedData), line = bed.line;
  const code = bedCodeFor(flow, bed);
  const sizeId = flow.model?.size || "Q", top = topOf(showing(bed));
  const size = bedData.sizes.find(each => each.id === sizeId) || bedData.sizes[0];
  addLine({
    key: `bed|${code}|${size.id}`, kind: "bed", code, where: line.where,
    name: text.cartName.replace("{name}", line.name).replace("{code}", text.codes[line.id]),
    option: text.cartOption.replace("{size}", size.label).replace("{top}", text.tops[top] || top),
    price: bedPrice(line.id, [0, 1].map(side => foamsFor(showing(bed), side)), bedData.pricing, bedData.lines.find(each => each.id === 1).fromPrice, size), url: `beds/${line.slug}/`
  });
  let toast = document.querySelector(".toast");
  if (!toast) { toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
  toast.innerHTML = `${text.added} <a href="../cart/index.html">${text.seeCart}</a>`;
  toast.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}

/** One block changed by hand. It belongs to its side. */
function withPiece(current, side, layer, zone, value) {
  return withZoneLevel(current, side, layer, zone, value, buildBed(current, bedData).sides[side].own);
}

/** Softer or firmer on one layer of one zone: the bed lifts that piece out and sets the new one in. */
function stepLevel(button) {
  const side = Number(button.dataset.side), zone = Number(button.dataset.zone), layer = button.dataset.layer, dir = Number(button.dataset.dir);
  const levels = layer === "comfort" ? COMFORT_LEVELS : SUPPORT_LEVELS;
  const current = buildBed(flow, bedData).sides[side];
  const next = levels[Math.max(0, Math.min(levels.length - 1, levels.indexOf(current[layer][zone]) + dir))];
  popZone = { side, zone, layer };
  const used = `[data-action="step"][data-side="${side}"][data-layer="${layer}"][data-zone="${zone}"][data-dir="${dir}"]`;
  retune({ ...withPiece(flow, side, layer, zone, next), focus: side, zone });
  const again = app.querySelector(used);
  (again && !again.disabled ? again : app.querySelector(`[data-action="step"][data-side="${side}"][data-layer="${layer}"][data-zone="${zone}"]:not([disabled])`))?.focus({ preventScroll: true });
}

/** After a redraw, put the keyboard back on the control that was just used. */
const refocus = selector => app.querySelector(selector)?.focus({ preventScroll: true });

app.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || !ACTIONS[button.dataset.action]) return;
  if (MOVES.includes(button.dataset.action) && performance.now() - wentAt < 400) return;   // the second half of a double click
  ACTIONS[button.dataset.action](button);
});
/* Enter in the weight field or a name field moves on, like the Next button (when the screen is ready). */
app.addEventListener("keydown", event => {
  if (event.key !== "Enter" || !/^(a-weight|w-name\d)$/.test(event.target.name || "")) return;
  event.preventDefault();
  app.querySelector(".btn-row [data-action='next']:not([disabled])")?.click();
});

/** Redraw the tuning screen after a change, keeping the keyboard on the control just used. */
function retune(nextFlow, usedControl) {
  flow = nextFlow;
  const scroll = window.scrollY;
  render({ moveFocus: false });
  window.scrollTo({ top: scroll });
  if (!usedControl) return;
  const value = usedControl.type === "radio" ? `[value="${CSS.escape(usedControl.value)}"]` : "";
  app.querySelector(`[name="${usedControl.name}"]${value}`)?.focus({ preventScroll: true });
}

/** A block was changed by hand: names look like "tune-0-comfort-1" (side, layer, zone). */
function onTuneChange(control) {
  const [kind, side, field, zone] = control.name.split("-");
  if (kind === "tune") {
    retune(withPiece(flow, Number(side), field, Number(zone), control.value), control);
  } else if (kind === "body") {
    const read = name => Number(app.querySelector(`[name="body-${side}-${name}"]`).value) || null;
    retune(withBody(flow, Number(side), { height: read("height"), weight: read("weight") }), control);
  }
}

/** Read the controls on a question screen back into answers (names look like a-height, a-also). */
function readAnswers() {
  let next = flow;
  const names = new Set([...app.querySelectorAll("[name^='a-']")].map(control => control.name));
  for (const name of names) {
    const field = name.slice(2), controls = [...app.querySelectorAll(`[name='${name}']`)];
    let value;
    if (controls[0].type === "checkbox") value = controls.filter(control => control.checked).map(control => control.value);
    else if (controls[0].type === "radio") value = controls.find(control => control.checked)?.value ?? null;
    else value = controls[0].value === "" ? null : controls[0].type === "number" || field === "height" ? Number(controls[0].value) : controls[0].value;
    next = withAnswer(next, field, value);
  }
  return next;
}

/** A redraw that keeps the visitor where they are, for answers that change the screen itself (the "also" row). */
function redrawInPlace(usedControl) {
  const scroll = window.scrollY;
  render({ moveFocus: false });
  window.scrollTo({ top: scroll });
  const pick = usedControl.type === "radio" || usedControl.type === "checkbox" ? `[value="${CSS.escape(usedControl.value)}"]` : "";
  app.querySelector(`[name="${usedControl.name}"]${pick}`)?.focus({ preventScroll: true });
}

/**
 * The stand-in follows the answers without being redrawn: the character cross-fades to the closest one,
 * the whole figure grows or shrinks to the sleeper's height, and the glow moves to where the weight sits.
 * The art itself is never changed. On the match screen the headline and the line under it follow too.
 */
function refreshStandIn() {
  const figure = app.querySelector("[data-standin]");
  if (!figure) return;
  const answers = flow.answers[flow.sleeper];
  const profile = buildBed(flow, bedData).sides[isSolo(flow) ? 0 : flow.sleeper]?.profile, state = standInState(words(), profile);
  const show = Boolean(state) && (flow.screen !== "body" || Boolean(answers.figure && (answers.height || answers.weight)));
  figure.hidden = !show;
  if (!show) return;
  const image = figure.querySelector("[data-standin-img]");
  if (image.getAttribute("src") !== state.src) {
    if (image.getAttribute("src")) {   // the one leaving fades out over the one arriving
      const leaving = image.cloneNode();
      leaving.removeAttribute("data-standin-img");
      leaving.classList.add("is-leaving");
      leaving.style.cssText = `--inches:${figure.style.getPropertyValue("--inches")};--top:${figure.style.getPropertyValue("--top")};--foot:${figure.style.getPropertyValue("--foot")}`;
      image.after(leaving);
      setTimeout(() => leaving.remove(), 420);
    }
    image.src = state.src;
    image.alt = state.name;
    image.classList.remove("is-arriving");
    void image.offsetWidth;
    image.classList.add("is-arriving");
  }
  figure.dataset.sits = state.sits;
  for (const [name, value] of [["--inches", state.inches], ["--top", state.top], ["--foot", state.foot]]) figure.style.setProperty(name, value);
  figure.querySelector("[data-standin-mark]").textContent = state.mark;
  figure.querySelector("[data-standin-name]").textContent = state.name;
  figure.querySelector("[data-standin-type]").textContent = state.type;
  figure.querySelector("[data-standin-glow]").textContent = state.glow;
  if (flow.screen !== "match") return;
  const text = matchWords(words(), profile);
  const h1 = app.querySelector("[data-match-h1]"), lede = app.querySelector("[data-match-lede]"), notes = app.querySelector("[data-match-notes]");
  if (h1) h1.innerHTML = text.h1;
  if (lede) lede.textContent = text.lede;
  if (notes) { notes.textContent = text.notes; notes.hidden = !text.notes; }
  // the flip row: only a shape the sleeper picked is checked; the closest one is marked
  for (const input of app.querySelectorAll("[name='a-shape']")) {
    input.checked = profile.flipped && String(answers.shape) === input.value;
    input.closest(".choice")?.classList.toggle("is-closest", !profile.flipped && input.value === String(profile.bodyId));
  }
  for (const input of app.querySelectorAll("[name='a-sits']")) input.checked = input.value === state.sits;
}

let splitBefore = null;   // the position whose share was set just before this one: it gives way last
/** One position's share of the night was dragged: the others make room, and the bed follows. */
function onSplit(control, settled) {
  const answers = flow.answers[flow.sleeper], poses = posesOf(answers);
  if (splitBefore?.now !== control.dataset.pose) splitBefore = { now: control.dataset.pose, keep: splitBefore?.now ?? null };
  const split = rebalance(splitOf(answers) || evenSplit(poses), control.dataset.pose, Number(control.value), splitBefore.keep);
  flow = withAnswer(flow, "split", split);
  if (settled) flow = { ...flow, answers: flow.answers.map((each, index) => index === flow.sleeper ? sleepAnswers(each) : each) };
  if (flow.tuned?.[flow.sleeper]) flow = resetTuning(flow, flow.sleeper);
  saveState(STORE, flow);
  for (const pose of poses) {
    const range = app.querySelector(`[name="s-split"][data-pose="${pose}"]`), out = app.querySelector(`[data-split-out="${pose}"]`), bar = app.querySelector(`[data-split-bar="${pose}"]`);
    if (range && range !== control) range.value = split[pose];
    if (range === control && settled) range.value = split[pose];
    if (out) out.textContent = `${split[pose]}%`;
    if (bar) bar.style.flexGrow = split[pose];
  }
  drawBed(buildBed(flow, bedData));
}

function onAnswer(event) {
  if (!event.target.name?.startsWith("a-") || !QUESTION_ORDER.includes(flow.screen)) return;
  flow = readAnswers();
  if (flow.tuned?.[flow.sleeper]) flow = resetTuning(flow, flow.sleeper);   // a changed answer changes the fit: "softer / firmer" starts again from it
  // the positions picked, their split and "only one" are kept in step; usual and also follow from them
  if (flow.screen === "sleep") flow = { ...flow, answers: flow.answers.map((each, index) => index === flow.sleeper ? sleepAnswers(each) : each) };
  // a new weight or a new answer to "where it sits" looks for the closest character again; a new height never does
  if (["a-weight", "a-sits"].includes(event.target.name)) flow = withAnswer(flow, "shape", null);
  saveState(STORE, flow);
  if (flow.screen === "how") {
    // "Pick someone like me": the chosen character's body type answers body and shape, so the match lands on them
    const answers = flow.answers[flow.sleeper], body = answers.how === "character" && bedData.bodies.find(each => String(each.id) === String(answers.pick));
    if (answers.how !== "character") { if (answers.pick) flow = withAnswer(flow, "shape", null); flow = withAnswer(flow, "pick", null); }
    // the picked character is their shape; their height and weight start as that character's and can be made their own on the next screen
    else { flow = withAnswer(flow, "figure", answers.figure === "m" ? "m" : "w"); if (body) for (const [field, value] of [["height", body.height], ["weight", body.weight], ["sits", body.sits], ["shape", body.id]]) flow = withAnswer(flow, field, value); }
    saveState(STORE, flow);
    if (event.type === "change") return redrawInPlace(event.target);
  }
  if (flow.screen === "sleep" && event.type === "change") redrawInPlace(event.target);   // the split and "only one" follow the positions picked
  else drawBed(buildBed(flow, bedData));   // the block bed follows every answer
  refreshStandIn();
  const next = app.querySelector("[data-action=next]");
  if (next) next.disabled = !screenReady(flow.screen, flow.answers[flow.sleeper]);
  const weightNote = app.querySelector("[data-weight-note]");
  if (weightNote) weightNote.hidden = !weightOutOfRange(flow.answers[flow.sleeper].weight);
}

/** The "who" card: names and "just me / me and my partner". Picking one redraws, so the partner's name field comes and goes. */
function onWho(event) {
  const read = name => app.querySelector(`[name="${name}"]`)?.value;
  const picked = app.querySelector("[name='w-together']:checked")?.value;
  flow = withWho(flow, { names: [read("w-name0") ?? flow.names?.[0], read("w-name1") ?? flow.names?.[1]], together: picked ? picked === "both" : null });
  if (flow.together && bedData.sizes.find(size => size.id === (flow.model?.size || flow.size))?.sides === 1) flow = withSize(flow, "Q");   // a Twin XL is a bed for one
  saveState(STORE, flow);
  if (event.target.name !== "w-together" || event.type !== "change") return;
  render({ moveFocus: false });
  (flow.together ? app.querySelector("[name='w-name1']") : app.querySelector("[name='w-together']:checked"))?.focus({ preventScroll: true });
}

/** The photo option: taken with the camera (camera.js) or chosen from the device. Shown on this screen only, never uploaded or kept. */
function usePhoto(file) {
  const box = app.querySelector("[data-photo]");
  if (!file || !box) return;
  const url = URL.createObjectURL(file), text = copy.fit.v2.how;
  flow = withAnswer(flow, "how", "photo");
  saveState(STORE, flow);
  const next = app.querySelector("[data-action=next]");
  for (const other of app.querySelectorAll("[name='a-how']")) other.checked = false;
  app.querySelector(".fit-pick")?.remove();
  if (next) next.disabled = false;
  box.innerHTML = `<figure class="fit-photo-preview mold"><img src="${url}" alt=""><span class="scan-line" aria-hidden="true"></span><figcaption class="glass-caption"><strong>${text.photoScanning}</strong></figcaption></figure>
    <p class="field-hint">${text.photoDone}</p><button class="btn btn-quiet" type="button" data-action="photo-remove">${text.photoRemove}</button>`;
  setTimeout(() => box.querySelector("figure")?.classList.add("is-read"), 1800);
  ACTIONS["photo-remove"] = () => { URL.revokeObjectURL(url); flow = withAnswer(flow, "how", null); render({ moveFocus: false }); };
}
ACTIONS.camera = () => openCamera({ words: copy.fit.v2.camera, onPhoto: usePhoto });

app.addEventListener("change", event => {
  if (flow.screen === "tune") return onTuneChange(event.target);
  if (event.target.name?.startsWith("w-")) return onWho(event);
  if (event.target.name === "s-split") return onSplit(event.target, true);
  if (event.target.name === "b-size") { flow = withSize(flow, event.target.value); saveState(STORE, flow); render({ moveFocus: false }); return refocus(`[name="b-size"][value="${event.target.value}"]`); }
  if (event.target.name === "b-bed") { retune(withBedPick(flow, event.target.value)); return refocus(`[name="b-bed"][value="${event.target.value}"]`); }
  if (event.target.name === "m-bed") { retune(withBedFoams(withBedPick(flow, event.target.value))); return refocus(`[name="m-bed"][value="${event.target.value}"]`); }
  onAnswer(event);
});
app.addEventListener("input", event => {
  if (event.target.name === "a-weight") onAnswer(event);
  if (event.target.name === "s-split") onSplit(event.target, false);
  if (event.target.name?.startsWith("w-name")) onWho(event);
});

const SCREENS = ["intro", "who", "bed", "materials", "comfort", ...QUESTION_ORDER, "partner", "tune", "result"];
/** The bed a visitor started from, kept only if it names a real bed. An unknown size falls back to Queen.
 *  The three beds were renamed on 2026-12-02: a saved or linked "fit", "tailored" or "bespoke" opens with no bed picked. */
function knownModel(model) {
  if (!model || !bedData.lines.some(line => line.slug === model.bed)) return undefined;
  const size = bedData.sizes.some(each => each.id === model.size) ? model.size : "Q";
  return { bed: model.bed, size };
}

async function start() {
  try {
    const [copyData, beds, presets] = await Promise.all([loadJson("data/copy.json"), loadJson("data/beds.json"), loadJson("data/fit-presets.json")]);
    copy = copyData;
    bedData = { ...beds, bodies: presets.bodies };
  } catch (error) {
    app.textContent = "Sleep Fit could not load. Please refresh the page.";
    return;
  }
  flow = readState(STORE, null) || (MANUAL ? manualFlow() : newFlow());
  if (!("care" in (flow.answers?.[0] || {}))) flow = { ...newFlow(), model: flow.model };   // a flow saved before the care question (or from the first prototype) starts over
  if (!SCREENS.includes(flow.screen)) flow = { ...newFlow(), model: flow.model };            // a saved screen this page does not know starts over too
  if (MANUAL && !flow.manual) flow = manualFlow(flow.model);
  // The fitting always opens on its first screen; a visitor who was part way through can pick it up from there
  if (!MANUAL && flow.screen !== "intro" && !new URLSearchParams(location.search).get("review")) flow = { ...flow, resume: flow.screen, screen: "intro" };
  // "Build your bed" on a bed page sends the bed, cover and size along, so the fitting starts from that bed
  // and skips "Which bed are we building?". From anywhere else the visitor picks the bed.
  const asked = new URLSearchParams(location.search);
  const saved = asked.get("review") && (readState(BUILDS, {}) || {})[asked.get("review")];
  if (saved) flow = { ...saved.flow, screen: "result" };   // a bed page's "Review and add to cart": straight to that build's final card
  else if (asked.get("bed")) flow = { ...flow, fromBedPage: true, picked: asked.get("bed"), model: { bed: asked.get("bed"), size: asked.get("size") } };
  else if (!MANUAL) flow = { ...flow, fromBedPage: false };
  if (asked.size) history.replaceState(null, "", location.pathname);
  // Signed in (account/): the fitting already knows their first name, and their partner's if they gave one
  const account = readState("account", null);
  if (account?.name && !flow.names?.some(Boolean)) flow = { ...flow, names: [account.name.split(" ")[0], (account.partner || "").split(" ")[0]] };
  flow = { ...flow, model: knownModel(flow.model) };
  if (!flow.model) flow = { ...flow, fromBedPage: false, picked: null, foams: null };
  if (MANUAL && !flow.model) flow = { ...flow, model: { bed: "performance", size: "Q" } };   // building by hand starts on Performance
  render({ moveFocus: false });
}

start();
