/**
 * Writes account/index.html: signing in, for shoppers and for store staff.
 * No passwords: you get a sign-in link by email. Shoppers sign in to keep their Sleep Fit and builds;
 * staff sign in to run a fitting with a customer on the store's screen.
 * A design for now: for shoppers js/account/main.js says that sign-in is not switched on yet; for store staff it
 * shows "check your inbox" and, in this preview, a way straight into the store desk (associate/). Nothing is sent or stored.
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";

const text = readData("pages").accountPage, toRoot = "../";
const staff = readData("store-desk").words.signin;   // what store staff see after asking for a link (the preview opens the store desk)

const who = text.who.map(([id, label], index) => `<label class="seg"><input type="radio" name="who" value="${id}"${index === 0 ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("");
const panel = ([id, { lede, emailLabel, emailHint, button, keeps }], index) => `<div class="account-panel" data-who="${id}"${index === 0 ? "" : " hidden"}>
          <p>${escapeHtml(lede)}</p>
          <div class="field">
            <label for="email-${id}">${escapeHtml(emailLabel)}</label>
            <input class="well" id="email-${id}" name="email-${id}" type="email" autocomplete="email" inputmode="email" required>
            <span class="field-hint">${escapeHtml(emailHint)}</span>
          </div>
          <button class="btn" type="submit">${iconHtml("email", { line: true })}${escapeHtml(button)}</button>
          <ul class="account-keeps">${keeps.map(([icon, line]) => `<li>${iconHtml(icon)}<span>${escapeHtml(line)}</span></li>`).join("")}</ul>
        </div>`;

writePage("account/index.html", pageHtml({
  madeBy: "build-account.mjs", toRoot, current: "account", styles: ["account"], bodyClass: "account-page",
  title: text.title, description: text.description,
  scripts: ["js/account/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">Home</a> / <span aria-current="page">${escapeHtml(text.crumb)}</span></nav>
    <section class="account wrap" aria-labelledby="account-heading">
      <div class="account-intro">
        <h1 id="account-heading">${headlineHtml(text.headline)}</h1>
        <p class="lede">${escapeHtml(text.lede)}</p>
      </div>
      <form class="account-card mold" data-account novalidate>
        <fieldset class="seg-group">
          <legend class="visually-hidden">${escapeHtml(text.whoLabel)}</legend>
          <div class="seg-row well" style="--seg-count:${text.who.length}">${who}</div>
        </fieldset>
        ${Object.entries(text.panels).map(panel).join("\n        ")}
        <p class="account-status" role="status" data-status-ok="${escapeHtml(text.notYet)}" data-status-bad="${escapeHtml(text.badEmail)}"></p>
        <div class="account-sent" data-staff-sent hidden>
          <p><strong>${escapeHtml(staff.sent)}</strong></p>
          <p>${escapeHtml(staff.preview)}</p>
          <a class="btn" href="${toRoot}associate/?desk=1">${iconHtml("store", { line: true })}${escapeHtml(staff.open)}</a>
        </div>
      </form>
    </section>
    <section class="account-privacy wrap" aria-labelledby="privacy-heading">
      <h2 id="privacy-heading">${escapeHtml(text.privacyHeadline)}</h2>
      <ul>${text.privacy.map(line => `<li>${iconHtml("check", { line: true })}<span>${escapeHtml(line)}</span></li>`).join("")}</ul>
    </section>
  </main>`
}));
