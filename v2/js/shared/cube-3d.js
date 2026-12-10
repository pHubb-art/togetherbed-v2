/**
 * Real 3D for the one-side cube beds (js/shared/cube-bed.js): the homepage side builds, the gap scene's two
 * halves, and the presets page. Reads the HTML cubes the page already has (each block's color and whether it is
 * in), draws the same build with js/shared/glass-3d.js, and follows every change: when the story or the presets
 * tour adds .is-in to a block, the 3D block drops in too.
 *
 * Each cube gets its canvas only when it comes near the screen, and the HTML cubes stay until the canvas draws.
 * Pages without three.js (no import map) keep the HTML cubes.
 */
import { createGlassScene } from "./glass-3d.js";
import { COLORS } from "./lineup.js";

const HEIGHT = { base: 1, support: 8, comfort: 4, top: 2 };
const KIND = { base: "base", support: "coil", comfort: "comfort", top: "top" };
const GAP = 0.8, ZONE = 27, ZONE_GAP = 1, WIDE = 30;
const FLIGHTS = [[-34, -30, 18, -40], [30, -38, -22, 35], [-8, -46, -36, 25], [38, -20, 26, -30], [-28, -42, -28, 45], [12, -34, 38, -25], [-40, -18, -10, 30], [24, -48, 8, -45]];
const ALPHA = { base: 0.85, support: 0.8, comfort: 0.7, top: 0.5 };
const quilted = style => style.getPropertyValue("--c").trim().toLowerCase() === COLORS.top.quilted.toLowerCase();
const done = new WeakSet();
const live = new Map();   // cube -> its scene, so a cube the page throws away gives its WebGL back

/** One side's pieces, read from its slabs. x: where the side sits across. */
function sidePieces(holder, prefix, x) {
  const pieces = [];
  let y = 0;
  holder.querySelectorAll(":scope > .slab").forEach((slab, layer) => {
    const name = Object.keys(HEIGHT).find(key => slab.classList.contains(`slab-${key}`));
    if (!name) return;
    const whole = slab.classList.contains("is-whole");
    slab.querySelectorAll(":scope > .zone").forEach((zone, at) => {
      const style = zone.style, i = Number(style.getPropertyValue("--i")) || 0;
      const isBlock = zone.classList.contains("blk");
      const [fx, fy, fz, turn] = FLIGHTS[(layer * 3 + at) % FLIGHTS.length];
      pieces.push({
        key: `${prefix}${name}-${at}`, kind: KIND[name], x, y, z: whole ? 0 : i * (ZONE + ZONE_GAP),
        w: whole ? WIDE + (name === "base" ? 1 : 0) : WIDE - 1, h: HEIGHT[name], d: whole ? 3 * ZONE + 2 * ZONE_GAP : ZONE,
        color: style.getPropertyValue("--c").trim() || "#ffffff",
        alpha: name === "comfort" ? 0.4 + 0.5 * (Number(style.getPropertyValue("--a")) || 0.6) : ALPHA[name],
        in: !isBlock || zone.classList.contains("is-in"), from: [fx * 0.6, -fy * 0.6, fz * 0.6, turn],
        quilt: name === "top" && quilted(style), art: name === "top" && !quilted(style) ? "tint" : null
      });
    });
    y += HEIGHT[name] + GAP;
  });
  return pieces;
}

function piecesOf(cube) {
  const rig = cube.querySelector(".block-rig");
  const halves = rig.querySelectorAll(":scope > .queen-half");
  if (!halves.length) return sidePieces(rig, "", 0);
  // The gap scene: her half on the left, his on the right, apart until --m brings them together (js/story/main.js)
  const m = Number(getComputedStyle(cube).getPropertyValue("--m")) || 0;
  const apart = (1 - m) * 10;
  return [...halves].flatMap((half, index) => sidePieces(half, `h${index}-`, (index ? 1 : -1) * (WIDE / 2 + apart / 2)));
}

function viewOf(cube) {
  if (cube.classList.contains("queen3d")) return { yaw: 24, pitch: 38 };
  // the story's side builds sit low in their frame, under the words (home.css .side3d)
  const shift = cube.classList.contains("side3d") ? 0.15 : 0;
  return { yaw: cube.classList.contains("is-mirrored") ? -54 : 54, pitch: 28, shift };
}

function upgrade(cube) {
  if (done.has(cube)) return;
  done.add(cube);
  const glass = createGlassScene(cube, { ...viewOf(cube), pad: 0.85, onLost: () => { cube.classList.remove("has-3d"); live.delete(cube); } });
  if (!glass) return;
  live.set(cube, glass);
  const sync = () => glass.set(piecesOf(cube), viewOf(cube));
  sync();
  glass.ready.then(() => cube.classList.add("has-3d")).catch(() => { glass.destroy(); cube.classList.remove("has-3d"); });
  new MutationObserver(sync).observe(cube, { subtree: true, attributes: true, attributeFilter: ["class"] });
  // the gap scene moves its halves with the scene's --m
  const scene = cube.closest("[style], section");
  if (cube.classList.contains("queen3d") && scene) new MutationObserver(sync).observe(scene, { attributes: true, attributeFilter: ["style"] });
}

/** A cube inside a story scene waits for its scene to come on: a hidden scene should not hold a WebGL canvas. */
function whenShown(cube, then) {
  const scene = cube.closest(".scene");
  if (!scene || scene.classList.contains("is-on")) { then(); return; }
  const wait = new MutationObserver(() => { if (scene.classList.contains("is-on")) { wait.disconnect(); then(); } });
  wait.observe(scene, { attributes: true, attributeFilter: ["class"] });
}

/** Give every .cube3d under `root` real 3D once it is near the screen. Safe to call again after new cubes appear. */
export function upgradeCubes(root = document) {
  for (const [cube, glass] of live) if (!cube.isConnected) { glass.destroy(); live.delete(cube); }
  const cubes = [...root.querySelectorAll(".cube3d")].filter(cube => !done.has(cube));
  if (!cubes.length) return;
  const watch = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { watch.unobserve(entry.target); whenShown(entry.target, () => upgrade(entry.target)); }
  }), { rootMargin: "300px" });
  cubes.forEach(cube => watch.observe(cube));
}
