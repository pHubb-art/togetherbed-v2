/**
 * The store desk (associate/): what store staff land on after signing in. A design with sample data.
 *
 *   Signed in?   In this preview "signed in" is one flag in this tab (set by the sign-in page, or ?desk=1).
 *                It holds the work email typed at sign-in, nothing else. Sign out removes it.
 *   The desk     Six sections switched by the tabs: Today, Shared with you, Patterns, Kits, Orders, Training.
 *   Training     Lessons open in place. "Mark as done" is remembered in this tab only (key tb-staff-training).
 *   Patterns     Type a Pattern and see the bed. The code describes a bed, never a person (js/shared/bed-code.js).
 *   A fitting    Sleep Fit runs full screen inside this page, so the tablet shows no menu or browser.
 *   Hand-off     The customer's own card: email my results, and two separate yeses for the store (email, then
 *                phone). What they tick decides what shows on the desk: no yes, no name.
 *   Clearing     Before and after every fitting, everything this site keeps in the tab (answers, builds, cart)
 *                is wiped. New rows on the desk live in this page only and are gone on reload.
 *
 * Nothing is sent anywhere from here.
 */
import { decodeBed } from "../shared/bed-code.js";
import { modelTagHtml } from "../shared/model-tag.js";

const SIGNED_IN = "tb-staff-preview";   // not "tbv2-": clearing a fitting must not sign the associate out
const words = JSON.parse(document.getElementById("associate-words").textContent);
const views = { out: document.querySelector('[data-view="out"]'), desk: document.querySelector('[data-view="desk"]') };
const stage = document.querySelector("[data-stage]"), frame = stage.querySelector("[data-frame]");
const status = document.querySelector("[data-status]");
const FIT = new URL("../fit/", location.href).href;
const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole);

/* ---------- Signed in or out ---------- */
/** The flag is either "1" or, from the sign-in page, { email }: the work email the associate typed. */
const store = { get: () => { try { return sessionStorage.getItem(SIGNED_IN); } catch (error) { return null; } },
  set: on => { try { on ? sessionStorage.getItem(SIGNED_IN) || sessionStorage.setItem(SIGNED_IN, "1") : sessionStorage.removeItem(SIGNED_IN); } catch (error) { /* no storage: the desk shows for this visit only */ } } };
function workEmail() {
  try { const typed = JSON.parse(store.get() || "null")?.email; return typeof typed === "string" && typed ? typed : words.associateEmail; } catch (error) { return words.associateEmail; }
}

function show(signedIn) {
  views.out.hidden = signedIn;
  views.desk.hidden = !signedIn;
  if (signedIn) document.querySelector("[data-profile-email]").textContent = workEmail();
}
if (new URLSearchParams(location.search).get("desk") === "1") store.set(true);
show(Boolean(store.get()) || new URLSearchParams(location.search).get("desk") === "1");

document.querySelector("[data-sign-out]").addEventListener("click", () => {
  store.set(false);
  try { sessionStorage.removeItem("tb-staff-training"); } catch (error) { /* nothing was kept */ }
  wipe();
  history.replaceState(null, "", location.pathname);
  show(false);
  window.scrollTo({ top: 0 });
});

/* ---------- The tabs ---------- */
const panels = [...document.querySelectorAll("[data-panel]")];
function openTab(name) {
  panels.forEach(panel => { panel.hidden = panel.dataset.panel !== name; });
  const radio = document.querySelector(`[name="desk-tab"][value="${name}"]`);
  if (radio) radio.checked = true;
}
document.querySelector(".desk-tabs").addEventListener("change", event => openTab(event.target.value));

