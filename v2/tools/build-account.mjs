/**
 * Writes account/index.html: the sign-in screen, and the customer's own account behind it. A design for now.
 *
 *   Sign in      Two clear choices: "Sign in as a customer" and "Sign in as an associate". No passwords:
 *                a sign-in link by email. In this preview no email is sent, so each side shows
 *                "check your inbox" and a button straight in.
 *   A customer   lands on their account, on this same page: their fitting, their beds (each with its
 *                pattern), their details and their orders.
 *   An associate lands on the store desk (associate/), with their work email on their profile.
 *
 * Nothing is sent or stored on a server. A customer's name and email stay in this browser tab
 * (js/shared/storage.js) and go on sign-out. A link can open one side directly: account/?who=staff.
 * Words: data/pages.json "accountPage". Behavior: js/account/main.js. Styles: css/pages/account.css.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const text = readData("pages").accountPage, portal = text.portal, toRoot = "../";

const field = (id, label, { type = "text", hint = "", autocomplete = "off", extra = "" } = {}) => `<div class="field">
            <label for="${id}">${escapeHtml(label)}</label>
            <input class="well" id="${id}" name="${id}" type="${type}" autocomplete="${autocomplete}"${type === "email" ? ' inputmode="email"' : ' autocapitalize="words" maxlength="30"'}${extra}>
            ${hint ? `<span class="field-hint">${escapeHtml(hint)}</span>` : ""}
          </div>`;

const who = Object.entries(text.who).map(([id, each], index) => `<label class="account-who mold sq"><input type="radio" name="who" value="${id}"${index === 0 ? " checked" : ""}>
          ${iconHtml(id === "staff" ? "store" : "account")}<strong>${escapeHtml(each.title)}</strong><span>${escapeHtml(each.body)}</span></label>`).join("\n        ");

const panel = ([id, words], index) => `<div class="account-panel" data-who="${id}"${index === 0 ? "" : " hidden"}>
          ${words.nameLabel ? field(`name-${id}`, words.nameLabel, { autocomplete: "given-name" }) : ""}
          ${field(`email-${id}`, words.emailLabel, { type: "email", hint: words.emailHint, autocomplete: "email" })}
          <button class="btn" type="submit">${iconHtml("email", { line: true })}${escapeHtml(words.button)}</button>
          <div class="account-sent" data-sent hidden>
            <p><strong>${escapeHtml(words.sent)}</strong></p>
            <p>${escapeHtml(words.preview)}</p>
            <button class="btn" type="button" data-open="${id}">${iconHtml(id === "staff" ? "store" : "account", { line: true })}${escapeHtml(words.open)}</button>
          </div>
          <ul class="account-keeps">${words.keeps.map(([icon, line]) => `<li>${iconHtml(icon)}<span>${escapeHtml(line)}</span></li>`).join("")}</ul>
        </div>`;

const card = (name, title, body) => `<section class="portal-card mold sq" data-card="${name}" aria-labelledby="portal-${name}"><h2 id="portal-${name}">${escapeHtml(title)}</h2>${body}</section>`;
const details = portal.details;

writePage("account/index.html", pageHtml({
  madeBy: "build-account.mjs", toRoot, current: "account", styles: ["account"], bodyClass: "account-page",
  title: text.title, description: text.description,
  scripts: ["js/account/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">Home</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <div data-view="out">
      <section class="account wrap" aria-labelledby="account-heading">
        <div class="account-intro">
          <h1 id="account-heading">${headlineHtml(text.headline)}</h1>
          <p class="lede">${escapeHtml(text.lede)}</p>
        </div>
        <form class="account-form" data-account novalidate>
          <fieldset class="account-whos">
            <legend class="visually-hidden">${escapeHtml(text.whoLabel)}</legend>
            ${who}
          </fieldset>
          <div class="account-card mold sq">
            ${Object.entries(text.panels).map(panel).join("\n            ")}
            <p class="account-status" role="status" data-bad-email="${escapeHtml(text.badEmail)}" data-bad-name="${escapeHtml(text.badName)}"></p>
          </div>
        </form>
      </section>
      <section class="account-privacy wrap" aria-labelledby="privacy-heading">
        <h2 id="privacy-heading">${escapeHtml(text.privacyHeadline)}</h2>
        <ul>${text.privacy.map(line => `<li>${iconHtml("check", { line: true })}<span>${escapeHtml(line)}</span></li>`).join("")}</ul>
      </section>
    </div>

    <div data-view="portal" hidden>
      <header class="portal-head wrap">
        <div>
          <p class="eyebrow">${escapeHtml(portal.eyebrow)}</p>
          <h1 data-hello tabindex="-1"></h1>
          <p class="portal-preview"><span class="ph-tag">${escapeHtml(portal.previewTag)}</span> ${escapeHtml(portal.previewNote)}</p>
        </div>
        <p class="portal-signed"><span data-signed></span> · <button class="link-button" type="button" data-sign-out>${escapeHtml(portal.signOut)}</button></p>
      </header>
      <div class="portal-grid wrap">
        ${card("fitting", portal.fitting.title, `<div data-fitting></div>`)}
        ${card("beds", portal.beds.title, `<div data-beds></div>`)}
        ${card("details", details.title, `<form class="portal-details" data-details novalidate>
          ${field("d-name", details.name, { autocomplete: "given-name" })}
          ${field("d-email", details.email, { type: "email", autocomplete: "email" })}
          ${field("d-partner", details.partner, { hint: details.partnerHint })}
          <div class="portal-save"><button class="btn btn-quiet" type="submit">${escapeHtml(details.save)}</button><span role="status" data-saved></span></div>
        </form>`)}
        ${card("orders", portal.orders.title, `<p>${escapeHtml(portal.orders.none)}</p><a class="btn btn-quiet" href="${toRoot}cart/">${escapeHtml(portal.orders.cart)}</a>`)}
        ${card("store", portal.store.title, `<p>${escapeHtml(portal.store.body)}</p><a class="btn btn-quiet" href="${toRoot}stores/">${escapeHtml(portal.store.cta)}</a>`)}
      </div>
    </div>
    <script type="application/json" id="account-words">${JSON.stringify({ portal, lines: readData("beds").lines.map(({ id, name }) => ({ id, name })) }).replace(/</g, "\\u003c")}</script>
  </main>`
}));
