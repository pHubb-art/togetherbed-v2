/**
 * Enter your pattern (build/index.html, written by tools/build-lookup.mjs).
 * Reads a pattern (or an older six-character code), turns it back into the bed (js/shared/bed-code.js)
 * and shows it: both sides in glass, a zone-by-zone table with each block's foam, the bed with its icon, top, size
 * and price, a QR code that opens the same bed, and Add to cart.
 * The address follows the code (?code=…), so a shared link or Back lands on the same bed.
 */
import { decodeBed, encodeBed } from "../shared/bed-code.js";
import { bedPrice } from "../shared/lineup.js";
import { modelTagHtml } from "../shared/model-tag.js";
import { patternQrSvg } from "../shared/pattern-qr.js";
import { bedArtHtml } from "../shared/bed-art.js";
import { addLine } from "../shared/cart-store.js";
import { siteUrl } from "../shared/paths.js";

const data = JSON.parse(document.getElementById("lookup-data").textContent);
const { text } = data, words = text.result, toRoot = "../";
const form = document.querySelector("[data-lookup]"), input = form.elements.code;
const status = document.getElementById("code-status"), result = document.getElementById("result");

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const headline = value => escape(value).replace(/\*(.+?)\*/g, "<strong>$1</strong>");
const money = dollars => "$" + Number(dollars).toLocaleString("en-US");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let shownBed = null;

function say(message, bad = false) {
  status.textContent = message;
  status.classList.toggle("is-bad", bad);
  input.setAttribute("aria-invalid", bad ? "true" : "false");
}

function render(bed, { animate = true } = {}) {
  const solo = bed.size === "X";
  const sides = solo ? [bed.sides[0]] : bed.sides;
  const line = data.lines.find(each => each.id === bed.line);
  const pattern = bed.version < 3 ? encodeBed({ sides, size: bed.size, line: bed.line, foams: bed.foams }) : bed.code;   // an older code: the same bed's pattern today
  const size = data.sizes.find(each => each.id === bed.size) || data.sizes[0];
  const price = bedPrice(bed.line, bed.foams, data.pricing, data.lines.find(each => each.id === 1).fromPrice, size);   // a mixed build is priced by its own foams
  const twin = !solo && same(bed.sides[0], bed.sides[1]) && same(bed.foams[0], bed.foams[1]);
  const names = solo ? [words.one] : words.sides;
  const table = (side, foams) => `<table class="lookup-zones">
          <thead><tr><td></td><th scope="col">${escape(words.comfort)}</th><th scope="col">${escape(words.support)}</th></tr></thead>
          <tbody>${words.zones.map((zone, index) => `<tr><th scope="row">${escape(zone)}</th><td>${escape(side.comfort[index])} <small>${escape(data.foams[foams[index]] || "")}</small></td><td>${escape(side.support[index])}</td></tr>`).join("")}</tbody>
        </table>`;
  const swapped = bed.foams.flat().some(foam => foam !== line.foam);
  shownBed = { bed, line, size, price, pattern };
  result.innerHTML = `<div class="lookup-stage mold">
        <div class="bed-art">${bedArtHtml({ sides: sides.map((side, index) => ({ ...side, foams: bed.foams[index] })), layers: 2, fresh: animate ? 0 : 2, baseNew: animate, names })}</div>
      </div>
      <div class="lookup-words">
        <p class="eyebrow num">${escape(fill(words.eyebrow, { code: pattern }))}</p>
        <h2 tabindex="-1">${headline(fill(words.headline, { line: line.name, size: size.label }))}</h2>
        <p class="lookup-model">${modelTagHtml(data.modelWords[line.id], line.id)}</p>
        ${bed.version < 3 ? `<p class="field-hint">${escape(fill(words.older, { code: pattern }))}</p>` : ""}
        <p>${escape(words.why[line.id])}${swapped ? ` ${escape(words.swapped)}` : ""}</p>
        <p class="lookup-facts"><span class="pill">${escape(data.tops[bed.top] || bed.top)}</span> <span class="pill">${escape(size.label)}</span> <strong class="num">${escape(fill(words.price, { price: money(price) }))}</strong></p>
        <div class="lookup-sides${twin || solo ? " is-one" : ""}">
          ${(twin || solo ? [sides[0]] : sides).map((side, index) => `<div><h3>${escape(twin ? words.same : names[index])}</h3>${table(side, bed.foams[index])}</div>`).join("")}
        </div>
        <div class="btn-row">
          <button class="btn" type="button" data-add>${escape(words.add)}</button>
          <a class="btn btn-quiet" href="${siteUrl("stores/")}">${escape(words.store)}</a>
          <button class="btn btn-quiet" type="button" data-save-pdf>${escape(words.save)}</button>
          <a class="btn btn-quiet" href="${siteUrl(`beds/${line.slug}/`)}">${escape(fill(words.see, { line: line.name }))}</a>
        </div>
        <figure class="lookup-qr"><span class="lookup-qr-art" data-qr></span><figcaption><strong class="num">${escape(pattern)}</strong><span>${escape(words.qr)}</span></figcaption></figure>
        <p class="field-hint">${escape(words.staff)}</p>
        <button class="btn btn-quiet lookup-again" type="button" data-again>${escape(words.another)}</button>
      </div>`;
  result.hidden = false;
  const holder = result.querySelector("[data-qr]");
  patternQrSvg(pattern, { toRoot, label: `${words.qr}: ${pattern}` }).then(svg => { if (holder.isConnected) holder.innerHTML = svg; }).catch(() => holder.closest("figure")?.remove());
}

