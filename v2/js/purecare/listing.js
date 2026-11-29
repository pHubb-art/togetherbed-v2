/**
 * Shop page filters: feel (chips), size and sort. Cards carry their facts as data attributes
 * (data-group, data-sizes, data-price, data-order), so this only hides, shows and reorders them.
 */
const form = document.querySelector("[data-filters]");
const grid = document.querySelector("[data-grid]");
const none = document.querySelector("[data-none]");
const count = form?.querySelector("[data-count-template]");

function apply() {
  const group = form.elements.group.value, size = form.elements.size.value, sort = form.elements.sort.value;
  const cards = [...grid.children];
  let shown = 0;
  for (const card of cards) {
    const match = (!group || card.dataset.group === group) && (!size || card.dataset.sizes.split("|").includes(size));
    card.hidden = !match;
    if (match) shown += 1;
  }
  const key = card => sort === "featured" ? Number(card.dataset.order) : Number(card.dataset.price) * (sort === "high" ? -1 : 1);
  cards.sort((a, b) => key(a) - key(b)).forEach(card => grid.append(card));
  count.textContent = count.dataset.countTemplate.replace("{n}", shown).replace("{total}", count.dataset.total);
  none.hidden = shown > 0;
}

if (form && grid) {
  form.addEventListener("change", apply);
  form.addEventListener("submit", event => event.preventDefault());
  /* The header's mega menu links here with ?feel=cool and the like. */
  /* Shop all takes ?dept=pillows the same way. */
  const asked = new URLSearchParams(location.search), feel = asked.get("feel") || asked.get("dept");
  const chip = feel && [...form.elements.group].find(radio => radio.value === feel);
  if (chip) { chip.checked = true; apply(); }
}
