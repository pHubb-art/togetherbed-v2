/**
 * The homepage scroll story: a film in sections.
 *
 * One stage stays pinned to the screen. Every clip is a plain video in the page, so the browser plays
 * it at its own speed. Behind it a canvas carries the clip's own background out to every edge of
 * the screen, and the video's edges melt into it (a soft mask in css). A clip plays once, at normal speed, when its
 * section arrives, and holds its last frame. Scrolling never moves a clip: it skips to the next
 * section, and the page snaps so each section locks in place. Scenes change by a straight cut,
 * or the next one slides up over the last like a sheet.
 *
 * The story is measured in "screens" of scrolling. Each scene holds for its own length
 * (data-len). A scene that arrives as a sheet (data-enter="sheet") takes SHEET screens to slide in.
 * What this file sets for css/pages/home.css:
 *   .is-on    the scene is on screen             .is-live  it is the scene you are looking at
 *   --in      0 to 1 while a sheet slides in      --out     0 to 1 while the next sheet covers a scene
 *   --p       0 to 1 through a scene              --m       the two halves of the bed overlapping
 *   --o       how visible a block of words is     --pan     phones: where the camera looks in the wide clip
 * Glass that builds by itself (the panes dropping in, the accents rolling in) is plain CSS on .is-live.
 * It also fills the progress bar and builds the real 3D bed one layer per step.
 */
import { BUILD_STEPS } from "../home/chapter-layout.js";

const SHEET = 0.8;            // screens of scrolling for a sheet to slide all the way up
const EDGE = 4;               // how far inside the clip (in clip pixels) its background is sampled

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
  // A scene that the next one slides over gives up the sheet's distance, so every resting point
  // is about one screen of scrolling from the last: a normal swipe always reaches the next one.
  const next = scenes[index + 1], nextIsSheet = next && next.dataset.enter === "sheet";
  const length = Math.max(0.2, (Number(scene.dataset.len) || 1) - (nextIsSheet ? SHEET : 0));
  const sheet = index > 0 && scene.dataset.enter === "sheet";
  if (sheet) at += SHEET;
  const video = scene.querySelector("video");
  const canvas = scene.querySelector(".film");
  const entry = { scene, start: at, length, sheet, on: null, video, canvas,
    box: scene.querySelector(".clip-box"),
    context: canvas ? canvas.getContext("2d") : null,
    poster: null, once: video ? "once" in video.dataset : false, live: false, liveSince: 0,
    copies: [...scene.querySelectorAll(".scene-copy")].map(copy => ({ copy, from: Number(copy.dataset.from || 0), to: Number(copy.dataset.to || 1) })) };
  at += length;
  return entry;
});
const totalScreens = at;
story.style.setProperty("--screens", (totalScreens + 1).toFixed(3));
document.documentElement.classList.add("film-on");

/* ---------- Resting points: the page locks onto each section ----------
   One point per scene, just after it has fully arrived; more inside the scenes that have
   steps of their own (the gap, the build, the ending). */
function addSnapPoint(screens) {
  const mark = document.createElement("span");
  mark.className = "snap";
  mark.style.top = `calc(${screens.toFixed(3)} * 100svh)`;
  story.append(mark);
}
const STEPS = { "scene-gap": [0.01, 0.9], "scene-real": [0.01, 0.5, 1], "scene-build": BUILD_STEPS.map((_, step) => step / (BUILD_STEPS.length - 1)) };
for (const { scene, start, length } of timeline) {
  for (const p of STEPS[scene.id] || [0.01]) addSnapPoint(start + length * Math.max(p, 0.01));
}
addSnapPoint(totalScreens);

/* ---------- One swipe, one section ----------
   The browser's own snapping lets a hard flick (or a trackpad's long glide) fly past several sections,
   so inside the story the page moves itself: any wheel, swipe or key press goes to the next or the
   previous resting point, and the rest of that gesture is ignored until it has landed.
   Above the story the landing photo is a resting point too; below it, the page scrolls freely. */
