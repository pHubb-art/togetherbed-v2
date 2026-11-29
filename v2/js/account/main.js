/**
 * The sign-in page: switch between shoppers and store staff, check the email address,
 * then say plainly that sign-in is not switched on in this preview. Nothing is sent or stored.
 */
const form = document.querySelector("[data-account]");
const status = form.querySelector(".account-status");
const panels = [...form.querySelectorAll(".account-panel")];

form.addEventListener("change", event => {
  if (event.target.name !== "who") return;
  panels.forEach(panel => { panel.hidden = panel.dataset.who !== event.target.value; });
  status.textContent = "";
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const input = panels.find(panel => !panel.hidden).querySelector("input[type='email']");
  const ok = input.checkValidity() && input.value.trim() !== "";
  status.textContent = ok ? status.dataset.statusOk : status.dataset.statusBad;
  status.classList.toggle("is-bad", !ok);
  if (!ok) input.focus();
});
