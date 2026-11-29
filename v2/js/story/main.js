/**
 * The homepage scroll story: a film you move by scrolling.
 *
 * One stage stays pinned to the screen. Every scene with a clip has a canvas, and this file
 * paints the clip's frames on it, edge to edge. Scrolling moves the film forward and back
 * (it sets the clip's time); when you stop scrolling, the clip simply plays on from there.
 * Scenes change by a straight cut, or the next one slides up over the last like a sheet.
 *
 * The story is measured in "screens" of scrolling. Each scene holds for its own length
 * (data-len). A scene that arrives as a sheet (data-enter="sheet") takes SHEET screens to slide in.
 * Numbers this file sets for css/pages/home.css:
 *   --in   0 to 1 while a sheet slides in          --out  0 to 1 while the next sheet covers a scene
 *   --p    0 to 1 through a scene                   --k    each glass pane dropping in
 *   --m    the two halves of the bed overlapping    --o    how visible a block of words is
 * It also fills the progress bar and builds the real 3D bed one layer per step.
 */
import { BUILD_STEPS } from "../home/chapter-layout.js";

const SHEET = 0.8;            // screens of scrolling for a sheet to slide all the way up
const PANES = 9;              // three zones by three layers on one side
const IDLE_MS = 140;          // this long without scrolling and the film plays on by itself
const EDGE = 3;               // how far inside the clip (in clip pixels) its background is sampled

const story = document.getElementById("story");
const stage = story.querySelector(".story-stage");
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
const timeline = scenes.map((scene, index) => {
  const length = Number(scene.dataset.len) || 1;
  const sheet = index > 0 && scene.dataset.enter === "sheet";
  if (sheet) at += SHEET;
  const video = scene.querySelector("video");
  const canvas = scene.querySelector(".film");
  const entry = { scene, start: at, length, sheet, on: null, video, canvas,
    box: scene.querySelector(".clip-box"),
    context: canvas ? canvas.getContext("2d", { alpha: false }) : null,
    poster: null, once: video ? "once" in video.dataset : false, span: video ? Number(video.dataset.span) || 6 : 0,
    drift: 0,             // seconds the film has moved on by itself while you were not scrolling
    copies: [...scene.querySelectorAll(".scene-copy")].map(copy => ({ copy, from: Number(copy.dataset.from || 0), to: Number(copy.dataset.to || 1) })),
    panes: [...scene.querySelectorAll(".zones:not(.is-dealt) .pane")] };
  at += length;
  return entry;
});
const totalScreens = at;
story.style.setProperty("--screens", (totalScreens + 1).toFixed(3));
document.documentElement.classList.add("film-on");

/* ---------- The progress bar: one segment per scene ---------- */
const segments = timeline.map(({ length }) => {
  const segment = document.createElement("li");
  segment.style.setProperty("--len", length);
  progressBar.querySelector("ol").append(segment);
  return segment;
});

/* ---------- The film ---------- */
function loadPoster(entry) {
  if (entry.poster || !entry.video) return;
  entry.poster = new Image();
  entry.poster.decoding = "async";
  entry.poster.src = entry.video.dataset.poster;
}
/**
 * Get a clip ready before it is needed. The whole clip is downloaded first and played from memory:
 * that way moving through it is instant, and it does not depend on how the web host serves video
 * (Safari refuses video from a host that cannot send it in pieces). Safari on phones also decodes
 * nothing until a clip is told to play, so the clip is started (silently, it is muted) and marked
 * ready once frames are flowing. A clip that is not on screen yet is paused again on its first frame.
 */