/* ---------- Beds, as the desk shows them ---------- */
const bedHtml = bed => `<span class="desk-bed"><strong>${escapeHtml(words.lines[bed.line].name)}</strong>${modelTagHtml(words.lines[bed.line].words, bed.line)}<span class="muted">${escapeHtml(words.sizes[bed.size])} · ${escapeHtml(words.tops[bed.top])}</span></span>`;
const patternLink = bed => `<a class="desk-pattern num" href="../build/?code=${bed.code}">${bed.code}</a>`;
const chip = (text, kind = "") => `<span class="desk-chip${kind ? ` is-${kind}` : ""}">${escapeHtml(text)}</span>`;
const bump = (name, by = 1) => { const stat = document.querySelector(`[data-stat="${name}"]`); stat.textContent = Number(stat.textContent) + by; };

/* ---------- Patterns: type a code, see the bed ---------- */
const lookup = document.querySelector("[data-lookup]"), found = lookup.querySelector("[data-found]"), lookupStatus = lookup.querySelector("[data-lookup-status]");

function showPattern(typed) {
  const bed = decodeBed(typed);
  lookupStatus.textContent = bed ? "" : words.patterns.bad;
  found.hidden = !bed;
  if (!bed) return;
  const text = words.patterns, twoSides = bed.size !== "X";
  const side = (levels, index) => `<div class="found-side"><h4>${escapeHtml(text.sides[index])}</h4><dl>${text.zones.map((zone, at) =>
    `<div><dt>${escapeHtml(zone)}</dt><dd>${escapeHtml(fill(text.on, { comfort: levels.comfort[at], support: levels.support[at] }))}</dd></div>`).join("")}</dl></div>`;
  found.innerHTML = `
    <div class="found-head"><strong class="num">${bed.code}</strong>${bedHtml(bed)}</div>
    <div class="found-sides">${bed.sides.slice(0, twoSides ? 2 : 1).map(side).join("")}</div>
    <div class="found-buttons">
      <a class="btn btn-small" href="../build/?code=${bed.code}">${escapeHtml(text.open)}</a>
      <button class="btn btn-quiet btn-small" type="button" disabled>${escapeHtml(text.ring)}</button>
      <span class="ph-tag">${escapeHtml(text.tag)}</span>
    </div>
    <p class="muted found-note">${escapeHtml(text.ringNote)}</p>`;
}
lookup.addEventListener("submit", event => { event.preventDefault(); showPattern(lookup.elements.code.value); });
document.addEventListener("click", event => {
  const recent = event.target.closest("[data-show-pattern]");
  if (recent) { lookup.elements.code.value = recent.dataset.showPattern; showPattern(recent.dataset.showPattern); lookup.scrollIntoView({ block: "start", behavior: "smooth" }); }
  const done = event.target.closest("[data-lead-done]");
  if (done) {
    const row = done.closest("[data-lead]"), on = !row.classList.contains("is-done");
    row.classList.toggle("is-done", on);
    done.setAttribute("aria-pressed", String(on));
    done.textContent = on ? words.leads.undo : words.leads.mark;
  }
});

/* ---------- A fitting, full screen ---------- */
function wipe() {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("tbv2-")) sessionStorage.removeItem(key);
    for (const key of Object.keys(localStorage)) if (key.startsWith("tbv2-")) localStorage.removeItem(key);
  } catch (error) { /* storage unavailable: nothing was kept */ }
}

/** A fitting opens on the welcome card: what it is and what stays private. The fitting loads behind it. */
async function start() {
  wipe();
  frame.src = FIT;
  stage.hidden = false;
  welcome.hidden = false;
  document.body.classList.add("is-associate");
  try { await stage.requestFullscreen?.(); } catch (error) { /* not allowed: the stage still covers the screen */ }
  welcome.querySelector("[data-welcome-go]").focus();
}

function leave() {
  if (hand.open) hand.close();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  stage.hidden = true;
  document.body.classList.remove("is-associate");
  frame.src = "about:blank";
  wipe();
}

function clearForNext(message = words.cleared) {
  wipe();
  frame.src = FIT;
  welcome.hidden = false;
  status.textContent = message;
}

