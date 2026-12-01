/**
 * Product photos, the same on every product page (beds, sheets, pillows, protectors).
 *   One large photo you swipe. Under it, a strip of thumbnails with an arrow at each end; its edges
 *   fade out so it reads as a strip that goes on. Tapping a thumbnail or an arrow moves to that photo,
 *   and the strip always marks the photo you are on.
 *   The expand button (a corner of the photo, never over its middle) or a tap on the photo opens it
 *   full screen: the whole photo, uncropped, with arrows, a count, swipe, the arrow keys and Escape.
 * The markup comes from tools/page.mjs (galleryHtml). Photos can be hidden (a bed's other covers):
 * hidden ones are skipped everywhere, and refresh() starts again from the first one shown.
 * Every photo is square (Patrick 2026-12-01; the stage easing between heights was not working). A photo that
 * is far from square is shown whole, framed on a soft wash (.is-framed), so its subject is never cropped.
 */
const SCROLL_END = "onscrollend" in window;
const shown = list => [...list].filter(item => !item.hidden);
const biggest = img => {                 // the largest file in the photo's srcset, for full screen
  const options = (img.getAttribute("srcset") || "").split(",").map(part => part.trim().split(/\s+/)).filter(([url]) => url);
  options.sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]));
  return options.length ? options[0][0] : img.currentSrc || img.src;
};

