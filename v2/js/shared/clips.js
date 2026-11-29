/**
 * Two small scroll effects:
 * 1. Clips (short silent videos) load and play only while they are on screen.
 * 2. Anything with class "reveal" rises into place the first time it scrolls into view.
 * People who ask for reduced motion see the poster image and no movement.
 */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clips = document.querySelectorAll("video.clip");
if (clips.length && !calm && "IntersectionObserver" in window) {
  const watchClips = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const clip = entry.target;
      if (entry.isIntersecting) clip.play().catch(() => {});   // a refused play just leaves the poster showing
      else clip.pause();
    }
  }, { threshold: 0.35 });
  clips.forEach(clip => watchClips.observe(clip));
}

const reveals = document.querySelectorAll(".reveal");
if (!("IntersectionObserver" in window) || calm) {
  reveals.forEach(element => element.classList.add("is-seen"));
} else {
  const watchReveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-seen");
      watchReveals.unobserve(entry.target);
    }
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  reveals.forEach(element => watchReveals.observe(element));
}
