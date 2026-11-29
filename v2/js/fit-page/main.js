/**
 * Sleep Fit page: wires the flow, the engine and the screens together.
 */
import { loadJson } from "../shared/load-json.js";
import { saveState, readState, clearState } from "../shared/storage.js";
import { newFlow, nextScreen, previousScreen, withAnswer, skipToResult, continueSolo, progress, QUESTION_ORDER, startEngineer, openTuning, withZoneLevel, resetTuning, withBody } from "./flow.js";
import { buildBed } from "./build-bed.js";
import { buildColor, zoneColors } from "./build-panes.js";
import { glassBedHtml, resetGlassBed } from "./glass-bed.js";
import { showRealBed, realBedIsOpen } from "./real-bed.js";
import { introView, questionView, partnerView, resultView, tuneView } from "./views.js";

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
  else if (finished) app.innerHTML = resultView(copy, flow, bed, bedData, color);
  else app.innerHTML = questionView(copy, flow, bedData);

  // The glass bed beside the questions: every answer lays layers down, zone by zone
  art.innerHTML = glassBedHtml(flow, bed, flow.model?.cover, copy.ui.sleepers);

  if (finished && realBedIsOpen()) openRealBed();

  app.dataset.screen = flow.screen;
  document.body.dataset.fitScreen = flow.screen;
  bar.value = progress(flow);
  saveState("fit-flow", flow);
  if (moveFocus) app.querySelector("h1")?.focus({ preventScroll: true });
}

/** Show this build on the 3D bed, in the slot on the result screen. */
async function openRealBed() {
  const slot = document.getElementById("real-bed");
  const bed = buildBed(flow, bedData);
  const left = zoneColors(bed.sides[0], 0), right = flow.solo ? left : zoneColors(bed.sides[1], 1);
  slot.innerHTML = `<p class="muted" role="status">${copy.fit.realBed.loading}</p>`;
  const worked = await showRealBed(slot, { left, right });
  const note = document.createElement("p");
  note.className = "muted";
  note.textContent = worked ? copy.fit.realBed.caption : copy.fit.realBed.failed;
  if (worked) slot.append(note); else slot.replaceChildren(note);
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
  "real-bed": () => openRealBed(),
  tune: () => go(openTuning(flow)),
  reset: button => retune(resetTuning(flow, Number(button.dataset.side))),
  restart: () => { clearState("fit-flow"); resetGlassBed(); go({ ...newFlow(), model: flow.model }); }
};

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

app.addEventListener("change", event => {
  if (flow.screen === "tune") return onTuneChange(event.target);
  if (event.target.name !== "answer" || !QUESTION_ORDER.includes(flow.screen)) return;
  const picked = [...app.querySelectorAll("input[name=answer]:checked")].map(input => input.value);
  flow = withAnswer(flow, flow.screen, flow.screen === "pain" ? picked : picked[0]);
  saveState("fit-flow", flow);
  app.querySelector("[data-action=next]").disabled = false;
});

async function start() {
  try {
    [copy, bedData] = await Promise.all([loadJson("data/copy.json"), loadJson("data/beds.json")]);
  } catch (error) {
    app.textContent = "Sleep Fit could not load. Please refresh the page.";
    return;
  }
  flow = readState("fit-flow", null) || newFlow();
  // "Build your bed" on a bed page sends the bed, cover and size along, so the fitting starts from that bed
  const asked = new URLSearchParams(location.search);
  if (asked.get("bed")) {
    flow = { ...flow, model: { bed: asked.get("bed"), cover: asked.get("cover") || "performance", size: asked.get("size") || "Q" } };
    history.replaceState(null, "", location.pathname);
  }
  render({ moveFocus: false });
}

start();
