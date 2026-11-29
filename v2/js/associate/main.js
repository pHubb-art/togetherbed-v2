/**
 * Store associate mode (associate/): Sleep Fit runs full screen inside this page, so the tablet never
 * shows the menu or the browser. "Clear for the next customer" wipes everything this site keeps in the
 * tab (answers, builds, cart) and starts the fitting fresh. Nothing is sent anywhere from here.
 */
const stage = document.querySelector("[data-stage]");
const frame = stage.querySelector("[data-frame]");
const status = document.querySelector("[data-status]");
const words = JSON.parse(document.getElementById("associate-words").textContent);
const FIT = new URL("../fit/", location.href).href;

function wipe() {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("tbv2-")) sessionStorage.removeItem(key);
    for (const key of Object.keys(localStorage)) if (key.startsWith("tbv2-")) localStorage.removeItem(key);
  } catch (error) { /* storage unavailable: nothing was kept */ }
}

async function start() {
  wipe();
  frame.src = FIT;
  stage.hidden = false;
  document.body.classList.add("is-associate");
  try { await stage.requestFullscreen?.(); } catch (error) { /* not allowed: the stage still covers the screen */ }
  frame.focus();
}

function leave() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  stage.hidden = true;
  document.body.classList.remove("is-associate");
  frame.src = "about:blank";
}

// Inside the stage the fitting shows no menu, footer or links away: the customer stays in Sleep Fit
frame.addEventListener("load", () => {
  try {
    const style = frame.contentDocument.createElement("style");
    style.textContent = ".site-header, .site-footer, .skip-link, .crumbs { display: none !important; }";
    frame.contentDocument.head.append(style);
  } catch (error) { /* another origin: leave it as it is */ }
});

document.querySelector("[data-start]").addEventListener("click", start);
stage.querySelector("[data-exit]").addEventListener("click", leave);
stage.querySelector("[data-next]").addEventListener("click", () => {
  wipe();
  frame.src = FIT;
  status.textContent = words.cleared;
});
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !stage.hidden) leave(); });
