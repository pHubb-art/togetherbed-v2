/**
 * The glass blocks in real 3D (Patrick's Blender blocks, 2026-12-10), drawn with three.js.
 *
 * One small file, models/glass-blocks.json (35 KB zipped; made from models/glass-blocks.glb), holds one of each piece: a coil block, a comfort block,
 * the one-piece top and the base, each with its origin at its own bottom centre and no color of its own. This
 * module places as many copies as a build needs and colors each one from the approved tints (js/shared/lineup.js),
 * so any build, any size, any foam in any zone comes from the same file. Nothing is baked: changing a zone is
 * a color change and a little drop, never a new download.
 *
 * Plain see-through glass (alpha), no refraction: refraction costs a second render pass, which phones and
 * Safari pay for in battery and frame rate. A frame is drawn only while something moves.
 *
 * The pages never call this directly: js/shared/block-bed.js (the builders) and js/shared/cube-3d.js (one side,
 * on the homepage and the presets page) describe their pieces and this draws them. When WebGL or three.js is
 * not there, nothing changes: the HTML cubes stay on screen.
 *
 * Units are inches. x runs across the bed (side one on the left), y up, z head (back, negative) to foot (front).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL = new URL("../../models/glass-blocks.json", import.meta.url);
const METERS = 1;   // the shapes arrive in inches already (tools/build-glass-blocks.py)
const NATIVE = { coil: [30, 7.67, 26.67], comfort: [30, 3.83, 26.67], top: [60, 1, 80], base: [60, 1, 80] };
const ORDER = { base: 0, coil: 1, comfort: 2, top: 3 };
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = t => 1 - Math.pow(1 - t, 3);
const back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);   // a small overshoot, like the CSS drop

let shapes = null;
/** The four shapes, loaded once per page and shared by every bed on it. */
function loadShapes() {
  if (!shapes) shapes = fetch(MODEL).then(answer => { if (!answer.ok) throw new Error("no glass blocks"); return answer.json(); }).then(file => {
    const found = {};
    for (const kind of Object.keys(NATIVE)) {
      const piece = file[kind], geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(piece.position, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(piece.normal, 3));
      if (piece.uv) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(piece.uv, 2));
      geometry.setIndex(piece.index);
      found[kind] = geometry;
    }
    wrapSides(found.coil);
    return found;
  });
  return shapes;
}

/**
 * Give a block the texture coordinates its etching needs: u runs around the four sides (one tile every 9 inches),
 * v runs bottom to top. Top and bottom faces land on the texture's clear edge rows, so they stay plain.
 */
function wrapSides(geometry) {
  const at = geometry.attributes.position, normal = geometry.attributes.normal, uv = new Float32Array(at.count * 2);
  geometry.computeBoundingBox();
  const low = geometry.boundingBox.min.y, tall = geometry.boundingBox.max.y - low;
  for (let i = 0; i < at.count; i++) {
    const along = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i)) ? at.getZ(i) : at.getX(i);
    uv[i * 2] = along * METERS / 9;
    uv[i * 2 + 1] = Math.abs(normal.getY(i)) > 0.6 ? (normal.getY(i) > 0 ? 1 : 0) : (at.getY(i) - low) / tall;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

