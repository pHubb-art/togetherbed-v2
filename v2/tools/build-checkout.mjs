/**
 * Writes checkout/index.html: one page, four short steps (contact, delivery, the store that builds an
 * in-store bed, payment), with the order summary beside them (below them on phones).
 * A design for now: js/checkout/main.js checks the fields, then says checkout isn't switched on.
 * No card details are asked for, and nothing is charged, sent or saved.
 * The store step only shows when the cart holds a bed that is built in store; the store gets name,
 * email and bed code only, and the phone number only with its own opt-in.
 * Copy: data/pages.json "checkoutPage". Stores: data/stores.json.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const pages = readData("pages"), beds = readData("beds"), text = pages.checkoutPage, { stores } = readData("stores"), toRoot = "../";
const { contact, delivery, store, payment } = text.steps;
const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

const field = (id, label, { type = "text", autocomplete = "", hint = "", required = true, inputmode = "", className = "" } = {}) => `<div class="field${className ? ` ${className}` : ""}">
            <label for="${id}">${escapeHtml(label)}</label>
            <input id="${id}" name="${id}" type="${type}"${autocomplete ? ` autocomplete="${autocomplete}"` : ""}${inputmode ? ` inputmode="${inputmode}"` : ""}${required ? " required" : ""}${hint ? ` aria-describedby="${id}-hint"` : ""}>
            ${hint ? `<span class="field-hint" id="${id}-hint">${escapeHtml(hint)}</span>` : ""}
          </div>`;

const step = (number, id, title, body, extra = "") => `<section class="co-step mold" id="step-${id}" aria-labelledby="step-${id}-h"${extra}>
        <h2 id="step-${id}-h"><span class="co-num num">${number}</span> ${headlineHtml(title)}</h2>
        ${body}
      </section>`;

const data = { text, lines: Object.fromEntries(pages.beds.map(bed => [bed.slug, beds.lines.find(line => line.id === bed.line)?.name ? bed.line : null])), names: Object.fromEntries(beds.lines.map(line => [line.id, line.name])), stores: stores.map(({ id, name, city, region, lines }) => ({ id, name, city, region, lines })) };

writePage("checkout/index.html", pageHtml({
  madeBy: "build-checkout.mjs", toRoot, current: "cart", styles: ["checkout"], bodyClass: "checkout-page",
  title: text.title, description: text.description,
  scripts: ["js/checkout/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}cart/">${escapeHtml(text.crumbCart)}</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <header class="co-intro wrap">
      <h1>${headlineHtml(text.headline)}</h1>
      <p class="lede">${escapeHtml(text.lede)}</p>
    </header>
    <p class="co-empty wrap" hidden>${escapeHtml(text.empty)} <a class="btn" href="${toRoot}shop/">${escapeHtml(text.emptyCta)}</a></p>
    <form class="co wrap" data-checkout novalidate>
      <div class="co-steps">
      ${step(1, "contact", contact.h, `<div class="co-fields">
          ${field("email", contact.email, { type: "email", autocomplete: "email", inputmode: "email", hint: contact.emailHint })}
          <label class="co-check"><input type="checkbox" name="news"> <span>${escapeHtml(contact.news)}</span></label>
        </div>`)}
      ${step(2, "delivery", delivery.h, `<div class="co-fields co-address">
          ${field("name", delivery.name, { autocomplete: "name", className: "is-wide" })}
          ${field("street", delivery.street, { autocomplete: "address-line1", className: "is-wide" })}
          ${field("apt", delivery.apt, { autocomplete: "address-line2", required: false, className: "is-wide" })}
          ${field("city", delivery.city, { autocomplete: "address-level2" })}
          <div class="field">
            <label for="state">${escapeHtml(delivery.state)}</label>
            <select id="state" name="state" autocomplete="address-level1" required><option value=""></option>${STATES.map(code => `<option>${code}</option>`).join("")}</select>
          </div>
          ${field("zip", delivery.zip, { autocomplete: "postal-code", inputmode: "numeric" })}
          ${field("phone", delivery.phone, { type: "tel", autocomplete: "tel", inputmode: "tel", required: false, hint: delivery.phoneHint })}
        </div>
        <fieldset class="co-options" data-bed-delivery hidden>
          <legend class="visually-hidden">${escapeHtml(delivery.h.replace(/\*/g, ""))}</legend>
          ${delivery.options.map(([id, label, body, cost], index) => `<label class="choice co-option"><input type="radio" name="delivery" value="${id}" data-cost="${cost}"${index === 0 ? " checked" : ""}>
            <span><strong>${escapeHtml(label)}</strong> <span class="num">${cost ? `+$${cost}` : ""}</span><small>${escapeHtml(body)}</small></span></label>`).join("\n          ")}
        </fieldset>
        <p class="co-note" data-items-delivery>${iconHtml("truck", { line: true })}${escapeHtml(delivery.itemsOnly)}</p>`)}
      ${step(3, "store", store.h, `<p class="co-store-body" data-store-body></p>
        <div class="co-fields">
          <div class="field is-wide">
            <label for="store">${escapeHtml(store.label)}</label>
            <select id="store" name="store" required><option value=""></option></select>
          </div>
          <label class="co-check"><input type="checkbox" name="phoneOk"> <span>${escapeHtml(store.phoneOk)}</span></label>
        </div>
        <p class="co-note">${iconHtml("in_store", { line: true })}${escapeHtml(store.shares)}</p>`, " hidden")}
      ${step(4, "payment", payment.h, `<fieldset class="co-pay">
          <legend class="visually-hidden">${escapeHtml(payment.h.replace(/\*/g, ""))}</legend>
          <div class="seg-row well" style="--seg-count:${payment.methods.length}">${payment.methods.map(([id, label], index) => `<label class="seg"><input type="radio" name="pay" value="${id}"${index === 0 ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("")}</div>
        </fieldset>
        <p class="co-note">${escapeHtml(payment.note)}</p>`)}
      </div>
      <aside class="co-summary mold" aria-labelledby="summary-h">
        <h2 id="summary-h">${escapeHtml(text.summary.h)}</h2>
        <ol class="co-lines" data-lines></ol>
        <dl class="co-totals" data-totals></dl>
        <button class="btn co-place" type="submit">${escapeHtml(text.place)}</button>
        <p class="co-status" role="status" data-status></p>
        <a class="co-edit" href="${toRoot}cart/">${escapeHtml(text.summary.edit)}</a>
      </aside>
    </form>
    <script type="application/json" id="checkout-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </main>`
}));