function restingPoints() {
  const top = story.offsetTop;
  const points = [0, ...[...story.querySelectorAll(".snap")].map(mark => top + mark.offsetTop)];
  const after = story.nextElementSibling;
  if (after) points.push(top + story.offsetHeight);
  return [...new Set(points.map(Math.round))].sort((a, b) => a - b);
}
let gliding = false, quietTimer = 0, landTimer = 0;
const menuOpen = () => document.documentElement.classList.contains("menu-open");
function stepper(direction) {
  if (menuOpen()) return false;                                            // the open menu scrolls on its own
  const points = restingPoints(), y = scrollY, last = points[points.length - 1];
  if (direction > 0 && y >= last - 2) return false;                       // past the story: scroll as usual
  if (direction < 0 && y > last + 2) return false;
  if (!gliding) {
    const target = direction > 0 ? points.find(point => point > y + 4) : [...points].reverse().find(point => point < y - 4);
    if (target === undefined) return false;
    gliding = true;
    scrollTo({ top: target, behavior: calm ? "auto" : "smooth" });
    clearTimeout(landTimer);
    landTimer = setTimeout(() => { landTimer = 0; }, 650);                 // the shortest time between two steps
  }
  return true;
}
function settle() {                                                         // the gesture has stopped: the next one may move again
  clearTimeout(quietTimer);
  quietTimer = setTimeout(function wait() {
    if (landTimer) { quietTimer = setTimeout(wait, 80); return; }
    gliding = false;
  }, 160);
}
addEventListener("wheel", event => {
  if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;   // pinch zoom and sideways swipes are left alone
  if (Math.abs(event.deltaY) < 2 && !gliding) return;
  if (stepper(Math.sign(event.deltaY))) { event.preventDefault(); settle(); }
}, { passive: false });
let touchY = null;
addEventListener("touchstart", event => { touchY = event.touches[0].clientY; }, { passive: true });
addEventListener("touchmove", event => {
  if (touchY === null || menuOpen()) return;
  const dy = touchY - event.touches[0].clientY;
  if (Math.abs(dy) < 6) return;
  const points = restingPoints(), last = points[points.length - 1];
  if ((dy > 0 && scrollY < last - 2) || (dy < 0 && scrollY <= last + 2)) event.preventDefault();   // inside the story the finger does not drag the page
}, { passive: false });
addEventListener("touchend", event => {
  if (touchY === null) return;
  const dy = touchY - event.changedTouches[0].clientY;
  touchY = null;
  if (Math.abs(dy) > 30) { gliding = false; stepper(Math.sign(dy)); settle(); }
});
addEventListener("keydown", event => {
  if (event.target.closest("input, textarea, select, [contenteditable]")) return;
  const keys = { ArrowDown: 1, PageDown: 1, " ": event.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 };
  if (!(event.key in keys)) return;
  gliding = false;
  if (stepper(keys[event.key])) { event.preventDefault(); settle(); }
});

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
 * ready once frames are flowing. A clip whose scene is not showing yet waits on its first frame.
 */