// Inside the stage the fitting shows no menu, footer or links away: the customer stays in Sleep Fit
frame.addEventListener("load", () => {
  try {
    const style = frame.contentDocument.createElement("style");
    style.textContent = ".site-header, .site-footer, .skip-link, .crumbs { display: none !important; } body { padding-top: 0 !important; }";
    frame.contentDocument.head.append(style);
  } catch (error) { /* another origin: leave it as it is */ }
});

const welcome = stage.querySelector("[data-welcome]");
welcome.querySelector("[data-welcome-go]").addEventListener("click", () => { welcome.hidden = true; frame.focus(); });
document.querySelector("[data-start]").addEventListener("click", start);
document.querySelector("[data-open-tab]").addEventListener("click", event => { openTab(event.currentTarget.dataset.openTab); document.querySelector(".desk-tabs").scrollIntoView({ block: "start", behavior: "smooth" }); });
stage.querySelector("[data-exit]").addEventListener("click", leave);
stage.querySelector("[data-next]").addEventListener("click", () => clearForNext());
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !stage.hidden) leave(); });

/* ---------- Hand-off: the customer's own card ---------- */
const hand = stage.querySelector("[data-hand]"), handForm = hand.querySelector("[data-hand-form]");

/** The Pattern on the fitting's result screen, if the fitting got that far. Only a code that decodes to a bed counts. */
function patternOnScreen() {
  try {
    const shown = decodeBed(frame.contentDocument.querySelector(".fit-code a strong")?.textContent || "");
    if (shown) return shown;
    const codes = frame.contentDocument.body.innerText.match(/\b[0-9A-HJKMNP-TV-Z]{3}-[0-9A-HJKMNP-TV-Z]{3}-[0-9A-HJKMNP-TV-Z]{3}\b/g) || [];
    return codes.map(decodeBed).find(Boolean) || null;
  } catch (error) { return null; }
}

/** Fields come and go with the boxes ticked: a phone number is only ever asked for after its own yes. */
function syncHand() {
  const on = name => handForm.elements[name].checked;
  if (!on("storeEmail")) handForm.elements.storePhone.checked = false;
  for (const part of handForm.querySelectorAll("[data-needs]")) part.hidden = !part.dataset.needs.split(" ").some(on);
  handForm.elements.email.required = on("emailMe") || on("storeEmail");
  handForm.elements.name.required = on("storeEmail");
  handForm.elements.phone.required = on("storePhone");
}
handForm.addEventListener("change", syncHand);

let handBed = null;
stage.querySelector("[data-hand-off]").addEventListener("click", () => {
  handBed = patternOnScreen();
  handForm.reset();
  hand.querySelector("[data-hand-pattern]").textContent = handBed ? handBed.code : "";
  hand.querySelector("[data-hand-none]").hidden = Boolean(handBed);
  syncHand();
  hand.showModal();
});
hand.querySelector("[data-hand-cancel]").addEventListener("click", () => hand.close());

handForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!handForm.reportValidity()) return;
  const fields = handForm.elements, yesEmail = fields.storeEmail.checked, yesPhone = fields.storePhone.checked;
  const name = yesEmail ? fields.name.value.trim() : "", text = words.today;
  if (handBed) {
    // The desk gets the bed and its Pattern. A name shows only on a yes; with no yes the row stays anonymous.
    document.querySelector("[data-fittings]").insertAdjacentHTML("afterbegin", `<li class="desk-row mold is-new">
      <span class="desk-time num">${escapeHtml(text.justNow)}</span><span class="desk-who">${escapeHtml(name || (handBed.size === "X" ? text.anonymous.one : text.anonymous.two))}</span>
      ${bedHtml(handBed)}${patternLink(handBed)}
      <span class="desk-chips">${chip(fields.emailMe.checked ? text.emailed : text.notEmailed, fields.emailMe.checked ? "yes" : "")}${chip(text.contact[yesPhone ? "phone" : yesEmail ? "email" : "none"], yesEmail ? "yes" : "")}${chip(text.outcome.thinking)}</span></li>`);
    bump("fittings");
    if (fields.emailMe.checked) bump("emailed");
    if (yesEmail) {
      document.querySelector("[data-leads]").insertAdjacentHTML("afterbegin", `<li class="desk-row desk-lead mold is-new" data-lead>
        <span class="desk-who"><strong>${escapeHtml(name)}</strong><span class="muted">${escapeHtml(text.justNow)}</span></span>
        <span class="desk-contact"><span>${escapeHtml(fields.email.value.trim())}</span><span${yesPhone ? "" : ' class="muted"'}>${escapeHtml(yesPhone ? fields.phone.value.trim() : words.leads.noPhone)}</span></span>
        ${bedHtml(handBed)}${patternLink(handBed)}<span class="desk-note"></span>
        <button class="btn btn-quiet btn-small" type="button" data-lead-done aria-pressed="false">${escapeHtml(words.leads.mark)}</button></li>`);
      bump("leads");
    }
  }
  hand.close();
  handForm.reset();
  leave();
  openTab("today");
  status.textContent = yesEmail && handBed ? fill(words.sentShared, { email: workEmail() }) : words.sent;
  status.scrollIntoView({ block: "center" });
});

/* ---------- Training: which lessons are done, kept in this tab only ---------- */
const TRAINING = "tb-staff-training";   // not "tbv2-": clearing a fitting must not clear an associate's progress
const readDone = () => { try { const list = JSON.parse(sessionStorage.getItem(TRAINING) || "[]"); return new Set(Array.isArray(list) ? list : []); } catch (error) { return new Set(); } };
let lessonsDone = readDone();

function drawTraining() {
  const lessons = [...document.querySelectorAll("[data-lesson]")];
  for (const lesson of lessons) {
    const on = lessonsDone.has(lesson.dataset.lesson), button = lesson.querySelector("[data-lesson-done]");
    lesson.classList.toggle("is-done", on);
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? words.training.undo : words.training.mark;
    button.classList.toggle("btn-quiet", on);
  }
  for (const module of document.querySelectorAll("[data-module]")) {
    const own = [...module.querySelectorAll("[data-lesson]")], done = own.filter(lesson => lesson.classList.contains("is-done")).length;
    module.classList.toggle("is-done", done === own.length);
    module.querySelector("[data-module-progress]").textContent = fill(words.training.watched, { done, total: own.length });
    module.querySelector("[data-module-bar]").style.width = `${(100 * done) / own.length}%`;
  }
  const done = lessons.filter(lesson => lesson.classList.contains("is-done")).length;
  document.querySelector("[data-train-total]").textContent = fill(words.training.watched, { done, total: lessons.length });
  document.querySelector("[data-train-bar]").style.width = `${lessons.length ? (100 * done) / lessons.length : 0}%`;
  const next = nextLesson(), button = document.querySelector("[data-train-next]");
  button.disabled = !next;
  button.querySelector("[data-train-next-label]").textContent = !next ? words.training.allDone : done ? fill(words.training.resume, { lesson: next.querySelector("summary span").textContent }) : words.training.begin;
}
const nextLesson = () => document.querySelector("[data-lesson]:not(.is-done)");
document.querySelector("[data-train-next]").addEventListener("click", () => {
  const lesson = nextLesson();
  if (!lesson) return;
  lesson.closest("[data-module]").querySelector("details").open = true;
  lesson.querySelector("details").open = true;
  lesson.scrollIntoView({ block: "center", behavior: "smooth" });
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-lesson-done]");
  if (!button) return;
  const id = button.closest("[data-lesson]").dataset.lesson;
  lessonsDone.has(id) ? lessonsDone.delete(id) : lessonsDone.add(id);
  try { sessionStorage.setItem(TRAINING, JSON.stringify([...lessonsDone])); } catch (error) { /* no storage: progress lasts for this visit */ }
  drawTraining();
});
drawTraining();
