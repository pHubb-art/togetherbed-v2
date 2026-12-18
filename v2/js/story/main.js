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
import { drawCutout } from "./cutout.js";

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
    box: scene.querySelector(".clip-box"), cutout: scene.querySelector("canvas.cutout"),
    context: canvas ? canvas.getContext("2d") : null,
    press: scene.querySelector("[data-press]")?.dataset.press.split(",").map(point => point.split(":").map(Number)) || null,
    build: scene.querySelector("[data-build]") ? { times: scene.querySelector("[data-build]").dataset.build.split(",").map(Number), front: Number(scene.querySelector("[data-build]").dataset.front || 0), slabs: [...scene.querySelectorAll("[data-build] .blk")], step: -1 } : null,
    poster: null, once: video ? "once" in video.dataset : false, live: false, liveSince: 0,
    copies: [...scene.querySelectorAll(".scene-copy")].map(copy => ({ copy, from: Number(copy.dataset.from || 0), to: Number(copy.dataset.to || 1), drifts: !copy.classList.contains("build-copy") })) };
  at += length;
  return entry;
});
const totalScreens = at;
story.style.setProperty("--screens", (totalScreens + 1).toFixed(3));
document.documentElement.classList.add("film-on");

/* ---------- The words: each one rises out of its own line, the key word gets a glass pane behind it ----------
   Splits the headline and the line under it into words (--k is each word's turn; css does the motion). */
const splitWords = (element, start) => {
  let k = start;
  const walk = node => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 1) { walk(child); if (child.tagName === "STRONG") child.style.setProperty("--k", k - 1); continue; }
      if (child.nodeType !== 3 || !child.textContent.trim()) continue;
      const bits = child.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
      for (const bit of bits) {
        if (!bit) continue;
        if (/^\s+$/.test(bit)) { frag.append(" "); continue; }
        const outer = document.createElement("span"), inner = document.createElement("span");
        outer.className = "w"; outer.style.setProperty("--k", k++);
        inner.textContent = bit; outer.append(inner); frag.append(outer);
      }
      child.replaceWith(frag);
    }
  };
  walk(element);
  return k;
};
for (const copy of story.querySelectorAll(".scene-copy:not(.build-copy)")) {
  const heading = copy.querySelector("h2, h3"), line = copy.querySelector(":scope > p");
  copy.classList.add("is-split");
  const after = heading ? splitWords(heading, 0) : 0;
  if (line) { line.style.setProperty("--after", after); splitWords(line, 0); }
}

/* ---------- Resting points: the page locks onto each section ----------
   One point per scene, just after it has fully arrived; more inside the scenes that have
   steps of their own (the gap, the build, the ending). */
function addSnapPoint(screens) {
  const mark = document.createElement("span");
  mark.className = "snap";
  mark.style.top = `calc(${screens.toFixed(3)} * 100svh)`;
  story.append(mark);
}
const STEPS = { "scene-gap": [0.01, 0.9], "scene-real": [0.01, 1], "scene-build": BUILD_STEPS.map((_, step) => step / (BUILD_STEPS.length - 1)) };
for (const { scene, start, length } of timeline) {
  for (const p of STEPS[scene.id] || [0.01]) addSnapPoint(start + length * Math.max(p, 0.01));
}
addSnapPoint(totalScreens);

/* ---------- The player ----------
   The story plays by itself: once it is on screen it moves from part to part, waiting for each clip
   to finish plus a moment to read, then glides on. Pause stops it; back and next jump one part.
   Scrolling down inside the story locks in: one wheel turn, swipe or key press moves exactly one part.
   Scrolling up is never held: the page scrolls freely, so anyone can leave the story the way they came,
   and the story pauses. The resting points are the ones laid out above. */
