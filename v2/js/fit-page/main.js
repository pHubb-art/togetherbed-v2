/**
 * Sleep Fit page: wires the flow, the engine and the screens together.
 */
import { loadJson } from "../shared/load-json.js";
import { saveState, readState, clearState } from "../shared/storage.js";
import { newFlow, nextScreen, previousScreen, withAnswer, skipToResult, continueSolo, progress, QUESTION_ORDER, startEngineer, openTuning, withZoneLevel, resetTuning, withBody } from "./flow.js";
import { buildBed } from "./build-bed.js";
import { buildColor, zoneColors } from "./build-panes.js";
import { glassBedHtml, resetGlassBed } from "./glass-bed.js";
import { showRealBed, configureRealBed } from "./real-bed.js";
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { addLine } from "../shared/cart-store.js";
import { introView, questionView, partnerView, resultView, tuneView, screenReady } from "./views.js";

const app = document.getElementById("fit-app");
const bar = document.getElementById("fit-progress");
const art = document.getElementById("fit-art");
let copy, bedData, flow;

function render({ moveFocus = true } = {}) {
  const bed = buildBed(flow, bedData);
  const color = buildColor(flow, bed);
  const finished = flow.screen === "result";

  if (flow.screen === "intro") app.innerHTML = introView(copy, flow, bedData);
  else if (flow.screen === "partner") app.innerHTML = partnerView(copy, bedData);
  else if (flow.screen === "tune") app.innerHTML = tuneView(copy, flow, bed, bedData);
  else if (finished) app.innerHTML = resultView(copy, flow, bed, bedData, color, fitsFor(flow));
  else app.innerHTML = questionView(copy, flow, bedData, bed);

  // Questions: the glass bed lays layers down with every answer. Result: the real bed, built from the answers.
  if (finished) showBuiltBed(bed);
  else { art.innerHTML = glassBedHtml(flow, bed, flow.model?.cover, copy.ui.sleepers); delete art.dataset.real; }

  app.dataset.screen = flow.screen;
  document.body.dataset.fitScreen = flow.screen;
  bar.value = progress(flow);
  saveState("fit-flow", flow);
  if (moveFocus) app.querySelector("h1")?.focus({ preventScroll: true });
}

/** Each side's fit before any hand changes, for the guardrails. */
function fitsFor(current) {
  return buildBed({ ...current, tuned: [null, null] }, bedData).sides;
}

/* The real bed's colors: each comfort block in its sleeper's color, deeper when firmer; each coil deeper when firmer. */
const mixHex = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const SLEEPER_HEX = ["#F6A47A", "#EB86A6"], COIL_HEX = "#B98AA4";
function realColors(bed) {
  const sides = flow.solo ? [bed.sides[0], bed.sides[0]] : bed.sides;
  const cubes = (side, index) => side.comfort.map(level => mixHex("#FFFFFF", SLEEPER_HEX[flow.solo ? 0 : index], [0.6, 0.8, 1][COMFORT_LEVELS.indexOf(level)]));
  const coils = side => side.support.map(level => mixHex("#FFFFFF", COIL_HEX, [0.3, 0.6, 0.9][SUPPORT_LEVELS.indexOf(level)]));
  return { left: cubes(sides[0], 0), right: cubes(sides[1], 1), coils: { left: coils(sides[0]), right: coils(sides[1]) } };
}

let popZone = null;
/** The result screen's bed: the 3D bed, opened, with the side being changed turned toward the visitor. */
async function showBuiltBed(bed) {
  const view = { focus: flow.solo ? null : (flow.focus ?? 0), zone: flow.zone ?? null, pop: popZone };
  popZone = null;
  if (art.dataset.real) { configureRealBed(view, realColors(bed)); return; }
  art.dataset.real = "1";
  art.innerHTML = `<div class="real-bed-stage" id="real-bed"><p class="muted" role="status">${copy.fit.realBed.loading}</p></div>`;
  configureRealBed(view);
  const worked = await showRealBed(document.getElementById("real-bed"), realColors(bed));
  if (!worked) art.innerHTML = glassBedHtml(flow, bed, flow.model?.cover, copy.ui.sleepers);
}

function go(nextFlow) {
  flow = nextFlow;
  render();
  window.scrollTo({ top: 0 });
}

const ACTIONS = {
  next: () => go(nextScreen(flow)),
  back: () => go(previousScreen(flow)),
  skip: () => go(skipToResult(flow)),
  solo: () => go(continueSolo(flow)),
  engineer: () => go(startEngineer(flow)),
  tune: () => document.getElementById("fit-config")?.scrollIntoView({ behavior: "smooth", block: "start" }),
  focus: button => retune({ ...flow, focus: Number(button.dataset.side), zone: null }),
  zone: button => { const zone = Number(button.dataset.zone); retune({ ...flow, zone: flow.zone === zone ? null : zone }); },
  step: button => stepLevel(button),
  "add-bed": () => addBedToCart(),
  reset: button => retune(resetTuning(flow, Number(button.dataset.side))),
  restart: () => { clearState("fit-flow"); resetGlassBed(); go({ ...newFlow(), model: flow.model }); }
};

/**
 * The bed goes in the cart only from here, after the fitting: the line the answers point to,
 * in the size and top the visitor started from, with its build code. One bed per code.
 */
