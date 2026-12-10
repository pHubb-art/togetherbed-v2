/* Homepage "Already have a pattern?": three boxes of three characters with dashes between, the way the
   pattern is printed (NQ1-454-787). Each box shows its faint sample group until you click in; typing fills a
   box and moves on after three characters, backspace in an empty box goes back, and pasting a whole pattern
   fills all three. Submitting sends it to the pattern page (build/?code=XXX-XXX-XXX). */
const CROCKFORD = /[^0-9A-HJKMNP-TV-Z]/g;   // the pattern's own alphabet (js/shared/bed-code.js)
const clean = text => text.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(CROCKFORD, "");
const SIZE = 3;

for (const form of document.querySelectorAll("[data-code-boxes]")) {
  const boxes = [...form.querySelectorAll(".code-box")], hidden = form.querySelector('input[type="hidden"]');
  const full = () => boxes.every(box => box.value.length === SIZE);
  /* Spread characters from one box onward, three per box */
  const fill = (from, text) => {
    let chars = [...clean(text)];
    for (let index = from; index < boxes.length && chars.length; index++) {
      const room = index === from ? SIZE - boxes[index].value.length : SIZE;
      if (index > from) boxes[index].value = "";
      boxes[index].value += chars.splice(0, room).join("");
    }
    const next = boxes.find(box => box.value.length < SIZE) || boxes[boxes.length - 1];
    next.focus();
    form.classList.toggle("is-full", full());
    form.classList.remove("is-short");
  };
  boxes.forEach((box, index) => {
    box.addEventListener("input", () => {
      const typed = box.value;
      if (clean(typed).length <= SIZE && clean(typed) === typed) { if (typed.length === SIZE && index < boxes.length - 1) boxes[index + 1].focus(); form.classList.toggle("is-full", full()); return; }
      box.value = ""; fill(index, typed);
    });
    box.addEventListener("keydown", event => {
      if (event.key === "Backspace" && !box.value && index > 0) { const prev = boxes[index - 1]; prev.value = prev.value.slice(0, -1); prev.focus(); event.preventDefault(); }
      if (event.key === "ArrowLeft" && index > 0 && box.selectionStart === 0) boxes[index - 1].focus();
      if (event.key === "ArrowRight" && index < boxes.length - 1 && box.selectionStart === box.value.length) boxes[index + 1].focus();
      if (event.key === "-" ) { event.preventDefault(); if (index < boxes.length - 1) boxes[index + 1].focus(); }
    });
    box.addEventListener("paste", event => { event.preventDefault(); boxes.forEach(each => { each.value = ""; }); fill(0, event.clipboardData.getData("text")); });
    box.addEventListener("focus", () => box.select());
  });
  form.addEventListener("submit", event => {
    if (!full()) { event.preventDefault(); (boxes.find(box => box.value.length < SIZE) || boxes[0]).focus(); form.classList.add("is-short"); return; }
    hidden.value = boxes.map(box => box.value).join("-");
  });
}