function restingPoints() {
  const top = story.offsetTop;
  return [...new Set([...story.querySelectorAll(".snap")].map(mark => Math.round(top + mark.offsetTop)))].sort((a, b) => a - b);
}
const REAL_STAGES = 4600;                   // ms for the ending's last frame to become real people, then the real bed
const READ = 2600;                          // ms to read the words after a clip ends
const HOLD = 3800;                          // ms on a part without a clip
const rateOf = video => Number(video.dataset.rate || 1);   // the orbit clips play a little faster than they were filmed
const playButton = stage.querySelector("[data-story='play']");
let playing = false, playTimer = 0;
function goTo(direction) {
  const points = restingPoints(), y = scrollY;
  const target = direction > 0 ? points.find(point => point > y + 8) : [...points].reverse().find(point => point < y - 8);
  if (target === undefined) return false;
  scrollTo({ top: target, behavior: calm ? "auto" : "smooth" });
  return true;
}
function setPlaying(on, { stay = false } = {}) {
  playing = on;
  clearTimeout(playTimer);
  if (playButton) {
    playButton.setAttribute("aria-pressed", String(on));
    playButton.textContent = on ? playButton.dataset.pause : playButton.dataset.play;
  }
  if (on) {
    const points = restingPoints();
    if (!stay && (scrollY < points[0] - 8 || scrollY > points[points.length - 1] - 8)) scrollTo({ top: points[0], behavior: calm ? "auto" : "smooth" });
    playTimer = setTimeout(advance, 900);
  }
}
/** Someone has the header open (search, a mega menu or the phone Menu): the story holds still. */
const headerInUse = () => Boolean(document.querySelector(".site-header.mega-open, .site-search:not([hidden]), .site-menu:not([hidden])"));
function advance() {
  if (!playing) return;
  if (headerInUse()) { playTimer = setTimeout(advance, 800); return; }   // the header is open: wait
  const first = restingPoints()[0];
  if (scrollY < first - 8) {
    // Most of the story is on screen but short of its first part: settle onto it and start. Further up, wait.
    if (scrollY > story.offsetTop - innerHeight * 0.4) scrollTo({ top: first, behavior: calm ? "auto" : "smooth" });
    playTimer = setTimeout(advance, 800);
    return;
  }
  // Still gliding to the part (a sheet takes longer than a cut): measure only once it has landed
  if (!restingPoints().some(point => Math.abs(point - scrollY) < 8)) { playTimer = setTimeout(advance, 250); return; }
  const entry = timeline.find(each => each.live);
  const video = entry && entry.video;
  // A clip that hasn't started yet (still loading, or the glide just landed) is waited for, never skipped,
  // but never for more than a few seconds: a clip that won't play leaves its first frame and the words.
  if (video && !calm && !video.ended && (!entry.ready || video.paused) && performance.now() - (entry.liveSince || 0) < 5000) {
    playTimer = setTimeout(advance, 300);
    return;
  }
  const left = video && video.duration && !video.paused ? clipLeft(entry) : 0;
  const wait = video ? left + READ + (entry.build ? 1500 : 0) + (entry.scene.id === "scene-real" ? REAL_STAGES : 0) : HOLD;   // the ramped scenes say their words late: a little longer to read them
  playTimer = setTimeout(() => {
    if (!playing) return;
    if (headerInUse()) { playTimer = setTimeout(advance, 800); return; }
    if (!goTo(1)) { setPlaying(false); return; }
    playTimer = setTimeout(advance, 1100);           // after the glide has landed
  }, Math.max(wait, 1200));
}
stage.querySelector(".story-controls")?.addEventListener("click", event => {
  const button = event.target.closest("[data-story]");
  if (!button) return;
  const action = button.dataset.story;
  if (action === "play") { setPlaying(!playing); return; }
  // The arrows jump one part and the story keeps playing from there (it starts playing if it was paused)
  goTo(action === "next" ? 1 : -1);
  setPlaying(true, { stay: true });
});
const stopPlaying = () => { if (playing) setPlaying(false); };