export function setupGallery(gallery) {
  const track = gallery.querySelector(".gallery-track");
  const strip = gallery.querySelector(".gallery-thumbs");
  const count = gallery.querySelector(".gallery-count");
  const text = gallery.dataset;
  const slides = () => shown(track.children);
  const thumbs = () => shown(strip.children);

  const currentIndex = () => {
    const left = track.getBoundingClientRect().left;
    let best = 0, distance = Infinity;
    slides().forEach((slide, index) => { const gap = Math.abs(slide.getBoundingClientRect().left - left); if (gap < distance) { distance = gap; best = index; } });
    return best;
  };

  /* The stage takes the height of the photo you are on */
  function fit(index = currentIndex()) {
    const slide = slides()[index];
    if (!slide || !slide.offsetHeight) return;
    const pad = getComputedStyle(track);
    track.style.height = `${slide.offsetHeight + parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom)}px`;
  }
  const frame = img => {
    const ratio = img.naturalWidth / img.naturalHeight, framed = Boolean(ratio) && (ratio > 1.18 || ratio < 0.85);
    img.classList.toggle("is-framed", framed);
    img.parentElement.classList.toggle("is-framed", framed);
    if (framed) img.parentElement.style.setProperty("--fill", `url("${img.currentSrc || img.src}")`);
  };
  for (const img of track.querySelectorAll("img")) {
    if (img.complete) frame(img);
    else img.addEventListener("load", () => { frame(img); fit(); }, { once: true });
  }
  window.addEventListener("resize", () => fit(), { passive: true });

  function mark(index = currentIndex()) {
    fit(index);
    const total = slides().length;
    for (const hidden of strip.querySelectorAll("li[hidden] [aria-current]")) hidden.removeAttribute("aria-current");
    thumbs().forEach((thumb, each) => {
      const button = thumb.firstElementChild;
      if (each !== index) { button.removeAttribute("aria-current"); return; }
      button.setAttribute("aria-current", "true");
      // Keep the marked thumbnail in the middle of the strip, without moving the page
      strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2, behavior: "smooth" });
    });
    if (count) count.textContent = text.photoOf.replace("{n}", index + 1).replace("{total}", total);
    gallery.querySelector("[data-gallery='back']").disabled = index === 0;
    gallery.querySelector("[data-gallery='next']").disabled = index >= total - 1;
  }

  /* Where an arrow is heading. A glide takes a moment, so a second click counts from the photo the
     first one is going to, not from wherever the glide happens to be. Cleared once the strip is still. */
  let aim = null, aimTimer = 0;
  const heading = () => aim ?? currentIndex();
  const settle = (wait = 2000) => { clearTimeout(aimTimer); aimTimer = setTimeout(() => { aim = null; }, wait); };
  const forget = () => { aim = null; clearTimeout(aimTimer); };
  track.addEventListener("scrollend", forget);                          // the glide has landed
  ["pointerdown", "touchstart", "wheel"].forEach(type => track.addEventListener(type, forget, { passive: true }));   // a hand took over

  function goTo(index, smooth = true) {
    const list = slides(), to = Math.max(0, Math.min(list.length - 1, index)), slide = list[to];
    if (!slide) return;
    aim = smooth ? to : null;
    settle();
    track.scrollTo({ left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left - parseFloat(getComputedStyle(track).scrollPaddingLeft || 0), behavior: smooth ? "smooth" : "instant" });
  }

  let waiting = false;
  track.addEventListener("scroll", () => {
    if (aim !== null && !SCROLL_END) settle(250);            // browsers without "scrollend": still for a moment means landed
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; mark(); });
  }, { passive: true });

  gallery.addEventListener("click", event => {
    const thumb = event.target.closest("[data-photo]"), control = event.target.closest("[data-gallery]");
    if (thumb) goTo(thumbs().indexOf(thumb.parentElement));
    else if (control?.dataset.gallery === "expand") openViewer(currentIndex());
    else if (control) goTo(heading() + (control.dataset.gallery === "next" ? 1 : -1));
    else if (event.target.closest(".gallery-track img")) openViewer(currentIndex());
  });
  track.addEventListener("keydown", event => {
    if (event.key === "Enter") openViewer(currentIndex());
  });

  /* ---------- Full screen ---------- */
  let viewer = null;
  function buildViewer() {
    viewer = document.createElement("dialog");
    viewer.className = "viewer";
    viewer.setAttribute("aria-label", text.label || "");
    viewer.innerHTML = `
      <div class="viewer-bar"><p class="viewer-count num" aria-live="polite"></p>
        <button class="viewer-button viewer-close" type="button" data-viewer="close" aria-label="${text.close}">&times;</button></div>
      <ul class="viewer-track"></ul>
      <button class="viewer-button viewer-arrow viewer-back" type="button" data-viewer="back" aria-label="${text.back}">&larr;</button>
      <button class="viewer-button viewer-arrow viewer-next" type="button" data-viewer="next" aria-label="${text.next}">&rarr;</button>`;
    document.body.append(viewer);
    const vtrack = viewer.querySelector(".viewer-track");
    let lastIndex = 0;                              // remembered, because a closed dialog has no width to measure
    const vindex = () => (vtrack.clientWidth ? Math.round(vtrack.scrollLeft / vtrack.clientWidth) : lastIndex);
    let vaim = null, vaimTimer = 0;                 // the same aim as the strip's: fast key presses count from where the glide is going
    const vsettle = wait => { clearTimeout(vaimTimer); vaimTimer = setTimeout(() => { vaim = null; }, wait); };
    const vforget = () => { vaim = null; clearTimeout(vaimTimer); };
    vtrack.addEventListener("scrollend", vforget);
    ["pointerdown", "touchstart", "wheel"].forEach(type => vtrack.addEventListener(type, vforget, { passive: true }));
    const vheading = () => vaim ?? vindex();
    const vgo = index => {
      vaim = Math.max(0, Math.min(vtrack.children.length - 1, index));
      vsettle(2000);
      vtrack.scrollTo({ left: vaim * vtrack.clientWidth, behavior: "smooth" });
    };
    const vmark = () => {
      const index = lastIndex = vindex(), total = vtrack.children.length;
      viewer.querySelector(".viewer-count").textContent = text.photoOf.replace("{n}", index + 1).replace("{total}", total);
      viewer.querySelector("[data-viewer='back']").disabled = index === 0;
      viewer.querySelector("[data-viewer='next']").disabled = index >= total - 1;
    };
    vtrack.addEventListener("scroll", () => { if (vaim !== null && !SCROLL_END) vsettle(250); requestAnimationFrame(vmark); }, { passive: true });
    viewer.addEventListener("click", event => {
      const control = event.target.closest("[data-viewer]");
      if (control?.dataset.viewer === "close" || event.target === viewer) viewer.close();
      else if (control) vgo(vheading() + (control.dataset.viewer === "next" ? 1 : -1));
    });
    viewer.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") { event.preventDefault(); vgo(vheading() + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); vgo(vheading() - 1); }
    });
    viewer.addEventListener("close", () => {
      document.documentElement.classList.remove("viewer-open");
      goTo(vindex(), false);                       // the page's gallery lands on the photo you ended on
      gallery.querySelector("[data-gallery='expand']")?.focus({ preventScroll: true });
    });
    viewer.show = (index) => {
      vtrack.innerHTML = slides().map(slide => {
        const img = slide.querySelector("img");
        return `<li><img src="${biggest(img)}" alt="${img.alt.replace(/"/g, "&quot;")}" decoding="async"></li>`;
      }).join("");
      document.documentElement.classList.add("viewer-open");
      viewer.showModal();
      vtrack.scrollTo({ left: index * vtrack.clientWidth, behavior: "instant" });
      vmark();
    };
  }
  function openViewer(index) {
    if (!viewer) buildViewer();
    viewer.show(index);
  }

  mark(0);
  return {
    /** Start again from the first photo shown (after hiding or showing some). */
    refresh() { track.scrollTo({ left: 0, behavior: "instant" }); mark(0); }
  };
}
