/**
 * The sign-in page: switch between shoppers and store staff, and check the email address.
 * Shoppers are told plainly that sign-in is not switched on in this preview.
 * Store staff see "check your inbox" and, because no email is sent in this preview, a button into the store
 * desk (associate/?desk=1). The email typed is never sent or stored.
 * A link can open the staff tab directly: account/?who=staff.
 */
const form = document.querySelector("[data-account]");
const status = form.querySelector(".account-status");
const staffSent = form.querySelector("[data-staff-sent]");
const panels = [...form.querySelectorAll(".account-panel")];

function showWho(who) {
  panels.forEach(panel => { panel.hidden = panel.dataset.who !== who; });
  status.textContent = "";
  staffSent.hidden = true;
}

const asked = new URLSearchParams(location.search).get("who");
if (asked && panels.some(panel => panel.dataset.who === asked)) {
  form.querySelector(`[name="who"][value="${asked}"]`).checked = true;
  showWho(asked);
}

form.addEventListener("change", event => { if (event.target.name === "who") showWho(event.target.value); });

form.addEventListener("submit", event => {
  event.preventDefault();
  const panel = panels.find(each => !each.hidden), input = panel.querySelector("input[type='email']");
  const ok = input.checkValidity() && input.value.trim() !== "", staff = panel.dataset.who === "staff";
  status.textContent = ok ? (staff ? "" : status.dataset.statusOk) : status.dataset.statusBad;
  status.classList.toggle("is-bad", !ok);
  staffSent.hidden = !(ok && staff);
  if (!ok) input.focus();
  else if (staff) staffSent.querySelector("a").focus();
});