/* Down locks in, up passes. The lock holds from where the story comes into view to its last part. */
function inLock() {
  const points = restingPoints();
  return scrollY >= story.offsetTop - innerHeight - 8 && scrollY < points[points.length - 1] - 8;
}
const leftAlone = target => target instanceof Element && Boolean(target.closest(".mega, .site-search, .site-menu, input, select, textarea, [contenteditable]"));
let lastStep = -1e4, lastWheel = -1e4;
function stepDown() {
  lastStep = performance.now();
  if (!goTo(1)) return;
  if (playing) { clearTimeout(playTimer); playTimer = setTimeout(advance, 1100); }   // the player carries on from the new part
}
addEventListener("wheel", event => {
  if (event.ctrlKey || leftAlone(event.target) || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const now = performance.now(), gap = now - lastWheel;
  lastWheel = now;
  if (event.deltaY < 0) { stopPlaying(); return; }                 // up: the page scrolls as usual
  if (event.deltaY === 0 || !inLock()) return;
  event.preventDefault();
  // One part per turn of the wheel: a trackpad's glide sends a stream of small events, so a new step
  // waits for a pause in the stream (or a long glide), and never comes sooner than the last one landed.
  if ((gap > 220 && now - lastStep > 650) || now - lastStep > 1400) stepDown();
}, { passive: false });

let touchStartY = null, touchStepped = false;
addEventListener("touchstart", event => {
  touchStartY = event.target instanceof Element && event.target.closest(".story-controls") || leftAlone(event.target) ? null : event.touches[0].clientY;
  touchStepped = false;
}, { passive: true });
addEventListener("touchmove", event => {
  if (touchStartY === null || event.touches.length > 1) return;
  const pulled = touchStartY - event.touches[0].clientY;             // more than 0: the finger moves up, the page would go down
  if (pulled < -6) { stopPlaying(); touchStartY = null; return; }   // up: let the page go
  if (pulled <= 0 || !inLock()) return;
  event.preventDefault();
  if (!touchStepped && pulled > 28 && performance.now() - lastStep > 500) { touchStepped = true; stepDown(); }
}, { passive: false });
addEventListener("touchend", () => { touchStartY = null; }, { passive: true });

addEventListener("keydown", event => {
  if (leftAlone(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
  const down = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey && !(event.target instanceof Element && event.target.closest("button, a")));
  if (down && inLock()) { event.preventDefault(); if (performance.now() - lastStep > 400) stepDown(); return; }
  if (["ArrowUp", "PageUp", "Home"].includes(event.key) || (event.key === " " && event.shiftKey)) stopPlaying();
});

/* A hand scroll (a flick on a phone, a dragged scroll bar) can come to rest between two parts, with the words
   half under the progress row. Once the page has been still for a moment inside the story, it settles on the
   nearest part. */
let settleTimer = 0;
addEventListener("scroll", () => {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    if (touchStartY !== null || resizeTimer) return;                  // a finger is still on the glass, or the page is re-laying
    const points = restingPoints(), y = scrollY;
    if (y < points[0] - 8 || y > points[points.length - 1] + 8) return;   // outside the story: leave it alone
    const nearest = points.reduce((best, point) => (Math.abs(point - y) < Math.abs(best - y) ? point : best), points[0]);
    if (Math.abs(nearest - y) >= 8) scrollTo({ top: nearest, behavior: calm ? "auto" : "smooth" });
  }, 260);
}, { passive: true });

/* A new window size (or a phone turned on its side) moves every resting point. The story stays on the
   part it was on, instead of being left between two. */
let partAtRest = -1, resizeTimer = 0;
addEventListener("scroll", () => {
  if (resizeTimer) return;                                  // the page is being re-laid: keep the part from before
  partAtRest = restingPoints().findIndex(point => Math.abs(point - scrollY) < 8);
}, { passive: true });
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeTimer = 0;
    const point = restingPoints()[partAtRest];
    if (point !== undefined && Math.abs(point - scrollY) >= 8) scrollTo({ top: point, behavior: "instant" });
  }, 180);
});

/* The hint under the controls speaks to the hand in use. */
const hint = stage.querySelector(".story-hint");
if (hint && matchMedia("(pointer: coarse)").matches) hint.textContent = hint.dataset.swipe;

/* Playing is the default (people who asked their device for less motion start paused). */
if (!calm) setPlaying(true, { stay: true });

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
/* Big screens get the sharp version (upscaled, about 1440 tall); phones and small windows the light one. */
const bigScreen = matchMedia("(min-width: 60rem)").matches;
const clipAddress = video => (bigScreen && video.dataset.hd) || video.querySelector("source").src;
function loadClip(entry) {
  if (!entry || !entry.video || entry.asked || calm) return;
  entry.asked = true;
  entry.tries = (entry.tries || 0) + 1;
  const video = entry.video;
  const start = () => { video.playbackRate = rateOf(video); return video.play(); };
  const begin = () => start().then(() => {
    entry.ready = true;
    if (!entry.live) { video.pause(); video.currentTime = 0; }       // not its turn yet: wait on the first frame
  });
  const get = address => fetch(address).then(answer => (answer.ok ? answer.blob() : Promise.reject(new Error("clip not found"))));
  const light = video.querySelector("source").src;
  const loaded = entry.loaded || (entry.loaded = (clipAddress(video) === light ? get(light) : get(clipAddress(video)).catch(() => get(light)))
    .then(blob => { video.src = URL.createObjectURL(blob); }));
  loaded.then(begin).catch(() => {                 // refused (for example in low power mode): the first frame stays
    if (entry.tries < 4) entry.asked = false;      // try again the next time the film wants to play
  });
}
function sizeCanvas(entry) {
  const { canvas } = entry;
  if (!canvas) return;
  entry.paintedFor = "";
  if (!entry.on) { canvas.width = canvas.height = 0; return; }           // a scene off screen holds no picture memory
  const scale = Math.min(devicePixelRatio || 1, 2, (bigScreen ? 3200 : 2200) / stage.clientWidth);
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
  if (entry.scene.id === "scene-real") realEnding(entry, live);
  if (!video || calm) return;
  if (!live) { video.pause(); return; }
  if (!entry.ready) { loadClip(entry); return; }
  video.playbackRate = rateOf(video);
  video.currentTime = 0;                                 // the clip starts over each time you arrive
  video.play().catch(() => {});                          // a refused play just leaves the frame showing
}

