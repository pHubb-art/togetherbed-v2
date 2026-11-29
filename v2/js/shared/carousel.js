/**
 * Adds Back and Next buttons to every carousel on screens with a mouse.
 * On phones people swipe, so the buttons stay hidden there.
 */
const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

for (const section of document.querySelectorAll(".carousel-section")) {
  const track = section.querySelector(".carousel");
  const buttons = section.querySelector(".carousel-buttons");
  if (!track || !buttons || !hasMouse) continue;

  const back = buttons.querySelector("[data-carousel='back']");
  const next = buttons.querySelector("[data-carousel='next']");
  const step = () => {
    const card = track.querySelector("li");
    return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || "0") : track.clientWidth;
  };
  const update = () => {
    back.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
  };

  back.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  track.addEventListener("scroll", update, { passive: true });
  buttons.hidden = false;
  update();
}
