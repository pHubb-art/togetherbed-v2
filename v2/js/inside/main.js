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
