/* Homepage "Already have a bed code?": six boxes like a one-time code. Each shows a faint sample character
   until you click in; typing moves to the next box, backspace goes back, pasting fills them all.
   Submitting sends the six characters to the code page (build/?code=XXXXXX). */
const CROCKFORD = /[^0-9A-HJKMNP-TV-Z]/g;   // the bed code's own alphabet (js/shared/bed-code.js)
const clean = text => text.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(CROCKFORD, "");

for (const form of document.querySelectorAll("[data-code-boxes]")) {
  const boxes = [...form.querySelectorAll(".code-box")], hidden = form.querySelector('input[type="hidden"]');
  const fill = (from, text) => {
    [...clean(text)].slice(0, boxes.length - from).forEach((char, offset) => { boxes[from + offset].value = char; });
    const next = boxes.find(box => !box.value) || boxes[boxes.length - 1];
    next.focus();
    form.classList.toggle("is-full", boxes.every(box => box.value));
  };
  boxes.forEach((box, index) => {
    box.addEventListener("input", () => { const text = box.value; box.value = ""; fill(index, text); });
    box.addEventListener("keydown", event => {
      if (event.key === "Backspace" && !box.value && index > 0) { boxes[index - 1].value = ""; boxes[index - 1].focus(); event.preventDefault(); }
      if (event.key === "ArrowLeft" && index > 0) boxes[index - 1].focus();
      if (event.key === "ArrowRight" && index < boxes.length - 1) boxes[index + 1].focus();
    });
    box.addEventListener("paste", event => { event.preventDefault(); fill(0, event.clipboardData.getData("text")); });
    box.addEventListener("focus", () => box.select());
  });
  form.addEventListener("submit", event => {
    const code = boxes.map(box => box.value).join("");
    if (code.length < boxes.length) { event.preventDefault(); (boxes.find(box => !box.value) || boxes[0]).focus(); form.classList.add("is-short"); return; }
    hidden.value = `${code.slice(0, 3)}-${code.slice(3)}`;
  });
}