/**
 * The same build sheet Sleep Fit saves, from the pattern alone: no names, the sides are "Left side" and "Right side".
 * Made on this device with the browser's own "Save as PDF". Nothing is sent.
 */
async function savePdf(button) {
  if (!shownBed) return;
  const { bed, pattern } = shownBed, solo = bed.size === "X", sides = solo ? [bed.sides[0], bed.sides[0]] : bed.sides;
  const foams = index => bed.foams[solo ? 0 : index];
  button.disabled = true;
  try {
    const [{ printSheet }, copy] = await Promise.all([import("../shared/fit-sheet.js"), fetch(siteUrl("data/copy.json")).then(reply => reply.json())]);
    await printSheet({ names: solo ? [words.one] : words.sides, anonymous: true, solo, model: bed.line, top: bed.top, size: bed.size, code: pattern, store: null,
      sides: sides.map((side, index) => ({ support: side.support, comfort: side.comfort, foams: foams(index) })) },
      { toRoot, words: copy.fit.sheet, qr: code => patternQrSvg(code, { toRoot }) });
  } catch (error) { window.print(); }
  button.disabled = false;
}

function look(typed, { push = true, animate = true } = {}) {
  if (!typed.trim()) { say(text.emptyInput, true); input.focus(); return; }
  const bed = decodeBed(typed);
  if (!bed) { say(text.bad, true); result.hidden = true; input.focus(); return; }
  input.value = bed.code;
  say("");
  render(bed, { animate });
  if (push && new URLSearchParams(location.search).get("code") !== bed.code) history.pushState({ code: bed.code }, "", `?code=${bed.code}`);
  result.querySelector("h2").focus({ preventScroll: true });
  result.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

form.addEventListener("submit", event => { event.preventDefault(); look(input.value); });
input.addEventListener("input", () => { if (status.classList.contains("is-bad")) say(""); });

result.addEventListener("click", event => {
  const save = event.target.closest("[data-save-pdf]");
  if (save) return void savePdf(save);
  if (event.target.closest("[data-again]")) {
    result.hidden = true; input.value = ""; say("");
    history.pushState({}, "", location.pathname);
    scrollTo({ top: 0, behavior: "smooth" }); input.focus({ preventScroll: true });
    return;
  }
  if (!event.target.closest("[data-add]") || !shownBed) return;
  const { bed, line, size, price, pattern } = shownBed;
  addLine({
    key: `bed|${pattern}`, kind: "bed", code: pattern, where: line.where,
    name: fill(data.cart.name, { name: line.name, code: data.codes[line.id] }),
    option: fill(data.cart.option, { size: size.label, top: data.tops[bed.top] || bed.top }),
    price, url: `beds/${line.slug}/`
  });
  let toast = document.querySelector(".toast");
  if (!toast) { toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
  toast.innerHTML = `${escape(words.added)} <a href="${siteUrl("cart/")}">${escape(words.seeCart)}</a>`;
  toast.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
});

function fromAddress() {
  const code = new URLSearchParams(location.search).get("code");
  if (code) { input.value = code; look(code, { push: false }); }
  else { result.hidden = true; input.value = ""; say(""); }
}
addEventListener("popstate", fromAddress);
fromAddress();
