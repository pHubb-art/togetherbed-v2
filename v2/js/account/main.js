/**
 * The sign-in screen and the customer's account (account/). A design: no email is sent and nothing reaches a server.
 *
 *   Sign in      "Sign in as a customer" or "Sign in as an associate" (account/?who=staff opens that side).
 *                Asking for a link shows "check your inbox" and, because this is a preview, a button straight in.
 *   A customer   Their first name and email are kept in this browser tab only ("tbv2-account") and removed on
 *                sign-out. A store tablet wipes every "tbv2-" key between customers, so nothing follows them.
 *   The account  Your fitting (start it, or open the one in this tab), your beds (every pattern made in this tab,
 *                from the fitting or by hand), your details, your orders.
 *   An associate goes to the store desk (associate/). Their work email rides along in this tab so their profile
 *                can show it ("tb-staff-preview", which a customer wipe leaves alone).
 */
import { saveState, readState, clearState } from "../shared/storage.js";
import { validBuild, patternOf, lineOf } from "../configure/builder.js";
import { siteUrl } from "../shared/paths.js";

const ACCOUNT = "account", STAFF = "tb-staff-preview";
const { portal: text, lines } = JSON.parse(document.getElementById("account-words").textContent);
const views = { out: document.querySelector('[data-view="out"]'), portal: document.querySelector('[data-view="portal"]') };
const form = document.querySelector("[data-account]"), status = form.querySelector(".account-status");
const panels = [...form.querySelectorAll(".account-panel")];
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const fill = (words, values) => words.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole);
const headline = words => escapeHtml(words).replace(/\*(.+?)\*/g, "<strong>$1</strong>");

/* ---------- Signing in ---------- */

function showWho(who) {
  panels.forEach(panel => { panel.hidden = panel.dataset.who !== who; panel.querySelector("[data-sent]").hidden = true; });
  status.textContent = "";
}

const asked = new URLSearchParams(location.search).get("who");
if (asked && panels.some(panel => panel.dataset.who === asked)) {
  form.querySelector(`[name="who"][value="${asked}"]`).checked = true;
  showWho(asked);
}
form.addEventListener("change", event => { if (event.target.name === "who") showWho(event.target.value); });

form.addEventListener("submit", event => {
  event.preventDefault();
  const panel = panels.find(each => !each.hidden), email = panel.querySelector("input[type='email']"), name = panel.querySelector("input[type='text']");
  const badName = name && !name.value.trim(), badEmail = !email.checkValidity() || !email.value.trim();
  status.textContent = badName ? status.dataset.badName : badEmail ? status.dataset.badEmail : "";
  panel.querySelector("[data-sent]").hidden = badName || badEmail;
  if (badName) name.focus(); else if (badEmail) email.focus(); else panel.querySelector("[data-open]").focus();
});

form.addEventListener("click", event => {
  const open = event.target.closest("[data-open]");
  if (!open) return;
  const panel = open.closest(".account-panel"), email = panel.querySelector("input[type='email']").value.trim();
  if (open.dataset.open === "staff") {
    try { sessionStorage.setItem(STAFF, JSON.stringify({ email })); } catch (error) { /* no storage: the desk opens from the address alone */ }
    location.href = siteUrl("associate/?desk=1");
    return;
  }
  saveState(ACCOUNT, { name: panel.querySelector("input[type='text']").value.trim(), email, partner: "" });
  showPortal(true);
});

/* ---------- The customer's account ---------- */

const lineName = id => lines.find(line => line.id === id)?.name || "";

/** Every bed made in this tab: one per bed from the fitting, and the one built by hand if it was finished. */
function bedsHere() {
  const fitted = Object.values(readState("builds", {}) || {}).filter(each => each && each.code).map(each => ({ code: each.code, name: each.name, from: "fitting" }));
  const custom = readState("customize", null);
  const done = validBuild(custom) && custom.started[0] && custom.step[0] === "done" ? [{ code: patternOf(custom), name: lineName(lineOf(custom)), from: "custom" }] : [];
  return [...fitted, ...done.filter(each => !fitted.some(bed => bed.code === each.code))];
}

function showPortal(moveFocus = false) {
  const account = readState(ACCOUNT, null);
  views.out.hidden = Boolean(account);
  views.portal.hidden = !account;
  if (!account) return;
  const root = views.portal, beds = bedsHere(), fitted = beds.some(bed => bed.from === "fitting");
  const fitUrl = siteUrl("fit/");   // the fitting reads the name from this account, so no name travels in a link
  root.querySelector("[data-hello]").innerHTML = headline(fill(text.headline, { name: account.name }));
  root.querySelector("[data-signed]").textContent = fill(text.signedInAs, { email: account.email });
  root.querySelector("[data-fitting]").innerHTML = fitted
    ? `<p>${escapeHtml(text.fitting.has)}</p><div class="portal-buttons"><a class="btn" href="${fitUrl}">${escapeHtml(text.fitting.again)}</a><a class="btn btn-quiet" href="${siteUrl("configure/")}">${escapeHtml(text.fitting.custom)}</a></div>`
    : `<p>${escapeHtml(text.fitting.none)}</p><div class="portal-buttons"><a class="btn" href="${fitUrl}">${escapeHtml(text.fitting.start)}</a><a class="btn btn-quiet" href="${siteUrl("configure/")}">${escapeHtml(text.fitting.custom)}</a></div>`;
  root.querySelector("[data-beds]").innerHTML = beds.length
    ? `<ul class="portal-beds">${beds.map(bed => `<li><span><strong>${escapeHtml(bed.name)}</strong><span class="muted">${escapeHtml(text.beds.from[bed.from])}</span></span><a class="portal-pattern num" href="${siteUrl("build/?code=")}${bed.code}">${bed.code}</a><a class="link-button" href="${siteUrl("build/?code=")}${bed.code}">${escapeHtml(text.beds.open)}</a></li>`).join("")}</ul>`
    : `<p>${escapeHtml(text.beds.none)}</p>`;
  const fields = root.querySelector("[data-details]").elements;
  fields["d-name"].value = account.name; fields["d-email"].value = account.email; fields["d-partner"].value = account.partner || "";
  if (moveFocus) { window.scrollTo({ top: 0 }); root.querySelector("[data-hello]").focus({ preventScroll: true }); }
}

views.portal.querySelector("[data-details]").addEventListener("submit", event => {
  event.preventDefault();
  const fields = event.target.elements, saved = event.target.querySelector("[data-saved]");
  if (!fields["d-name"].value.trim() || !fields["d-email"].checkValidity() || !fields["d-email"].value.trim()) { saved.textContent = fields["d-name"].value.trim() ? status.dataset.badEmail : status.dataset.badName; return; }
  saveState(ACCOUNT, { name: fields["d-name"].value.trim(), email: fields["d-email"].value.trim(), partner: fields["d-partner"].value.trim() });
  showPortal();
  saved.textContent = text.details.saved;
});

views.portal.querySelector("[data-sign-out]").addEventListener("click", () => {
  clearState(ACCOUNT);
  form.reset();
  showWho("shopper");
  showPortal();
  window.scrollTo({ top: 0 });
});

if (asked !== "staff") showPortal();   // "Sign in as an associate" from the store page always shows the sign-in screen
