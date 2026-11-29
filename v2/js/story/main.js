/**
 * The homepage scroll story.
 *
 * One stage stays pinned to the screen. The scenes are stacked on it, and this file turns the
 * scroll position into a few numbers per scene; css/pages/home.css moves everything from them.
 *
 * The story is measured in "screens" of scrolling. Each scene holds for its own length
 * (data-len, in screens), and between two scenes there is a short dissolve (FADE).
 *   --in   0 to 1 while a scene dissolves in over the one before it
 *   --p    0 to 1 while you scroll through a scene
 *   --k    on each glass pane of a side being built: 0 to 1 as that pane drops in
 *   --m    the two halves of the bed sliding over each other
 *   --o    on each block of words: how visible it is (blocks can share a scene, see data-from/to)
 *
 * It also adds the resting points the page snaps to, fills the progress bar, plays each clip
 * only while its scene is showing, and builds the real 3D bed one layer per step.
 */
import { BUILD_STEPS } from "../home/chapter-layout.js";

const FADE = 0.45;            // screens of scrolling for one scene to dissolve into the next
const PANES = 9;              // three zones by three layers on one side

const story = document.getElementById("story");
const scenes = [...story.querySelectorAll(".scene")];
const progressBar = document.getElementById("story-progress");
const actLabel = document.getElementById("story-act");
const actNames = JSON.parse(story.dataset.acts || "{}");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const ramp = (value, from, to) => clamp((value - from) / (to - from));

/* ---------- The timeline: where each scene starts, in screens ---------- */
let at = 0;
const timeline = scenes.map(scene => {
  const length = Number(scene.dataset.len) || 1;
  const entry = { scene, start: at, length, on: null,
    copies: [...scene.querySelectorAll(".scene-copy")].map(copy => ({ copy, from: Number(copy.dataset.from || 0), to: Number(copy.dataset.to || 1) })),
    panes: [...scene.querySelectorAll(".zones:not(.is-dealt) .pane")],
    video: scene.querySelector("video") };
  at += length + FADE;
  return entry;
});
const totalScreens = at - FADE;
story.style.setProperty("--screens", (totalScreens + 1).toFixed(3));

/* ---------- Resting points: the page settles where a scene is complete ---------- */
function addSnapPoint(screens) {
  const mark = document.createElement("span");
  mark.className = "snap";
  mark.style.top = `calc(${screens.toFixed(3)} * 100svh)`;
  story.append(mark);
}
if (!calm) {
  addSnapPoint(0);
  for (const { scene, start, length } of timeline) {
    if (scene.id === "scene-build") BUILD_STEPS.forEach((_, step) => addSnapPoint(start + (length * step) / (BUILD_STEPS.length - 1)));
    else if (scene.id === "scene-gap") { addSnapPoint(start + length * 0.4); addSnapPoint(start + length); }
    else addSnapPoint(start + length);
  }
}

/* ---------- The progress bar: one segment per scene ---------- */
const segments = timeline.map(({ length }) => {
  const segment = document.createElement("li");
  segment.style.setProperty("--len", length);
  progressBar.querySelector("ol").append(segment);
  return segment;
});

/* ---------- Clips play only while their scene is showing ---------- */
function setPlaying(entry, on) {
  if (entry.on === on) return;
  entry.on = on;
  entry.scene.classList.toggle("is-on", on);
  const video = entry.video;
  if (!video || calm) return;
  if (on) {
    if ("once" in video.dataset) video.currentTime = 0;     // a one-time clip starts over each time you arrive
    video.play().catch(() => {});                           // a refused play just leaves the poster showing
  } else video.pause();
}

/* ---------- The build scene: caption per step, and the 3D bed ---------- */
const buildCaptions = [...story.querySelectorAll(".build-steps li")];
let bed = null, buildProgress = 0;
function showBuildStep(p) {
  buildProgress = p * (BUILD_STEPS.length - 1);
  const current = Math.round(buildProgress);
  buildCaptions.forEach((caption, index) => caption.classList.toggle("is-current", index === current));
  bed?.setProgress(buildProgress);
}
let bedAsked = false;
async function loadBed() {
  if (bedAsked) return;
  bedAsked = true;
  const connection = navigator.connection || {};
  if (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || "") || !window.WebGLRenderingContext) return;
  try {
    const { createBedScene } = await import("../home/bed-scene.js");
    const scene = createBedScene(document.getElementById("bed-canvas"), BUILD_STEPS);
    await scene.ready;
    bed = scene;
    bed.resize();
    bed.setProgress(buildProgress);
    document.getElementById("bed-stage").classList.add("is-3d");
    addEventListener("resize", () => bed.resize());
  } catch (error) {
    console.warn("3D bed unavailable, the still picture stays:", error);   // the story reads the same without it
  }
}

/* ---------- One pass per frame while scrolling ---------- */
let queued = false;
function update() {
  queued = false;
  const now = clamp((scrollY - story.offsetTop) / innerHeight, 0, totalScreens);    // where we are, in screens
  let current = timeline[0];
  timeline.forEach((entry, index) => {
    const { scene, start, length } = entry, next = timeline[index + 1];
    const arriving = index === 0 ? 1 : ramp(now, start - FADE, start);
    const covered = next ? ramp(now, next.start - FADE, next.start) : 0;
    const p = clamp((now - start) / length);
    const on = arriving > 0 && covered < 1;
    setPlaying(entry, on);
    segments[index].style.setProperty("--p", ramp(now, start - FADE, start + length).toFixed(3));
    if (!on) return;
    if (arriving >= 0.5) current = entry;
    scene.style.setProperty("--in", ease(arriving).toFixed(4));
    scene.style.setProperty("--p", p.toFixed(4));

    for (const { copy, from, to } of entry.copies) {
      const fadeIn = from === 0 ? 1 : ramp(p, from, from + 0.08), fadeOut = to === 1 ? 1 : 1 - ramp(p, to - 0.08, to);
      copy.style.setProperty("--o", Math.min(fadeIn, fadeOut).toFixed(3));
    }
    // A side being built: nine panes drop in one after another across the first 85% of the scene
    entry.panes.forEach(pane => {
      const order = Number(pane.style.getPropertyValue("--n"));
      pane.style.setProperty("--k", ease(ramp(p, 0.06 + (order / PANES) * 0.72, 0.06 + (order / PANES) * 0.72 + 0.16)).toFixed(4));
    });
    if (scene.id === "scene-gap") {
      // Phones: the camera goes from her, to him, and settles on the gap. Then the halves slide together.
      const pan = p < 0.2 ? 0.04 + ease(ramp(p, 0.02, 0.2)) * 0.92 : 0.96 - ease(ramp(p, 0.26, 0.42)) * 0.46;
      scene.style.setProperty("--pan", pan.toFixed(4));
      scene.style.setProperty("--m", ease(ramp(p, 0.5, 0.92)).toFixed(4));
    }
    if (scene.id === "scene-real") {
      scene.style.setProperty("--a2", ramp(p, 0.34, 0.6).toFixed(4));
      scene.style.setProperty("--a3", ease(ramp(p, 0.72, 0.96)).toFixed(4));
    }
    if (scene.id === "scene-build") { showBuildStep(p); loadBed(); }
    if (next && next.scene.id === "scene-build" && p > 0.3) loadBed();
  });
  const label = actNames[current.scene.dataset.act] || "";
  if (actLabel.textContent !== label) actLabel.textContent = label;
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
update();