/* The ending: when the clay clip ends, its last frame turns into real people, then the real bed. */
let realTimers = [];
function realEnding(entry, live) {
  realTimers.forEach(clearTimeout);
  realTimers = [];
  const scene = entry.scene, video = entry.video;
  if (!live) { scene.classList.remove("is-real-1", "is-real-2"); if (video) video.onended = null; return; }
  let turned = false;
  const turn = () => {
    if (turned) return;
    turned = true;
    realTimers.push(setTimeout(() => scene.classList.add("is-real-1"), 500));
    realTimers.push(setTimeout(() => scene.classList.add("is-real-2"), 2900));
  };
  if (calm || !video) { scene.classList.add("is-real-2"); return; }
  video.onended = turn;                                    // the clip starts over on arrival, so wait for this play's end
  realTimers.push(setTimeout(turn, 11000));                // a clip that never plays still turns real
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
    // The bed being built is the hero of this screen, and all of it has to be in the picture: the camera
    // stands far enough back that no edge is cut off, on wide screens and on narrow phones alike.
    bed.setCamera(bigScreen ? { distance: 4.4, height: 0.52 } : { distance: 5, height: 0.56 });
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

    for (const { copy, from, to, drifts } of entry.copies) {
      const fadeIn = from === 0 ? 1 : ramp(p, from, from + 0.08);   // words that open a scene come in by themselves (css: line by line)
      const fadeOut = to === 1 ? 1 : 1 - ramp(p, to - 0.08, to);
      copy.style.setProperty("--o", Math.min(fadeIn, fadeOut).toFixed(3));
      // The words travel up with the scroll, a little slower than the page: centered when the part is at rest
      if (drifts) copy.style.setProperty("--d", (0.1 - ramp(p, from, to) * 0.6 * (to - from)).toFixed(4));
    }
    if (scene.id === "scene-gap") {
      const m = ease(ramp(p, 0.4, 0.85));
      scene.style.setProperty("--m", m.toFixed(4));
      scene.classList.toggle("is-met", m > 0.97);   // the two sides touch: the zone notes come in one by one
    }
    if (scene.id === "scene-real") {
      scene.style.setProperty("--a2", ramp(p, 0.15, 0.48).toFixed(4));
      scene.style.setProperty("--a3", ease(ramp(p, 0.7, 0.98)).toFixed(4));
      stage.classList.toggle("is-ending", p > 0.62);   // the closing tray rises where the controls sit: they step aside
    }
    if (scene.id === "scene-build") { showBuildStep(p); loadBed(); }
    if (next && next.scene.id === "scene-build" && p > 0.3) loadBed();
  });
  timeline.forEach(entry => setLive(entry, entry === current && inView, time));
  if (current.scene.id !== "scene-real") stage.classList.remove("is-ending");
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
    if (entry.press) pressFrom(entry);
    if (entry.build) { rampRate(entry); buildFrom(entry); }
    keepPlaying(entry, time);
    if (entry.cutout) { if (drawCutout(entry) && entry.scene.id === "scene-gap" && !bigScreen) copyGapParts(entry); }
    else paint(entry);
  }
}
/* Safari sometimes pauses a playing clip on its own (a speed change, a layout change around it). While its
   scene is the one you are looking at, a clip that stopped before its end is started again, at most twice a second. */
function keepPlaying(entry, time) {
  const video = entry.video;
  if (calm || !entry.live || !entry.ready || !video.paused || video.ended || time - (entry.nudged || 0) < 500) return;
  if (video.duration && video.currentTime >= video.duration - 0.05) return;
  entry.nudged = time;
  video.play().catch(() => {});
}
/* Phones: the wide two-person clip does not fit beside the bed, so each person is shown on their own,
   head to waist, right above their side. Both are cut from the one clip the moment it is drawn
   (the wide picture itself stays hidden on phones, see css/pages/home.css). The numbers are the part
   of the clip each person stands in: left edge, top edge, width, height, as fractions of the picture. */
