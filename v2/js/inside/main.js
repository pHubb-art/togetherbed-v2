/**
 * Inside the bed: two scroll effects, both read from the page position, neither takes over the scroll.
 * 1. Each screen gets --p, 0 as it comes in at the bottom to 1 as it leaves at the top,
 *    so its floating cards drift at different speeds.
 * 2. The "all of it" screen gets --open, 0 to 1 across its pinned stretch, which pulls the layers apart.
 * People who ask for reduced motion get the layers already apart and no drift (css/pages/inside.css).
 */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const screens = [...document.querySelectorAll(".feat")];
const section = document.querySelector(".feat-section");

const clamp = value => Math.min(1, Math.max(0, value));
let queued = false;

function update() {
  queued = false;
  const height = window.innerHeight;
  for (const screen of screens) {
    const box = screen.getBoundingClientRect();
    if (box.bottom < 0 || box.top > height) continue;
    screen.style.setProperty("--p", clamp((height - box.top) / (height + box.height)).toFixed(3));
  }
  if (section) {
    const box = section.getBoundingClientRect();
    const travel = box.height - height;
    section.style.setProperty("--open", clamp((-box.top + height * 0.15) / (travel * 0.85)).toFixed(3));
  }
}

if (!calm) {
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
}

/* ---------- A mouse wheel moves one screen ----------
   The page snaps from screen to screen. A mouse wheel turns a notch at a time, less than half a screen,
   so the snap would pull the page back to where it was and the wheel would seem dead. When a turn of the
   wheel ends where it began, the page moves on one screen in the wheel's direction instead.
   A turn that did move the page (a long swipe, or anywhere inside the tall "all of it" screen) is left alone. */
const stops = [...document.querySelectorAll(".feat, .feat-section")];
const headerHeight = () => document.querySelector(".site-header")?.offsetHeight || 0;
let turnFrom = null, turned = 0, turnTimer = 0;
/* Where the page last stood still. A turn is measured from there (some browsers have already moved
   the page by the time they report the wheel). */
let stillAt = scrollY, stillTimer = 0;
addEventListener("scroll", () => {
  clearTimeout(stillTimer);
  stillTimer = setTimeout(() => { if (turnFrom === null) stillAt = scrollY; }, 150);
}, { passive: true });

function afterTurn(seenAt, tries) {
  if (scrollY !== seenAt && tries > 0) { turnTimer = setTimeout(afterTurn, 200, scrollY, tries - 1); return; }   // still settling: look again
  const from = turnFrom, direction = Math.sign(turned);
  turnFrom = null;
  stillAt = scrollY;
  if (!direction || Math.abs(scrollY - from) > 4) return;
  const tops = stops.map(stop => Math.round(stop.getBoundingClientRect().top + scrollY - headerHeight()));
  tops.push(document.documentElement.scrollHeight - innerHeight);                     // the foot of the page
  const target = direction > 0 ? tops.find(top => top > scrollY + 8) : [...tops].reverse().find(top => top < scrollY - 8);
  if (target !== undefined) scrollTo({ top: target });
}
addEventListener("wheel", event => {
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (turnFrom === null) { turnFrom = stillAt; turned = 0; }
  turned += event.deltaY;
  clearTimeout(turnTimer);
  turnTimer = setTimeout(afterTurn, 300, scrollY, 5);
}, { passive: true });