function addBedToCart() {
  const text = copy.fit.model, bed = buildBed(flow, bedData), line = bed.line;
  const code = buildColor(flow, bed).number;
  const sizeId = flow.model?.size || "Q", cover = flow.model?.cover || "performance";
  const size = bedData.sizes.find(each => each.id === sizeId) || bedData.sizes[0];
  const slug = line.name.toLowerCase();
  addLine({
    key: `bed|${code}|${size.id}|${cover}`, kind: "bed", code, where: line.where,
    name: text.cartName.replace("{name}", line.name).replace("{code}", text.codes[line.id]),
    option: text.cartOption.replace("{size}", size.label).replace("{cover}", text.covers[cover] || cover),
    price: line.fromPrice + (size.priceAdd || 0), url: `beds/${slug}/`
  });
  let toast = document.querySelector(".toast");
  if (!toast) { toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
  toast.innerHTML = `${text.added} <a href="../cart/index.html">${text.seeCart}</a>`;
  toast.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}

/** Softer or firmer on one layer of one zone: the bed lifts that block out and sets the new one in. */
function stepLevel(button) {
  const side = Number(button.dataset.side), zone = Number(button.dataset.zone), layer = button.dataset.layer, dir = Number(button.dataset.dir);
  const levels = layer === "comfort" ? COMFORT_LEVELS : SUPPORT_LEVELS;
  const current = buildBed(flow, bedData).sides[side];
  const next = levels[Math.max(0, Math.min(levels.length - 1, levels.indexOf(current[layer][zone]) + dir))];
  popZone = { side, zone };
  const used = `[data-action="step"][data-side="${side}"][data-layer="${layer}"][data-zone="${zone}"][data-dir="${dir}"]`;
  retune({ ...withZoneLevel(flow, side, layer, zone, next, current), focus: side, zone });
  const again = app.querySelector(used);
  (again && !again.disabled ? again : app.querySelector(`[data-action="step"][data-side="${side}"][data-layer="${layer}"][data-zone="${zone}"]:not([disabled])`))?.focus({ preventScroll: true });
}

app.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (button && ACTIONS[button.dataset.action]) ACTIONS[button.dataset.action](button);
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
    const current = buildBed(flow, bedData).sides[Number(side)];
    retune(withZoneLevel(flow, Number(side), field, Number(zone), control.value, current), control);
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
  app.querySelector(`[name="${usedControl.name}"][value="${CSS.escape(usedControl.value)}"]`)?.focus({ preventScroll: true });
}

function onAnswer(event) {
  if (!event.target.name?.startsWith("a-") || !QUESTION_ORDER.includes(flow.screen)) return;
  flow = readAnswers();
  if (flow.screen === "sleep" && event.target.name === "a-usual") {
    const answers = flow.answers[flow.sleeper];
    flow = withAnswer(flow, "also", (answers.also || []).filter(pose => pose !== answers.usual));
  }
  saveState("fit-flow", flow);
  if (flow.screen === "sleep" && event.type === "change") redrawInPlace(event.target);   // the "also" row follows the usual position
  else art.innerHTML = glassBedHtml(flow, buildBed(flow, bedData), flow.model?.cover, copy.ui.sleepers);   // the glass bed follows every answer
  const next = app.querySelector("[data-action=next]");
  if (next) next.disabled = !screenReady(flow.screen, flow.answers[flow.sleeper]);
}

/** The photo option: shown on this screen only, never uploaded or kept. */
function onPhoto(input) {
  const file = input.files?.[0], box = app.querySelector("[data-photo]");
  if (!file || !box) return;
  const url = URL.createObjectURL(file), text = copy.fit.v2.shape;
  box.innerHTML = `<figure class="fit-photo-preview mold"><img src="${url}" alt=""><span class="scan-line" aria-hidden="true"></span><figcaption class="glass-caption"><strong>${text.photoScanning}</strong></figcaption></figure>
    <p class="field-hint">${text.photoDone}</p><button class="btn btn-quiet" type="button" data-action="photo-remove">${text.photoRemove}</button>`;
  setTimeout(() => box.querySelector("figure")?.classList.add("is-read"), 1800);
  ACTIONS["photo-remove"] = () => { URL.revokeObjectURL(url); render({ moveFocus: false }); };
}

app.addEventListener("change", event => {
  if (flow.screen === "tune") return onTuneChange(event.target);
  if (event.target.matches("[data-photo-input]")) return onPhoto(event.target);
  onAnswer(event);
});
app.addEventListener("input", event => { if (event.target.name === "a-weight") onAnswer(event); });

async function start() {
  try {
    const [copyData, beds, presets] = await Promise.all([loadJson("data/copy.json"), loadJson("data/beds.json"), loadJson("data/fit-presets.json")]);
    copy = copyData;
    bedData = { ...beds, bodies: presets.bodies };
  } catch (error) {
    app.textContent = "Sleep Fit could not load. Please refresh the page.";
    return;
  }
  flow = readState("fit-flow", null) || newFlow();
  if (!("sits" in (flow.answers?.[0] || {}))) flow = { ...newFlow(), model: flow.model };   // a flow saved from the first prototype's questions starts over
  // "Build your bed" on a bed page sends the bed, cover and size along, so the fitting starts from that bed
  const asked = new URLSearchParams(location.search);
  if (asked.get("bed")) {
    flow = { ...flow, model: { bed: asked.get("bed"), cover: asked.get("cover") || "performance", size: asked.get("size") || "Q" } };
    history.replaceState(null, "", location.pathname);
  }
  render({ moveFocus: false });
}

start();