const GAP_PARTS = [[".gap-part-her canvas", 0.04, 0.03, 0.25, 0.55], [".gap-part-him canvas", 0.71, 0.03, 0.25, 0.55]];
function copyGapParts(entry) {
  const from = entry.cutout;
  entry.parts ||= GAP_PARTS.map(([selector, ...crop]) => { const canvas = entry.scene.querySelector(selector); return canvas && { canvas, crop, pen: canvas.getContext("2d") }; }).filter(Boolean);
  for (const { canvas, crop: [x, y, w, h], pen } of entry.parts) {
    const scale = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
    if (!width || !height) continue;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    pen.clearRect(0, 0, width, height);
    pen.drawImage(from, x * from.width, y * from.height, w * from.width, h * from.height, 0, 0, width, height);
    canvas.parentElement.classList.add("is-drawn");
  }
}
/* A hand pressing glass: the her-side block's data-press is a list of "seconds:how far" points.
   The comfort layers follow the clip's own time, so they squash exactly while her palm pushes down. */
function pressFrom(entry) {
  const t = entry.video.currentTime, points = entry.press;
  let value = calm ? 0 : points[points.length - 1][1];
  if (t <= points[0][0]) value = points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [t0, v0] = points[i - 1], [t1, v1] = points[i];
    if (t >= t0 && t <= t1) { const s = (t - t0) / (t1 - t0); value = v0 + (v1 - v0) * s * s * (3 - 2 * s); break; }
  }
  if (calm) value = 0;
  if (entry.pressed !== value) { entry.pressed = value; entry.scene.style.setProperty("--press", value.toFixed(3)); }
}
/* A side of the bed builds while its sleeper slides the controls in the clip: data-build lists the clip seconds
   each layer lands, then when the wide shot arrives (the side glides beside them and their line appears). */
/* Speed ramp (Patrick 2026-12-02): the adjusting is busy, so the clip runs through it fast, then eases back to
   its own speed for the last stretch, when the camera is wide and the words come in. Clip seconds: fast until
   RAMP[1], back to normal by RAMP[2]. The blocks follow the clip's own time, so they land in step at any speed. */
const RAMP = [2, 6.6, 8.2];   // Safari stalls above 2x and on many tiny speed changes: at most 2x, in steps of 0.25
/** Milliseconds left in a clip at the speed it will play (the ramped clips change speed as they go). */
function clipLeft(entry) {
  const video = entry.video;
  if (!entry.build) return (video.duration - video.currentTime) * 1000 / rateOf(video);
  let ms = 0;
  for (let t = video.currentTime; t < video.duration; t += 0.05) ms += 50 / rampAt(t);
  return ms;
}
function rampAt(t) {
  const [fast, from, to] = RAMP, s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return Math.round((fast + (1 - fast) * s * s * (3 - 2 * s)) * 4) / 4;
}
function rampRate(entry) {
  const video = entry.video;
  if (!video || calm || video.paused) return;
  const rate = rampAt(video.currentTime);
  if (video.playbackRate !== rate) video.playbackRate = rate;
}
function buildFrom(entry) {
  const { times, slabs } = entry.build, t = entry.video.currentTime || 0;
  const step = calm ? times.length : times.filter(time => t >= time).length;
  entry.scene.classList.toggle("is-front", calm || t >= entry.build.front);
  if (step === entry.build.step) return;
  entry.build.step = step;
  slabs.forEach((slab, index) => slab.classList.toggle("is-in", step > index));
  // "A bed for each part of your body": each zone's line lights up as its comfort block lands
  entry.build.picks ||= [...entry.scene.querySelectorAll(".side-picks li")];
  const first = Number(entry.scene.querySelector(".side-picks")?.dataset.first || 0);
  entry.build.picks.forEach((pick, zone) => pick.classList.toggle("is-set", step > first + zone));
  entry.scene.classList.toggle("is-settled", step >= times.length);
}
new IntersectionObserver(([seen]) => {
  inView = seen.isIntersecting;
  update(clock);
}).observe(story);
addEventListener("resize", () => { timeline.forEach(sizeCanvas); update(clock); });
update(0);
requestAnimationFrame(frame);

/* Real 3D glass blocks for the side builds and the gap scene (js/shared/cube-3d.js); the HTML cubes stay where 3D cannot run. */
/* It waits for the page to finish loading and go quiet: three.js must never slow the first screen. */
const start3d = () => import("../shared/cube-3d.js").then(module => module.upgradeCubes(document)).catch(() => {});
const whenQuiet = () => (window.requestIdleCallback ? requestIdleCallback(start3d, { timeout: 4000 }) : setTimeout(start3d, 1500));
if (document.readyState === "complete") whenQuiet(); else window.addEventListener("load", whenQuiet, { once: true });
