/**
 * The camera for the fitting's photo step: one full-length photo, taken here or chosen from the device.
 *
 *   ask       Our own approval screen first: why we ask, how to line up, and that the photo stays on this
 *             device. Only "Turn on the camera" makes the browser ask for the camera.
 *   live      The camera, with guides drawn over it (a frame, a line for the top of the head, a line for the
 *             feet, a center line and an outline to stand in) so every photo has the same perspective.
 *             Switch between the back and front camera; a 5 second timer for when nobody holds the device.
 *   review    The photo just taken: use it or retake it.
 *   blocked   No camera, or the answer was no: say so, and offer "Choose a photo instead".
 *
 * Nothing leaves the device. The picture is drawn to a canvas in this page and handed back as a Blob; the
 * camera is switched off as soon as this closes.
 *
 * @param words  data/copy.json fit.v2.camera
 * @param onPhoto(blob)  called once with the photo to use
 */
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const TIMER_SECONDS = 5;
/** The photo and the guides share one shape (3 wide, 4 tall), so what lines up on screen lines up in the photo. */
const SHAPE = { width: 900, height: 1200 };

const guides = words => `
  <svg class="cam-guides" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
    <path class="cam-frame" d="M22 60V34a12 12 0 0 1 12-12h26M240 22h26a12 12 0 0 1 12 12v26M278 340v26a12 12 0 0 1-12 12h-26M60 378H34a12 12 0 0 1-12-12v-26"/>
    <line class="cam-line" x1="40" y1="52" x2="260" y2="52"/>
    <line class="cam-line" x1="40" y1="352" x2="260" y2="352"/>
    <line class="cam-center" x1="150" y1="40" x2="150" y2="364"/>
    <path class="cam-body" d="M150 54c-13 0-22 10-22 23s9 23 22 23 22-10 22-23-9-23-22-23ZM118 112c-10 0-18 8-19 18l-9 84c-1 6 3 11 8 11s9-4 10-9l6-52v50l-6 122c0 8 5 14 13 14s12-5 13-13l8-104h16l8 104c1 8 5 13 13 13s13-6 13-14l-6-122v-50l6 52c1 5 5 9 10 9s9-5 8-11l-9-84c-1-10-9-18-19-18Z"/>
  </svg>
  <span class="cam-label is-head">${escapeHtml(words.head)}</span>
  <span class="cam-label is-feet">${escapeHtml(words.feet)}</span>`;

const shell = words => `
  <div class="cam-shell">
    <button class="cam-close" type="button" data-cam-close aria-label="${escapeHtml(words.close)}">&times;</button>

    <section class="cam-step cam-ask" data-cam="ask">
      <div class="cam-ask-art"><div class="cam-view is-sample">${guides(words)}</div></div>
      <div class="cam-ask-text">
        <h2 id="cam-heading">${escapeHtml(words.headline)}</h2>
        <p>${escapeHtml(words.why)}</p>
        <ol class="cam-how">${words.how.map(line => `<li>${escapeHtml(line)}</li>`).join("")}</ol>
        <p class="cam-private"><strong>${escapeHtml(words.privateTitle)}</strong> ${escapeHtml(words.private)}</p>
        <div class="cam-buttons">
          <button class="btn" type="button" data-cam-allow>${escapeHtml(words.allow)}</button>
          <label class="btn btn-quiet">${escapeHtml(words.choose)}<input type="file" accept="image/*" data-cam-file hidden></label>
        </div>
        <p class="field-hint">${escapeHtml(words.allowHint)}</p>
      </div>
    </section>

    <section class="cam-step cam-live" data-cam="live" hidden>
      <div class="cam-view"><video playsinline muted autoplay></video>${guides(words)}<strong class="cam-count" data-cam-count hidden></strong></div>
      <p class="cam-tip">${escapeHtml(words.tip)}</p>
      <div class="cam-controls">
        <button class="btn btn-quiet btn-small" type="button" data-cam-flip>${escapeHtml(words.flip)}</button>
        <button class="cam-shutter" type="button" data-cam-shoot aria-label="${escapeHtml(words.shoot)}"><i></i></button>
        <button class="btn btn-quiet btn-small" type="button" data-cam-timer aria-pressed="false">${escapeHtml(words.timer)}</button>
      </div>
    </section>

    <section class="cam-step cam-review" data-cam="review" hidden>
      <div class="cam-view"><img alt="${escapeHtml(words.reviewAlt)}" data-cam-shot>${guides(words)}</div>
      <p class="cam-tip">${escapeHtml(words.check)}</p>
      <div class="cam-controls">
        <button class="btn btn-quiet" type="button" data-cam-retake>${escapeHtml(words.retake)}</button>
        <button class="btn" type="button" data-cam-use>${escapeHtml(words.use)}</button>
      </div>
    </section>

    <section class="cam-step cam-blocked" data-cam="blocked" hidden>
      <h2>${escapeHtml(words.blockedTitle)}</h2>
      <p data-cam-why></p>
      <div class="cam-buttons">
        <label class="btn">${escapeHtml(words.choose)}<input type="file" accept="image/*" data-cam-file hidden></label>
        <button class="btn btn-quiet" type="button" data-cam-close>${escapeHtml(words.back)}</button>
      </div>
    </section>
  </div>`;

