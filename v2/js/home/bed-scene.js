/**
 * The 3D bed on the homepage.
 * Loaded only when the visitor's device and connection can take it (see main.js).
 * It draws a frame only when something changed, to save battery.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { COILS, CUBES, CUBES_BY_SIDE, poseAt } from "./chapter-layout.js";

const MODEL_FOLDER = new URL("../../models/", import.meta.url);
const MODEL_FILES = { base: "base.glb", coils: "coils.glb", comfort: "comfort.glb", relief: "relief.glb", cover: "cover-performance.glb" };
const FIELD_OF_VIEW = 30;

const normalize = name => (name || "").replace(/[\s._]/g, "").toLowerCase();

function findByName(root, name) {
  let hit = null;
  root.traverse(node => { if (!hit && normalize(node.name) === normalize(name)) hit = node; });
  return hit;
}

function readCssColor(name) {
  return new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#ffffff");
}

/**
 * @param canvas the <canvas> to draw into
 * @param steps  optional: the sequence of poses to follow (see chapter-layout.js). Default: the Inside the bed chapters.
 * @returns { setProgress(progress), resize(), ready } where ready resolves once the bed is on screen
 */
export function createBedScene(canvas, steps) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40);
  const turntable = new THREE.Group();
  scene.add(turntable);

  const parts = {};          // name -> { object, rest }
  let cameraFrame = { distance: 5.2, height: 0.52 };
  const cubeMaterials = {};  // cube name -> [{ material, original }]
  const sideColors = { left: readCssColor("--sleeper-a"), right: readCssColor("--sleeper-b") };
  let buildColors = null;    // cube name -> color, when showing one visitor's own build
  let progress = 0, frameQueued = false, loaded = false;
  let config = null;         // Sleep Fit configurator: a pose of its own instead of the story's chapters
  let shown = null;          // the configurator pose on screen now, easing toward its target
  const coilsBySide = { left: [], right: [] };   // worked out from where each coil sits under the comfort blocks
  const coilMaterials = {};

  function addPart(name, object) {
    if (object) parts[name] = { object, rest: object.position.clone() };
  }

  function rememberCubeMaterials(name) {
    cubeMaterials[name] = [];
    parts[name]?.object.traverse(node => {
      if (!node.isMesh) return;
      node.material = node.material.clone();
      cubeMaterials[name].push({ material: node.material, original: node.material.color.clone() });
    });
  }

  /** The configurator's pose: top layers off, the side being changed lifted toward the viewer, its zone higher still. */
  function configPose() {
    const offsets = { cover: [0, 2.6, 0], relief: [0, 2.6, 0], mid: [0, 2.6, 0] };
    for (const [sideIndex, side] of ["left", "right"].entries()) {
      const lifted = config.focus === sideIndex;
      CUBES_BY_SIDE[side].forEach((cube, zone) => {
        const pop = config.pop && config.pop.side === sideIndex && config.pop.zone === zone ? 0.28 : 0;
        const zoneUp = lifted && config.zone === zone ? 0.14 : 0;
        offsets[cube] = [0, (lifted ? 0.2 : 0) + zoneUp + pop, 0];
        const coil = coilsBySide[side][zone];
        if (coil) offsets[coil] = [0, (lifted ? 0.07 : 0) + zoneUp * 0.5 + pop * 0.4, 0];
      });
    }
    const yaw = config.focus === 0 ? -0.55 : config.focus === 1 ? 0.55 : -0.2;
    return { offsets, yaw, sideTint: 0 };
  }

  /** Ease the configurator pose toward its target; true while still moving. */
  function easeConfig(target) {
    if (!shown) { shown = { offsets: structuredClone(target.offsets), yaw: target.yaw }; return false; }
    let moving = false;
    const step = (a, b) => { const next = a + (b - a) * 0.16; if (Math.abs(b - next) > 0.0015) moving = true; else return b; return next; };
    for (const part of Object.keys(parts)) {
      const from = shown.offsets[part] || [0, 0, 0], to = target.offsets[part] || [0, 0, 0];
      shown.offsets[part] = [step(from[0], to[0]), step(from[1], to[1]), step(from[2], to[2])];
    }
    shown.yaw = step(shown.yaw, target.yaw);
    return moving;
  }

  function applyPose() {
    let pose = poseAt(progress, steps), moving = false;
    if (config) { moving = easeConfig(configPose()); pose = { ...shown, sideTint: 0 }; }
    for (const [name, part] of Object.entries(parts)) {
      const [x, y, z] = pose.offsets[name] || [0, 0, 0];
      part.object.position.set(part.rest.x + x, part.rest.y + y, part.rest.z + z);
      part.object.visible = y < 2.4;   // parts lifted out of view are not drawn
    }
    for (const [side, cubes] of Object.entries(CUBES_BY_SIDE))
      for (const cube of cubes)
        for (const entry of cubeMaterials[cube] || []) {
          if (buildColors) entry.material.color.copy(entry.original).lerp(buildColors[cube], 0.85);
          else entry.material.color.copy(entry.original).lerp(sideColors[side], pose.sideTint * 0.75);
        }
    for (const [side, coils] of Object.entries(coilsBySide))
      coils.forEach((coil, zone) => {
        for (const entry of coilMaterials[coil] || [])
          if (buildColors?.coils) entry.material.color.copy(entry.original).lerp(buildColors.coils[side][zone], 0.7);
          else entry.material.color.copy(entry.original);
      });
    turntable.rotation.y = pose.yaw;
    return moving;
  }

  function draw() {
    frameQueued = false;
    if (!loaded) return;
    const moving = applyPose();
    renderer.render(scene, camera);
    if (moving) queueFrame();
  }

  function queueFrame() {
    if (!frameQueued) { frameQueued = true; requestAnimationFrame(draw); }
  }

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Pull the camera back on tall, narrow screens so the whole bed stays in frame.
    const distance = cameraFrame.distance * Math.max(1, 1.15 / camera.aspect);
    camera.position.set(0, distance * cameraFrame.height, distance * 0.86);
    camera.lookAt(0, 0.42, 0);
    camera.updateProjectionMatrix();
    queueFrame();
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loadModel = file => new Promise((resolve, reject) => loader.load(new URL(file, MODEL_FOLDER).href, resolve, undefined, reject));

  const ready = Promise.all(Object.values(MODEL_FILES).map(loadModel)).then(([base, coils, comfort, relief, cover]) => {
    for (const model of [base, coils, comfort, relief, cover]) turntable.add(model.scene);
    addPart("base", base.scene);
    for (const name of COILS) addPart(name, findByName(coils.scene, name));
    for (const name of CUBES) addPart(name, findByName(comfort.scene, name));
    addPart("mid", findByName(comfort.scene, "B6.002"));
    addPart("relief", findByName(relief.scene, "ReliefLayer") || relief.scene);
    addPart("cover", findByName(cover.scene, "Cover") || cover.scene);
    CUBES.forEach(rememberCubeMaterials);
    // Each coil belongs to the comfort block above it: same side, same zone.
    const centre = object => new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    for (const coil of COILS) {
      if (!parts[coil]) continue;
      const at = centre(parts[coil].object);
      let best = null;
      for (const [side, cubes] of Object.entries(CUBES_BY_SIDE)) cubes.forEach((cube, zone) => {
        if (!parts[cube]) return;
        const c = centre(parts[cube].object), d = (c.x - at.x) ** 2 + (c.z - at.z) ** 2;
        if (!best || d < best.d) best = { d, side, zone };
      });
      if (best) coilsBySide[best.side][best.zone] = coil;
      coilMaterials[coil] = [];
      parts[coil].object.traverse(node => {
        if (!node.isMesh) return;
        node.material = node.material.clone();
        coilMaterials[coil].push({ material: node.material, original: node.material.color.clone() });
      });
    }
    loaded = true;
    resize();
    draw();
  });

  return {
    ready,
    resize,
    setProgress(value) { if (value !== progress) { progress = value; queueFrame(); } },
    /**
     * Color each comfort block for one visitor's build.
     * @param colors { left: [3 hex colors], right: [3 hex colors] }, zones head to foot. Pass null to clear.
     */
    setBuildColors(colors) {
      buildColors = colors && Object.fromEntries(Object.entries(CUBES_BY_SIDE).flatMap(([side, cubes]) =>
        cubes.map((cube, zone) => [cube, new THREE.Color(colors[side][zone])])));
      if (buildColors && colors.coils) buildColors.coils = Object.fromEntries(Object.entries(colors.coils).map(([side, list]) => [side, list.map(hex => new THREE.Color(hex))]));
      queueFrame();
    },
    /**
     * Sleep Fit's configurator: which side is being changed (0 left, 1 right, null both), which zone,
     * and a zone that just changed ({ side, zone }) so it lifts out and settles back.
     */
    setConfig(next) { config = next; queueFrame(); },
    setCamera({ distance = 5.2, height = 0.52 } = {}) { cameraFrame = { distance, height }; resize(); }
  };
}