export function webglWorks() {
  try { const c = document.createElement("canvas"); return Boolean(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

/* The lightning lines across the top, the same drawing as the CSS top (fit.css .has-etched-top), side to side. */
const BOLT = "M3.75 9.3l12.75 6.7 2.25 -5.3 13.5 8.0 2.25 -5.3 13.5 8.0 2.25 -4.0 6 4.0 M3 20.0l12 6.7 2.25 -5.3 13.5 8.0 2.25 -5.3 13.5 8.0 2.25 -4.0 6 4.0 M3.75 30.7l11.25 5.3 2.25 -5.3 13.5 6.7 2.25 -5.3 13.5 6.7 2.25 -4.0 6 2.7";
let etchTexture = null;
function etched() {
  if (etchTexture) return etchTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 480; canvas.height = 640;
  const g = canvas.getContext("2d");
  g.fillStyle = "#000000"; g.fillRect(0, 0, 480, 640);   // an emissive map: black adds nothing, the lines glow white
  g.scale(8, 8);
  const path = new Path2D(BOLT);
  g.lineWidth = 0.9; g.lineJoin = g.lineCap = "round";
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.stroke(path);
  g.save(); g.translate(0, 80); g.scale(1, -1); g.stroke(path); g.restore();
  etchTexture = new THREE.CanvasTexture(canvas);
  etchTexture.colorSpace = THREE.SRGBColorSpace;
  etchTexture.anisotropy = 4;
  return etchTexture;
}

/* The butterfly coils etched into a coil block's sides: flat ellipses leaning toward each other, like the CSS etch. */
let coilTexture = null;
function coilEtch() {
  if (coilTexture) return coilTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const g = canvas.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(58,31,44,0.3)"; g.lineWidth = 3;
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    g.beginPath();
    g.ellipse(64 + col * 128, 84 + row * 88, 46, 19, (col % 2 ? -1 : 1) * 0.42, 0, Math.PI * 2);
    g.stroke();
  }
  coilTexture = new THREE.CanvasTexture(canvas);
  coilTexture.colorSpace = THREE.SRGBColorSpace;
  coilTexture.wrapS = THREE.RepeatWrapping;   // around the block; top and bottom rows are clear, so v clamps to plain
  coilTexture.anisotropy = 4;
  return coilTexture;
}

/* The top's own pattern (Patrick's cover art, taken from his Blender file, 2026-12-10): "performance" is the art
   in its own blue; "tint" is the same art in light gray, which takes whatever color the top has, for the tops
   whose own art has not arrived yet. Loaded only when a top asks for it. */
const ART = { performance: true, tint: true };
const ART_FILE = new URL("../../img/top-pattern-performance.webp", import.meta.url);
const art = {};
function topArt(name, done) {
  if (art[name]) return art[name];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const texture = art[name] = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  const image = new Image();
  image.onload = () => {
    const g = canvas.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 1024);
    g.drawImage(image, 0, 0, 1024, 1024);
    if (name === "tint") {   // light gray, by hand (canvas filters are not in every Safari)
      const pixels = g.getImageData(0, 0, 1024, 1024), d = pixels.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.min(255, 110 + (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.72); d[i] = d[i + 1] = d[i + 2] = v; }
      g.putImageData(pixels, 0, 0);
    }
    texture.needsUpdate = true;
    done();
  };
  image.src = ART_FILE.href;
  return texture;
}

/* The diamond stitch of the quilted wool top. */
let quiltTexture = null;
function quilt() {
  if (quiltTexture) return quiltTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(150,120,80,0.45)"; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 128); g.moveTo(128, 0); g.lineTo(0, 128); g.stroke();
  quiltTexture = new THREE.CanvasTexture(canvas);
  quiltTexture.colorSpace = THREE.SRGBColorSpace;
  quiltTexture.wrapS = quiltTexture.wrapT = THREE.RepeatWrapping;
  quiltTexture.repeat.set(9, 12);
  quiltTexture.anisotropy = 4;
  return quiltTexture;
}

/**
 * Make a 3D glass scene inside `holder` (a positioned element). Returns null when WebGL is missing.
 * @param options { yaw, pitch: view angles in degrees (yaw turns the bed, pitch looks down), fov, pad: framing room
 *   (smaller = closer), shift: how far up the camera looks (moves the build down in its frame), onLost: called if
 *   the browser takes WebGL away, just before the canvas is removed }
 * @returns { ready: Promise, set(pieces, view?), resize(), destroy() }
 *
 * A piece: { key, kind: base|coil|comfort|top, x, z, y (where its bottom rests), w, h, d (its size),
 *   color, alpha, in (there or not), ghost (not there yet but shown as clear glass in its place),
 *   wait (ms before it moves), from: [dx, dy, dz, turn degrees] where it flies in from (default: from above),
 *   lift (inches it hovers above its rest), etch: true for the lightning lines on a top, quilt: true for the
 *   diamond stitch of the quilted top, art: "performance" or "tint" for the top's printed pattern.
 *   A coil block always carries its butterfly etch. }
 */
export function createGlassScene(holder, options = {}) {
  if (!webglWorks()) return null;
  const canvas = document.createElement("canvas");
  canvas.className = "glass3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  holder.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); }
  catch { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf3e8df, 0.6));
  const camera = new THREE.PerspectiveCamera(options.fov || 22, 1, 1, 4000);
  const view = { yaw: options.yaw ?? 38, pitch: options.pitch ?? 30, pad: options.pad ?? 0.9, shift: options.shift ?? 0, zoom: 1 };
  const shown = { cx: 0, cy: 0, cz: 0, radius: 60 }, wanted = { ...shown };
  const pieces = new Map();
  let geo = null, frame = 0, dead = false, framed = false, latest = [];

  function material(kind) {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: kind === "top" ? 0.45 : 0.22, metalness: 0, clearcoat: kind === "top" ? 0.2 : 0.6, clearcoatRoughness: 0.2,
      transparent: true, opacity: 0, depthWrite: false, side: THREE.FrontSide, envMapIntensity: 0.7, emissiveIntensity: 0.22
    });
  }

  function place(p, now) {
    let item = pieces.get(p.key);
    if (!item) {
      const mesh = new THREE.Mesh(geo[p.kind], material(p.kind));
      mesh.renderOrder = ORDER[p.kind] * 10;
      scene.add(mesh);
      item = { mesh, kind: p.kind, inNow: false, t0: 0, a: { y: 0, o: 0, fx: 0, fz: 0, r: 0 }, b: null, color: new THREE.Color() };
      pieces.set(p.key, item);
    }
    const native = NATIVE[p.kind];
    // the file is in meters, the page in inches: stretch the one shape to this piece's size
    item.mesh.scale.set(p.w / native[0] * METERS, p.h / native[1] * METERS, p.d / native[2] * METERS);
    item.mesh.position.x = p.x; item.mesh.position.z = p.z;
    item.color.set(p.color || "#ffffff");
    item.mesh.material.color.copy(item.color);
    if (p.etch) item.mesh.material.emissive.set(0xffffff); else item.mesh.material.emissive.copy(item.color);   // a little of its own color, so a tint stays the approved tint in shadow
    const mat = item.mesh.material;
    if (p.etch && !mat.emissiveMap) { mat.emissiveMap = etched(); mat.emissiveIntensity = 0.85; mat.needsUpdate = true; }
    if (!p.etch && mat.emissiveMap) { mat.emissiveMap = null; mat.emissiveIntensity = 0.22; mat.needsUpdate = true; }
    const pattern = p.kind === "coil" ? coilEtch() : p.quilt ? quilt() : ART[p.art] ? topArt(p.art, request) : null;
    if (p.art === "performance") mat.color.set(0xffffff);   // the art carries its own color
    if (mat.map !== pattern) { mat.map = pattern; mat.needsUpdate = true; }
    // where it should be
    const there = p.in || p.ghost;
    const from = p.from || [0, 26, 0, 0];
    const target = there
      ? { y: p.y + (p.lift || 0), o: p.in ? p.alpha ?? 0.6 : 0.16, fx: 0, fz: 0, r: 0 }
      : { y: p.y + from[1], o: 0, fx: from[0], fz: from[2], r: from[3] };
    const current = item.b ? mix(item, now) : { ...target, y: p.y + from[1], o: 0, fx: from[0], fz: from[2], r: from[3] };
    const changed = !item.b || ["y", "o", "fx", "fz", "r"].some(k => Math.abs(item.b[k] - target[k]) > 0.001);
    if (changed) {
      item.a = current; item.b = target;
      item.t0 = now + (there && !item.inNow ? p.wait || 0 : 0);
      item.dur = there && !item.inNow ? 850 : 650;
      item.drop = there && !item.inNow;
    }
    item.inNow = there;
    item.px = p.x; item.pz = p.z; item.rest = p.y + (p.lift || 0);
    item.seen = true;
  }

  function mix(item, now) {
    const t = still() ? 1 : Math.min(1, Math.max(0, (now - item.t0) / item.dur));
    const k = item.drop ? back(t) : ease(t), ko = ease(Math.min(1, t * 1.6));
    const out = {};
    for (const key of ["y", "fx", "fz", "r"]) out[key] = item.a[key] + (item.b[key] - item.a[key]) * k;
    out.o = item.a.o + (item.b.o - item.a.o) * ko;
    out.t = t;
    return out;
  }

  function frameBed() {
    // Frame the whole build at rest, pieces not there yet included, so the camera never jumps as blocks arrive.
    const box = new THREE.Box3();
    for (const item of pieces.values()) {
      if (!item.b || !item.seen) continue;
      const m = item.mesh, n = NATIVE[item.kind];
      const half = new THREE.Vector3(n[0] * m.scale.x / METERS / 2, 0, n[2] * m.scale.z / METERS / 2);
      box.expandByPoint(new THREE.Vector3(item.px - half.x, item.rest, item.pz - half.z));
      box.expandByPoint(new THREE.Vector3(item.px + half.x, item.rest + n[1] * m.scale.y / METERS, item.pz + half.z));
    }
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    Object.assign(wanted, { cx: sphere.center.x, cy: sphere.center.y, cz: sphere.center.z, radius: sphere.radius });
    if (!framed || still()) { Object.assign(shown, wanted); framed = true; }
  }

  function draw() {
    frame = 0;
    if (dead) return;
    const now = performance.now();
    let moving = false;
    for (const item of pieces.values()) {
      if (!item.b) continue;
      const s = mix(item, now);
      if (s.t < 1 || now < item.t0) moving = true;
      item.mesh.position.set(item.px + s.fx, s.y, item.pz + s.fz);
      item.mesh.rotation.y = THREE.MathUtils.degToRad(s.r);
      item.mesh.material.opacity = s.o;
      item.mesh.visible = s.o > 0.004;
    }
    for (const k of ["cx", "cy", "cz", "radius"]) {
      const d = wanted[k] - shown[k];
      if (Math.abs(d) > 0.01) { shown[k] += d * 0.12; moving = true; } else shown[k] = wanted[k];
    }
    const yaw = THREE.MathUtils.degToRad(view.yaw), pitch = THREE.MathUtils.degToRad(view.pitch);
    const aspect = camera.aspect, fov = THREE.MathUtils.degToRad(camera.fov);
    const fit = Math.max(shown.radius / Math.sin(fov / 2), shown.radius / Math.sin(Math.atan(Math.tan(fov / 2) * aspect)));
    const distance = fit * view.pad / view.zoom;
    camera.position.set(shown.cx + Math.sin(yaw) * Math.cos(pitch) * distance, shown.cy + Math.sin(pitch) * distance, shown.cz + Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(shown.cx, shown.cy + shown.radius * view.shift, shown.cz);
    renderer.render(scene, camera);
    if (moving) request();
  }
  const request = () => { if (!frame && !dead) frame = requestAnimationFrame(draw); };

  function resize() {
    const w = holder.clientWidth || 1, h = holder.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  }
  // If the browser takes the WebGL context away (memory pressure on phones), hand the stage back to the HTML cubes.
  canvas.addEventListener("webglcontextlost", () => { options.onLost?.(); destroy(); });
  const observer = new ResizeObserver(resize);
  observer.observe(holder);

  const ready = loadShapes().then(found => {
    geo = found;
    resize();
    set(latest);
    return true;
  });

  /** Describe the build: pieces not listed fade away. view: { yaw, pitch, shift, zoom } to turn or move the camera. */
  function set(list, nextView) {
    latest = list;
    if (nextView) Object.assign(view, nextView);
    if (!geo) return;
    const now = performance.now();
    for (const item of pieces.values()) item.seen = false;
    for (const p of list) place(p, now);
    for (const [key, item] of pieces) if (!item.seen && item.b && item.b.o !== 0) {
      item.a = mix(item, now); item.b = { ...item.a, o: 0 }; item.t0 = now; item.dur = 400; item.drop = false;
    }
    frameBed();
    request();
  }

  function destroy() {
    if (dead) return;
    dead = true; observer.disconnect(); cancelAnimationFrame(frame);
    for (const item of pieces.values()) item.mesh.material.dispose();
    renderer.dispose(); canvas.remove();
  }
  return { ready, set, resize, destroy, canvas };
}