export function openCamera({ words, onPhoto }) {
  const dialog = document.createElement("dialog");
  dialog.className = "fit-camera";
  dialog.setAttribute("aria-labelledby", "cam-heading");
  dialog.innerHTML = shell(words);
  document.body.append(dialog);
  const find = name => dialog.querySelector(name), video = find("video"), count = find("[data-cam-count]");
  let stream = null, facing = "environment", timerOn = false, ticking = null, shot = null, shotUrl = "";

  const show = step => { for (const part of dialog.querySelectorAll("[data-cam]")) part.hidden = part.dataset.cam !== step; };
  const stop = () => { stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; clearInterval(ticking); ticking = null; count.hidden = true; };
  const close = () => { stop(); if (shotUrl) URL.revokeObjectURL(shotUrl); dialog.close(); dialog.remove(); };
  const hand = blob => { close(); onPhoto(blob); };

  async function start() {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) { find("[data-cam-why]").textContent = words.noCamera; return show("blocked"); }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    } catch (error) {
      find("[data-cam-why]").textContent = error?.name === "NotAllowedError" ? words.denied : words.noCamera;
      return show("blocked");
    }
    video.srcObject = stream;
    video.classList.toggle("is-mirror", facing === "user");
    show("live");
    find("[data-cam-shoot]").focus({ preventScroll: true });
  }

  /** Draw the same 3 by 4 window the guides sit on, cut from the middle of the camera's picture. */
  function capture() {
    const canvas = document.createElement("canvas"), wide = video.videoWidth, tall = video.videoHeight;
    if (!wide || !tall) return;
    canvas.width = SHAPE.width; canvas.height = SHAPE.height;
    const scale = Math.max(SHAPE.width / wide, SHAPE.height / tall), cutWide = SHAPE.width / scale, cutTall = SHAPE.height / scale;
    canvas.getContext("2d").drawImage(video, (wide - cutWide) / 2, (tall - cutTall) / 2, cutWide, cutTall, 0, 0, SHAPE.width, SHAPE.height);
    canvas.toBlob(blob => {
      if (!blob) return;
      shot = blob;
      if (shotUrl) URL.revokeObjectURL(shotUrl);
      shotUrl = URL.createObjectURL(blob);
      find("[data-cam-shot]").src = shotUrl;
      stop();
      show("review");
      find("[data-cam-use]").focus({ preventScroll: true });
    }, "image/jpeg", 0.9);
  }

  function shoot() {
    if (ticking) return;
    if (!timerOn) return capture();
    let left = TIMER_SECONDS;
    count.hidden = false; count.textContent = left;
    ticking = setInterval(() => {
      left -= 1; count.textContent = left;
      if (left > 0) return;
      clearInterval(ticking); ticking = null; count.hidden = true;
      capture();
    }, 1000);
  }

  dialog.addEventListener("click", event => {
    const on = name => event.target.closest(name);
    if (on("[data-cam-close]")) close();
    else if (on("[data-cam-allow]") || on("[data-cam-retake]")) start();
    else if (on("[data-cam-flip]")) { facing = facing === "user" ? "environment" : "user"; start(); }
    else if (on("[data-cam-timer]")) { timerOn = !timerOn; on("[data-cam-timer]").setAttribute("aria-pressed", String(timerOn)); }
    else if (on("[data-cam-shoot]")) shoot();
    else if (on("[data-cam-use]") && shot) hand(shot);
  });
  dialog.addEventListener("change", event => { const file = event.target.matches("[data-cam-file]") && event.target.files?.[0]; if (file) hand(file); });
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.showModal();
  return { close };
}
