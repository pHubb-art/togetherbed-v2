/**
 * The real bed, at the end of "Customize your own" (Patrick, 2026-12-02).
 *
 * The build itself is symbolic: glass cubes (js/shared/block-bed.js). Once every choice is made, the real bed
 * is built from those choices, here, from the 3D model of the bed (models/*.glb): the base, then the six coil
 * blocks, the six comfort blocks, and the top. Then it can be opened up ("Look inside") and turned by hand,
 * like an exploded diagram. The parts carry the same color coding as the cubes: a coil block is a darker gray
 * the firmer it is, a comfort block takes its foam's color, and the top takes its bed's color.
 *
 * Loaded only when a build is finished. Draws a frame only while something moves.
 * The model is a queen: two sides, three zones. The old model's extra layer under the top is left out.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL_FOLDER = new URL("../../models/", import.meta.url);
const MODEL_FILES = ["base.glb", "coils.glb", "comfort.glb", "cover-performance.glb"];
const COILS = ["c1", "c2", "c3", "c4", "c5", "c6"];
/** The comfort blocks of each side, head to foot. Side one is on the left (x < 0). */
const CUBES = [["b6", "b4", "b2"], ["b5", "b3", "b1"]];
const AWAY = 2.6;                                          // meters above its place: out of view
const OPENED = { coil: 0.5, cube: 1.15, cover: 1.75 };    // how far each layer lifts when the bed is opened up
const VIEW = { closed: { distance: 5.2, look: 0.42 }, open: { distance: 8.2, look: 1.18 } };

const normalize = name => (name || "").replace(/[\s._]/g, "").toLowerCase();
function findByName(root, name) {
  let hit = null;
  root.traverse(node => { if (!hit && normalize(node.name) === normalize(name)) hit = node; });
  return hit;
}

/**
 * @param canvas the <canvas> to draw into
 * @returns {
 *   ready               resolves once the model is loaded
 *   setColors(colors)   { foams: [[3 colors], [3 colors]], coils: [[3], [3]], top: color }, sides then zones head to foot
 *   build()             every piece leaves and comes down again in order, bottom up
 *   setOpen(open)       true lifts the layers apart; false closes the bed
 * }
 */
export function createRealBed(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const turntable = new THREE.Group();
  scene.add(turntable);

  const parts = [];   // { object, rest, kind, side, zone, at (lift now), to (lift wanted), from (time it may start moving), tint: [{ material, original }] }
  let loaded = false, queued = false, open = false, colors = null;
  let yaw = -0.5, pitch = 0.52, shown = { ...VIEW.closed };

  function addPart(object, kind, side = null, zone = null) {
    if (!object) return;
    const tint = [];
    object.traverse(node => {
      if (!node.isMesh) return;
      node.material = Array.isArray(node.material) ? node.material.map(each => each.clone()) : node.material.clone();
      for (const material of [node.material].flat()) tint.push({ material, original: material.color.clone() });
    });
    parts.push({ object, rest: object.position.clone(), kind, side, zone, at: 0, to: 0, from: 0, tint });
  }

  function paint() {
    if (!colors) return;
    for (const part of parts) {
      const color = part.kind === "cube" ? colors.foams[part.side]?.[part.zone] : part.kind === "coil" ? colors.coils[part.side]?.[part.zone] : part.kind === "cover" ? colors.top : null;
      if (!color) continue;
      const strength = part.kind === "cube" ? 0.86 : part.kind === "coil" ? 1 : 0.5;
      for (const each of part.tint) each.material.color.copy(each.original).lerp(new THREE.Color(color), strength);
    }
  }

  function frame() {
    const distance = shown.distance * Math.max(1, 1.15 / camera.aspect);
    camera.position.set(0, shown.look + distance * (pitch - 0.08), distance * 0.86);
    camera.lookAt(0, shown.look, 0);
    turntable.rotation.y = yaw;
  }

  function draw(now) {
    queued = false;
    if (!loaded) return;
    let moving = false;
    const ease = (from, to) => { const next = from + (to - from) * 0.13; if (Math.abs(to - next) < 0.002) return to; moving = true; return next; };
    for (const part of parts) {
      if (now < part.from) moving = true; else part.at = ease(part.at, part.to);
      part.object.position.set(part.rest.x, part.rest.y + part.at, part.rest.z);
      part.object.visible = part.at < AWAY - 0.2;
    }
    const want = open ? VIEW.open : VIEW.closed;
    shown = { distance: ease(shown.distance, want.distance), look: ease(shown.look, want.look) };
    frame();
    renderer.render(scene, camera);
    if (moving) queue();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    queue();
  }
  new ResizeObserver(resize).observe(canvas);

  // Turn it by hand: drag left and right to turn it, up and down to look from higher or lower
  let held = null;
  canvas.addEventListener("pointerdown", event => { held = { x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", event => {
    if (!held) return;
    yaw += (event.clientX - held.x) * 0.008;
    pitch = Math.min(1.5, Math.max(0.12, pitch + (event.clientY - held.y) * 0.004));
    held = { x: event.clientX, y: event.clientY };
    queue();
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held = null; });
  canvas.addEventListener("keydown", event => {
    const turn = { ArrowLeft: -0.2, ArrowRight: 0.2 }[event.key];
    if (turn) { yaw += turn; queue(); event.preventDefault(); }
  });

  const lift = part => (open ? OPENED[part.kind] || 0 : 0);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loadModel = file => new Promise((resolve, reject) => loader.load(new URL(file, MODEL_FOLDER).href, resolve, undefined, reject));

  const ready = Promise.all(MODEL_FILES.map(loadModel)).then(([base, coils, comfort, cover]) => {
    for (const model of [base, coils, comfort, cover]) turntable.add(model.scene);
    addPart(base.scene, "base");
    CUBES.forEach((names, side) => names.forEach((name, zone) => addPart(findByName(comfort.scene, name), "cube", side, zone)));
    const strip = findByName(comfort.scene, "B6.002");   // the strip between the two sides travels with the comfort blocks
    if (strip) { addPart(strip, "cube"); }
    // Each coil block belongs to the comfort block above it: same side, same zone
    const centre = object => new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    const cubes = parts.filter(part => part.kind === "cube" && part.side !== null).map(part => ({ part, at: centre(part.object) }));
    for (const name of COILS) {
      const coil = findByName(coils.scene, name);
      if (!coil) continue;
      const at = centre(coil);
      const above = cubes.reduce((best, each) => { const far = (each.at.x - at.x) ** 2 + (each.at.z - at.z) ** 2; return !best || far < best.far ? { far, part: each.part } : best; }, null);
      addPart(coil, "coil", above?.part.side ?? 0, above?.part.zone ?? 0);
    }
    addPart(findByName(cover.scene, "Cover") || cover.scene, "cover");
    loaded = true;
    paint();
    resize();
    queue();
  });

  return {
    ready,
    setColors(next) { colors = next; paint(); queue(); },
    build() {
      const now = performance.now(), ORDER = { base: 0, coil: 1, cube: 2, cover: 3 };
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const part of parts) {
        if (part.kind === "base") continue;
        const step = part.side === null ? 3 : part.zone * 2 + part.side;   // head to foot, side by side
        part.to = lift(part);
        part.at = still ? part.to : AWAY;
        part.from = still ? 0 : now + 250 + (ORDER[part.kind] - 1) * 780 + step * 110;
      }
      queue();
    },
    setOpen(next) {
      open = Boolean(next);
      for (const part of parts) part.to = lift(part);
      queue();
    }
  };
}