function loadClip(entry) {
  if (!entry || !entry.video || entry.asked || calm) return;
  entry.asked = true;
  entry.tries = (entry.tries || 0) + 1;
  const video = entry.video;
  const start = () => video.play().then(() => {
    entry.ready = true;
    if (!entry.on) { video.pause(); video.currentTime = 0; }
  });
  const loaded = entry.loaded || (entry.loaded = fetch(video.querySelector("source").src)
    .then(answer => (answer.ok ? answer.blob() : Promise.reject(new Error("clip not found"))))
    .then(blob => { video.src = URL.createObjectURL(blob); }));
  loaded.then(start).catch(() => {                 // refused (for example in low power mode): the first frame stays
    if (entry.tries < 4) entry.asked = false;      // try again the next time the film wants to play
  });
}
function sizeCanvas(entry) {
  const { canvas } = entry;
  if (!canvas) return;
  if (!entry.on) { canvas.width = canvas.height = 0; return; }           // a scene off screen holds no picture memory
  const scale = Math.min(devicePixelRatio || 1, 2, 2200 / stage.clientWidth);
  canvas.width = Math.round(stage.clientWidth * scale);
  canvas.height = Math.round(stage.clientHeight * scale);
}
/** Paint the clip's current frame where its clip-box sits, then carry its background out to every edge. */
function paint(entry) {
  const { canvas, context, video, box } = entry;
  if (!canvas || !canvas.width) return;
  const frame = video.readyState >= 2 ? video : entry.poster && entry.poster.complete && entry.poster.naturalWidth ? entry.poster : null;
  if (!frame) return;
  const fw = frame.videoWidth || frame.naturalWidth, fh = frame.videoHeight || frame.naturalHeight;
  const k = canvas.width / stage.clientWidth, W = canvas.width, H = canvas.height;
  const x = Math.round(box.offsetLeft * k), y = Math.round(box.offsetTop * k), w = Math.round(box.offsetWidth * k), h = H - y;
  context.drawImage(frame, x, y, w, h);
  if (x > 0) context.drawImage(frame, EDGE, 0, 2, fh, 0, y, x + 1, h);                              // left of the clip
  if (x + w < W) context.drawImage(frame, fw - EDGE - 2, 0, 2, fh, x + w - 1, y, W - x - w + 1, h);  // right of it
  if (y > 0) {                                                                                       // above it
    context.drawImage(frame, 0, EDGE, fw, 2, x, 0, w, y + 1);
    if (x > 0) context.drawImage(frame, EDGE, EDGE, 2, 2, 0, 0, x + 1, y + 1);
    if (x + w < W) context.drawImage(frame, fw - EDGE - 2, EDGE, 2, 2, x + w - 1, 0, W - x - w + 1, y + 1);
  }
}
/** Where the film should be for a place in the scene: scrolling plus whatever it played by itself. */
function filmTime(entry, p) {
  const length = entry.video.duration || 15;
  const time = p * entry.span + entry.drift;
  return entry.once ? clamp(time, 0, length - 0.05) : ((time % length) + length) % length;
}
function scrub(entry, p) {
  const video = entry.video;
  if (!video || calm || !entry.ready) return;             // not loaded yet: let it start by itself first
  if (!video.paused) {                                     // it was playing by itself: remember how far it got, then take over
    entry.drift = video.currentTime - p * entry.span;
    if (entry.once) entry.drift = clamp(entry.drift, 0, 15);
    video.pause();
  }
  if (entry.once) entry.drift *= 0.9;                       // a one-time clip falls back in step with the scroll
  const time = filmTime(entry, p);
  if (!video.seeking && Math.abs(video.currentTime - time) > 0.03) video.currentTime = time;
}
function playOn(entry) {
  const video = entry.video;
  if (!video || calm || !entry.on || !video.paused) return;
  if (!entry.ready) { loadClip(entry); return; }
  if (entry.once && video.currentTime >= (video.duration || 15) - 0.1) return;     // already at its last frame: hold it
  video.play().catch(() => {});                                                     // a refused play just leaves the frame showing
}
function setOn(entry, on) {
  if (entry.on === on) return;
  entry.on = on;
  entry.scene.classList.toggle("is-on", on);
  if (on) { loadPoster(entry); loadClip(entry); }
  else if (entry.video) entry.video.pause();
  sizeCanvas(entry);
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

/* ---------- Scroll position to scene numbers ---------- */
let lastScroll = 0;
function update(scrolled) {
  const now = clamp((scrollY - story.offsetTop) / innerHeight, 0, totalScreens);    // where we are, in screens
  let current = timeline[0];
  timeline.forEach((entry, index) => {
    const { scene, start, length } = entry, next = timeline[index + 1];
    const arriving = index === 0 ? 1 : entry.sheet ? ramp(now, start - SHEET, start) : now >= start ? 1 : 0;
    const covered = !next ? 0 : next.sheet ? ramp(now, next.start - SHEET, next.start) : now >= next.start ? 1 : 0;
    const p = clamp((now - start) / length);
    const on = arriving > 0 && covered < 1;
    setOn(entry, on);
    segments[index].style.setProperty("--p", ramp(now, start - (entry.sheet ? SHEET : 0), start + length).toFixed(3));
    if (!on) return;
    entry.p = p;
    if (arriving >= 0.5) current = entry;
    scene.style.setProperty("--in", arriving.toFixed(4));
    scene.style.setProperty("--out", covered.toFixed(4));
    scene.style.setProperty("--p", p.toFixed(4));
    if (p > 0.4) { loadClip(next); if (next) loadPoster(next); }
    if (scrolled) scrub(entry, p);

    for (const { copy, from, to } of entry.copies) {
      const fadeIn = from === 0 ? (index === 0 || entry.sheet ? 1 : ramp(p, 0, 0.05)) : ramp(p, from, from + 0.08);
      const fadeOut = to === 1 ? 1 : 1 - ramp(p, to - 0.08, to);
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

/* ---------- One pass per frame: follow the scroll, keep the film painted ---------- */
let scrollSeen = -1, inView = true;
function frame(time) {
  requestAnimationFrame(frame);
  if (!inView) return;
  const scrolled = scrollY !== scrollSeen;
  if (scrolled) { scrollSeen = scrollY; lastScroll = time; update(true); }
  for (const entry of timeline) {
    if (!entry.on || !entry.video) continue;
    if (!scrolled && time - lastScroll > IDLE_MS) playOn(entry);
    paint(entry);
  }
}
new IntersectionObserver(([seen]) => {
  inView = seen.isIntersecting;
  if (!inView) timeline.forEach(entry => entry.video && entry.video.pause());
}).observe(story);
addEventListener("resize", () => { timeline.forEach(sizeCanvas); update(false); });
update(false);
requestAnimationFrame(frame);
