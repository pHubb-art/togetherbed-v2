/**
 * The homepage scroll story.
 *
 * Every scene (a tall <section class="scene">) has a stage pinned to the screen. As the visitor
 * scrolls through a scene this file writes how far along they are into CSS variables on the stage,
 * and css/pages/home.css moves everything from those numbers:
 *   --p            0 at the start of the scene, 1 at the end
 *   --k1 --k2 --k3 the three zones of a side being dealt in, one after another
 *   --m            the two halves of the bed sliding together
 *   --a1 --a2 --a3 the last scene: picture grows, real photo appears, tray rises
 *
 * It also: adds the resting points the page snaps to, fills the progress bar,
 * plays the cut-out loops, and builds the real 3D bed one layer per step.
 */
import { BUILD_STEPS } from "../home/chapter-layout.js";

const story = document.getElementById("story");
const scenes = [...story.querySelectorAll(".scene")];
const progress = document.getElementById("story-progress");
const actLabel = document.getElementById("story-act");
const actNames = JSON.parse(story.dataset.acts || "{}");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lengthOf = scene => parseFloat(scene.style.getPropertyValue("--len")) || 2;

/* ---------- Resting points: the page settles where a scene is complete ---------- */
function addSnapPoints() {
  if (calm) return;
  const point = (scene, screens) => {
    const mark = document.createElement("span");
    mark.className = "snap";
    mark.style.top = `calc(${screens} * 100svh)`;
    scene.append(mark);
  };
  for (const scene of scenes) {
    const scrub = lengthOf(scene) - 1;                      // screens of scrolling while the stage is pinned
    const steps = Number(scene.dataset.steps || 0);
    if (scene === scenes[0]) point(scene, 0);
    if (steps > 1) for (let step = 1; step < steps; step++) point(scene, (scrub * step) / (steps - 1));
    else point(scene, scrub);
  }
}

/* ---------- The progress bar: one segment per scene ---------- */
const segments = scenes.map(scene => {
  const segment = document.createElement("li");
  segment.style.setProperty("--len", lengthOf(scene));
  progress.querySelector("ol").append(segment);
  return segment;
});

/* ---------- The build scene: caption per step, and the 3D bed ---------- */
const buildScene = document.getElementById("scene-build");
const buildCaptions = [...buildScene.querySelectorAll(".build-steps li")];
let bed = null, buildProgress = 0;

function showBuildStep(p) {
  buildProgress = p * (BUILD_STEPS.length - 1);
  const current = Math.round(buildProgress);
  buildCaptions.forEach((caption, index) => caption.classList.toggle("is-current", index === current));
  bed?.setProgress(buildProgress);
}

async function loadBed() {
  const connection = navigator.connection || {};
  if (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || "") || !window.WebGLRenderingContext) return;
  try {
    const { createBedScene } = await import("../home/bed-scene.js");
    const scene = createBedScene(document.getElementById("bed-canvas"), BUILD_STEPS);
    await scene.ready;
    bed = scene;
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
  const screen = innerHeight, y = scrollY;
  let current = scenes[0];
  scenes.forEach((scene, index) => {
    const top = scene.offsetTop, scrub = Math.max(1, scene.offsetHeight - screen);
    const p = calm ? 1 : clamp((y - top) / scrub);
    const stage = scene.firstElementChild;
    stage.style.setProperty("--p", p.toFixed(4));
    segments[index].style.setProperty("--p", clamp((y - top + screen * 0.5) / (scrub + screen * 0.5)).toFixed(3));
    if (scene.classList.contains("scene-side")) {
      stage.style.setProperty("--k1", ease(clamp(p * 2.4 - 0.15)).toFixed(4));
      stage.style.setProperty("--k2", ease(clamp(p * 2.4 - 0.45)).toFixed(4));
      stage.style.setProperty("--k3", ease(clamp(p * 2.4 - 0.75)).toFixed(4));
    }
    if (scene.id === "scene-overlap") stage.style.setProperty("--m", ease(clamp(p * 1.4 - 0.1)).toFixed(4));
    if (scene.id === "scene-real") {
      stage.style.setProperty("--a1", ease(clamp((p - 0.15) / 0.35)).toFixed(4));
      stage.style.setProperty("--a2", clamp((p - 0.4) / 0.2).toFixed(4));
      stage.style.setProperty("--a3", ease(clamp((p - 0.7) / 0.25)).toFixed(4));
    }
    if (scene === buildScene) showBuildStep(p);
    if (y + screen * 0.5 >= top) current = scene;
  });
  const label = actNames[current.dataset.act] || "";
  if (actLabel.textContent !== label) actLabel.textContent = label;
  progress.classList.toggle("is-done", y > story.offsetTop + story.offsetHeight - screen * 0.6);
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

/* ---------- Cut-out loops: a person who breathes and shifts while you read ----------
   Two copies of the clip take turns so the loop point is hidden by a short fade.
   Chrome and Firefox play a clip with a see-through background; Safari gets the plain clip, blended. */
function playLoop(box) {
  const seeThrough = !/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  if (!seeThrough) box.classList.add("is-blended");
  const make = () => {
    const video = document.createElement("video");
    Object.assign(video, { muted: true, playsInline: true, preload: "auto", className: "is-off" });
    video.setAttribute("muted", ""); video.setAttribute("playsinline", "");
    video.src = `${box.dataset.video}.${seeThrough ? "webm" : "mp4"}`;
    box.append(video);
    return video;
  };
  let showing = make(), waiting = make(), fading = false;
  const FADE = 0.7;
  showing.addEventListener("playing", () => { showing.classList.remove("is-off"); box.classList.add("is-playing"); }, { once: true });
  const watch = () => {
    if (!fading && showing.duration && showing.currentTime > showing.duration - FADE) {
      fading = true;
      waiting.currentTime = 0;
      waiting.play().catch(() => {});
      waiting.classList.remove("is-off"); showing.classList.add("is-off");
      setTimeout(() => { showing.pause(); [showing, waiting] = [waiting, showing]; fading = false; }, FADE * 1000 + 50);
    }
    requestAnimationFrame(watch);
  };
  showing.play().then(watch).catch(() => {});
}

/* ---------- Start ---------- */
addSnapPoints();
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
update();

const saveData = navigator.connection && navigator.connection.saveData;
if (!calm && !saveData && "IntersectionObserver" in window) {
  const nearby = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      nearby.unobserve(entry.target);
      if (entry.target === buildScene) loadBed(); else playLoop(entry.target);
    }
  }, { rootMargin: "150% 0px" });
  story.querySelectorAll(".vloop").forEach(box => nearby.observe(box));
  nearby.observe(buildScene);
} else if (!saveData) {
  loadBed();
}
