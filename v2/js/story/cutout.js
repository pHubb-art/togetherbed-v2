/**
 * Cut-out clips: the person alone, with real transparency, in every browser (Safari included).
 * Each clip file is twice as tall as the picture: the colors on top, the cut-out mask below
 * (white = person). WebGL draws the colors through the mask onto a canvas in the clip-box,
 * so the scene's own ground and the glass show right up to the person's edge. No box, no seam.
 * Until the first frame is drawn the box shows the clip's first frame, a transparent webp.
 */
const VERTEX = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAGMENT = `precision mediump float; varying vec2 uv; uniform sampler2D clip; uniform float seam;
void main() {
  vec3 color = texture2D(clip, vec2(uv.x, min(uv.y * 0.5, seam))).rgb;
  float a = texture2D(clip, vec2(uv.x, max(0.5 + uv.y * 0.5, 1.0 - seam))).g;
  a = clamp((a - 0.04) / 0.92, 0.0, 1.0);          // drop the faint haze the model leaves around the edge
  gl_FragColor = vec4(color * a, a);
}`;

function setUp(canvas) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const where = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(where);
  gl.vertexAttribPointer(where, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  return { gl, seam: gl.getUniformLocation(program, "seam") };
}

/** Draw the clip's current frame if it changed (or the box changed size). Called once per animation frame.
 *  Returns true when a new picture was drawn, so anything that copies the canvas knows to copy again. */
export function drawCutout(entry) {
  const video = entry.video, canvas = entry.cutout;
  if (!canvas || !video || video.readyState < 2 || !video.videoHeight) return;
  if (entry.glFailed) return;
  if (!entry.gl) { entry.gl = setUp(canvas); if (!entry.gl) { entry.glFailed = true; return; } }
  const scale = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
  const sized = canvas.width !== width || canvas.height !== height;
  if (sized) { canvas.width = width; canvas.height = height; }
  if (!sized && entry.drawnAt === video.currentTime) return;
  entry.drawnAt = video.currentTime;
  const { gl, seam } = entry.gl;
  gl.viewport(0, 0, width, height);
  gl.uniform1f(seam, 0.5 - 1.5 / video.videoHeight);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); }
  catch { entry.glFailed = true; return; }
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (!entry.drawn) { entry.drawn = true; entry.box.classList.add("is-drawn"); }
  return true;
}