function loadClip(entry) {
  if (!entry || !entry.video || entry.asked || calm) return;
  entry.asked = true;
  entry.tries = (entry.tries || 0) + 1;
  const video = entry.video;
  const start = () => video.play().then(() => {
    entry.ready = true;
    if (!entry.live) { video.pause(); video.currentTime = 0; }       // not its turn yet: wait on the first frame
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
  entry.paintedFor = "";
  if (!entry.on) { canvas.width = canvas.height = 0; return; }           // a scene off screen holds no picture memory
  const scale = Math.min(devicePixelRatio || 1, 2, 2200 / stage.clientWidth);
  canvas.width = Math.round(stage.clientWidth * scale);
  canvas.height = Math.round(stage.clientHeight * scale);
}
/**
 * The backdrop: a soft copy of the clip's own background, big enough for the whole screen.
 * It is made once from the left and right edges of the clip (a strip of each, averaged), so it
 * has the same colors and the same light-to-dark fall as the clip but none of its detail.
 * That keeps hair, shadows and film grain from being smeared into lines around the picture.
 */
function makeEdges(entry, frame, fw, fh) {
  const edges = document.createElement("canvas");
  edges.width = 2; edges.height = 24;
  const context = edges.getContext("2d");
  context.drawImage(frame, EDGE, 0, 8, fh, 0, 0, 1, 24);
  context.drawImage(frame, fw - EDGE - 8, 0, 8, fh, 1, 0, 1, 24);
  entry.edges = edges;
  entry.backdrop = document.createElement("canvas");
  entry.backdrop.width = entry.backdrop.height = 96;
  entry.backdropFor = "";
}
function makeBackdrop(entry, x, y, w, h, W, H) {
  const key = [x, y, w, h, W, H].join();
  if (entry.backdropFor === key) return;
  entry.backdropFor = key;
  const context = entry.backdrop.getContext("2d"), sx = 96 / W, sy = 96 / H, edges = entry.edges;
  const left = (x - w / 2) * sx, width = 2 * w * sx, top = y * sy, height = h * sy;
  context.imageSmoothingEnabled = true;
  context.drawImage(edges, 0, 0, 0.5, 24, 0, top, 96, height);                          // the left color, everywhere first
  context.drawImage(edges, 1.5, 0, 0.5, 24, left + width * 0.75, top, 96, height);      // the right color, from the clip's right edge on
  context.drawImage(edges, 0, 0, 2, 24, left, top, width, height);                      // and the blend from one to the other across the clip
  if (top > 0) context.drawImage(entry.backdrop, 0, top, 96, 1, 0, 0, 96, top + 0.5);   // above the clip: its top row carried up
}
/**
 * Paint the backdrop over the whole screen, from the clip's first frame (its poster). The video itself
 * is never drawn here: it plays in the page, in front of the backdrop. Until the poster has loaded the
 * canvas stays clear, so the scene shows its own ground color, never black.
 */
function paint(entry) {
  const { canvas, context, box } = entry;
  if (!canvas || !canvas.width) return;
  const frame = entry.poster && entry.poster.complete && entry.poster.naturalWidth ? entry.poster : null;
  if (!frame) return;
  if (!entry.edges) makeEdges(entry, frame, frame.naturalWidth, frame.naturalHeight);
  const k = canvas.width / stage.clientWidth, W = canvas.width, H = canvas.height;
  const x = Math.round(box.offsetLeft * k), y = Math.round(box.offsetTop * k), w = Math.round(box.offsetWidth * k), h = H - y;
  const key = [x, y, w, h, W, H].join();
  if (entry.paintedFor === key) return;              // nothing moved: the picture on the canvas is still right
  makeBackdrop(entry, x, y, w, h, W, H);
  entry.paintedFor = key;
  context.drawImage(entry.backdrop, 0, 0, W, H);
}
function setOn(entry, on) {
  if (entry.on === on) return;
  entry.on = on;
  entry.scene.classList.toggle("is-on", on);
  if (on) { loadPoster(entry); loadClip(entry); }
  else if (entry.video) entry.video.pause();
  sizeCanvas(entry);
}
/** A scene becomes "live" when it is the one you are looking at: its clip plays and its glass builds. */
function setLive(entry, live, time) {
  if (entry.live === live) return;
  entry.live = live;
  entry.liveSince = time;
  entry.scene.classList.toggle("is-live", live);
  const video = entry.video;
  if (!video || calm) return;
  if (!live) { video.pause(); return; }
  if (!entry.ready) { loadClip(entry); return; }
  video.playbackRate = 1;
  video.currentTime = 0;                                 // the clip starts over each time you arrive
  video.play().catch(() => {});                          // a refused play just leaves the frame showing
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
function update(time) {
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
    if (next) { loadPoster(next); if (p > 0.3) loadClip(next); }

    for (const { copy, from, to } of entry.copies) {
      const fadeIn = from === 0 ? 1 : ramp(p, from, from + 0.08);   // words that open a scene come in by themselves (css: line by line)
      const fadeOut = to === 1 ? 1 : 1 - ramp(p, to - 0.08, to);
      copy.style.setProperty("--o", Math.min(fadeIn, fadeOut).toFixed(3));
    }
    if (scene.id === "scene-gap") {
      const m = ease(ramp(p, 0.4, 0.85));
      scene.style.setProperty("--m", m.toFixed(4));
      scene.classList.toggle("is-met", m > 0.97);   // the two sides touch: the zone notes come in one by one
    }
    if (scene.id === "scene-real") {
      scene.style.setProperty("--a2", ramp(p, 0.15, 0.48).toFixed(4));
      scene.style.setProperty("--a3", ease(ramp(p, 0.7, 0.98)).toFixed(4));
    }
    if (scene.id === "scene-build") { showBuildStep(p); loadBed(); }
    if (next && next.scene.id === "scene-build" && p > 0.3) loadBed();
  });
  timeline.forEach(entry => setLive(entry, entry === current && inView, time));
  const label = actNames[current.scene.dataset.act] || "";
  if (actLabel.textContent !== label) actLabel.textContent = label;
}

/* ---------- One pass per frame: follow the scroll, keep the film painted ---------- */
let scrollSeen = -1, inView = true, clock = 0;
function frame(time) {
  requestAnimationFrame(frame);
  clock = time;
  if (!inView) return;
  if (scrollY !== scrollSeen) { scrollSeen = scrollY; update(time); }
  for (const entry of timeline) {
    if (!entry.on || !entry.video) continue;
    if (entry.scene.id === "scene-gap") {
      // Phones: the camera looks at her, travels across the gap to him, and comes back to rest on the gap
      const seconds = entry.live ? (time - entry.liveSince) / 1000 : 0;
      const pan = seconds < 3.2 ? 0.04 + ease(ramp(seconds, 0.9, 3.2)) * 0.92 : 0.96 - ease(ramp(seconds, 4.2, 6)) * 0.46;
      entry.scene.style.setProperty("--pan", (calm ? 0.5 : pan).toFixed(4));
    }
    paint(entry);
  }
}
new IntersectionObserver(([seen]) => {
  inView = seen.isIntersecting;
  update(clock);
}).observe(story);
addEventListener("resize", () => { timeline.forEach(sizeCanvas); update(clock); });
update(0);
requestAnimationFrame(frame);
