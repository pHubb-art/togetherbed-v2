/**
 * Writes associate/index.html: the store's side of the site, as a design (sample data, nothing sent or stored).
 *
 *   Signed out   what associate mode is, the four steps, and what a store keeps and never sees.
 *   Store desk   after an associate signs in (account/, "Sign in as an associate"): their profile, start a fitting
 *                full screen, then six sections: Today (fittings), Shared with you (only people who said yes),
 *                Patterns (enter a code, see the bed), Kits (stock, sold in sides), Orders (custom builds that
 *                drop-ship from the warehouse) and Training (lessons on how the bed is built and how to sell it).
 *   The stage    Sleep Fit full screen, with "Hand over the results" (the customer's own opt-ins),
 *                "Clear for the next customer" and "Back to the store desk".
 *
 * Privacy rules shown on the screens (Patrick's notes): results go to the customer by email; the store gets a
 * name and email only on a yes, a phone number only on a second, separate yes; the store sees the bed and its
 * Pattern, never answers, height, weight or a photo; the screen clears between customers.
 *
 * Words for the signed-out part: data/support.json (associate). Everything else: data/store-desk.json.
 * The page's behavior: js/associate/main.js. Styles: css/pages/info.css (the "Store desk" part).
 *   npm run build
 */
import { pageHtml, writePage, readData, headlineHtml, escapeHtml, iconHtml } from "./page.mjs";
import { encodeBed } from "../js/shared/bed-code.js";
import { modelTagHtml } from "../js/shared/model-tag.js";

const page = readData("support").associate, support = readData("support");
const desk = readData("store-desk"), words = desk.words, copy = readData("copy"), bedData = readData("beds");
const toRoot = "../";
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (whole, key) => escapeHtml(values[key] ?? whole));

/* ---------- Beds: every sample build gets its real Pattern ---------- */
const SIZES = Object.fromEntries(bedData.sizes.map(size => [size.id, size.label || size.name || size.id]));
const lineName = id => bedData.lines.find(line => line.id === id)?.name || "";
const topWords = id => copy.fit.model.tops[bedData.lines.find(line => line.id === id)?.top] || "";
const codeWords = id => copy.fit.model.codes[id].replace(/^./, first => first.toUpperCase());
const builds = Object.fromEntries(Object.entries(desk.builds).map(([key, build]) => [key, { ...build, pattern: encodeBed(build) }]));
for (const [key, build] of Object.entries(builds)) if (!build.pattern) throw new Error(`store-desk.json: build "${key}" has a level we don't make`);

const bedHtml = build => `<span class="desk-bed"><strong>${escapeHtml(lineName(build.line))}</strong>${modelTagHtml(codeWords(build.line), build.line)}<span class="muted">${escapeHtml(SIZES[build.size])} · ${escapeHtml(topWords(build.line))}</span></span>`;
const patternLink = build => `<a class="desk-pattern num" href="${toRoot}build/?code=${build.pattern}" data-pattern="${build.pattern}">${build.pattern}</a>`;
const chip = (text, kind = "") => `<span class="desk-chip${kind ? ` is-${kind}` : ""}">${escapeHtml(text)}</span>`;
const head = (text, extra = "") => `<div class="desk-panel-head"><h2>${headlineHtml(text.headline)}</h2><p>${escapeHtml(text.body)}</p>${extra}</div>`;

/* ---------- Signed out: what associate mode is ---------- */
const privacy = page.privacy;
const privacySide = (label, items, name) => `<div class="privacy-side ${name} mold"><h3>${escapeHtml(label)}</h3><ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div>`;
const signedOut = `<div data-view="out">
    <header class="info-hero wrap">
      <div class="info-hero-text">
        <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
        <h1>${headlineHtml(page.headline)}</h1>
        <p class="lede">${escapeHtml(page.lede)}</p>
        <div class="associate-start">
          <a class="btn" href="${toRoot}account/?who=staff">${iconHtml("account", { line: true })}${escapeHtml(page.signIn)}</a>
          <p class="associate-status">${escapeHtml(page.signedOut)}</p>
        </div>
      </div>
      <div class="info-hero-art" aria-hidden="true"><i class="pane sq"></i><i class="pane sq"></i><i class="pane sq"></i><span class="info-hero-icon mold">${iconHtml("store")}</span></div>
    </header>
    <section class="info-block is-steps wrap">
      <h2 class="reveal">How it <strong>works.</strong></h2>
      <ol class="info-steps">${page.steps.map((item, index) => `
        <li class="info-step mold reveal" style="--i:${index}"><span class="info-num">${index + 1}</span>${iconHtml(item.icon)}<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.body)}</span></li>`).join("")}
      </ol>
    </section>
    <section class="info-block wrap">
      <h2 class="reveal">${headlineHtml(privacy.headline)}</h2>
      <div class="privacy-sides reveal">${privacySide(privacy.keepsLabel, privacy.keeps, "is-keeps")}${privacySide(privacy.neverLabel, privacy.never, "is-never")}</div>
    </section>
  </div>`;

/* ---------- The store desk ---------- */
const today = words.today, fittings = desk.fittings.map(fitting => ({ ...fitting, bed: builds[fitting.build] }));
const fittingRow = fitting => `<li class="desk-row mold">
          <span class="desk-time num">${escapeHtml(fitting.time)}</span>
          <span class="desk-who">${escapeHtml(fitting.who)}</span>
          ${bedHtml(fitting.bed)}
          ${patternLink(fitting.bed)}
          <span class="desk-chips">${chip(fitting.emailed ? today.emailed : today.notEmailed, fitting.emailed ? "yes" : "")}${chip(today.contact[fitting.contact], fitting.contact === "none" ? "" : "yes")}${chip(today.outcome[fitting.outcome], fitting.outcome === "thinking" ? "" : "ink")}</span>
        </li>`;

const leads = words.leads;
const leadRow = lead => { const build = builds[lead.build]; return `<li class="desk-row desk-lead mold${lead.done ? " is-done" : ""}" data-lead>
          <span class="desk-who"><strong>${escapeHtml(lead.name)}</strong><span class="muted">${escapeHtml(lead.when)}</span></span>
          <span class="desk-contact"><span>${iconHtml("email", { line: true })}${escapeHtml(lead.email)}</span><span${lead.phone ? "" : ' class="muted"'}>${lead.phone ? escapeHtml(lead.phone) : escapeHtml(leads.noPhone)}</span></span>
          ${bedHtml(build)}
          ${patternLink(build)}
          <span class="desk-note">${escapeHtml(lead.note)}</span>
          <button class="btn btn-quiet btn-small" type="button" data-lead-done aria-pressed="${lead.done ? "true" : "false"}">${escapeHtml(lead.done ? leads.undo : leads.mark)}</button>
        </li>`; };

const kits = words.kits;
const kitRow = kit => { const state = kit.sides === 0 ? "out" : kit.sides <= desk.kitLow ? "low" : "ok"; return `<li class="desk-row desk-kit mold">
          <span class="desk-who"><strong>${escapeHtml(kit.id)}</strong></span>
          <span>${escapeHtml(kit.feel)}</span>
          <span class="muted">${escapeHtml(kit.for)}</span>
          <span class="kit-sides" aria-label="${kit.sides} ${escapeHtml(kits.cols.sides.toLowerCase())}"><b class="num">${kit.sides}</b>${Array.from({ length: 8 }, (unused, index) => `<i class="sq${index < kit.sides ? " is-in" : ""}"></i>`).join("")}</span>
          ${chip(kits[state], state === "ok" ? "yes" : state === "low" ? "warn" : "ink")}
        </li>`; };

const orders = words.orders;
const orderRow = order => { const build = builds[order.build]; return `<li class="desk-row desk-order mold">
          <span class="desk-who"><strong class="num">${escapeHtml(order.number)}</strong><span class="muted">${escapeHtml(order.name)}</span></span>
          ${bedHtml(build)}
          ${patternLink(build)}
          <ol class="order-track" aria-label="${escapeHtml(orders.steps[order.step])}">${orders.steps.map((step, index) => `<li class="${index < order.step ? "is-done" : index === order.step ? "is-now" : ""}"${index === order.step ? ' aria-current="step"' : ""}><i class="sq"></i><span>${escapeHtml(step)}</span></li>`).join("")}</ol>
          <span class="desk-chips"><span class="muted">${fill(orders.placed, { date: order.placed })} · ${order.step === 3 ? escapeHtml(order.arrives) : fill(orders.arrives, { date: order.arrives })}</span>${order.glove ? chip(orders.glove, "yes") : ""}</span>
        </li>`; };

const stats = [
  ["fittings", fittings.length], ["emailed", fittings.filter(fitting => fitting.emailed).length],
  ["leads", fittings.filter(fitting => fitting.contact !== "none").length], ["orders", desk.orders.filter(order => order.step < 3).length]
];
const tabs = Object.entries(words.tabs);
const patterns = words.patterns, example = builds.a.pattern, profile = words.profile;

/* ---------- Training: lessons in two tracks, each module a card that opens ---------- */
const train = words.training;
const two = number => String(number).padStart(2, "0");
const lessonHtml = (module, lesson, index) => `<li class="train-lesson" data-lesson="${module.id}:${index}">
              <details name="lesson-${module.id}">
                <summary><i class="sq train-dot" aria-hidden="true"></i><span>${escapeHtml(lesson.title)}</span><span class="muted num">${fill(train.minutes, { n: lesson.minutes })}</span></summary>
                <div class="train-body">
                  <ul>${lesson.points.map(point => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
                  <p class="train-say"><span>${escapeHtml(train.say)}</span>${escapeHtml(lesson.say)}</p>
                  <div class="train-check"><span>${escapeHtml(train.check)}</span><strong>${escapeHtml(lesson.check[0])}</strong>
                    <details><summary>${escapeHtml(train.answer)}</summary><p>${escapeHtml(lesson.check[1])}</p></details></div>
                  <button class="btn btn-small" type="button" data-lesson-done aria-pressed="false">${escapeHtml(train.mark)}</button>
                </div>
              </details>
            </li>`;
const moduleHtml = (module, index) => `<li class="train-module mold" data-module="${module.id}">
          <details name="train-module">
            <summary>
              <span class="train-num num" aria-hidden="true">${two(index + 1)}</span>
              <span class="train-title"><strong>${escapeHtml(module.title)}</strong><span>${escapeHtml(module.summary)}</span></span>
              <span class="train-meta"><span class="num">${fill(train.minutes, { n: module.minutes })} · ${fill(train.lessons, { n: module.lessons.length })}</span><span class="train-bar" aria-hidden="true"><i data-module-bar></i></span><span class="num" data-module-progress>${fill(train.watched, { done: 0, total: module.lessons.length })}</span></span>
            </summary>
            <div class="train-open">
              <div class="train-video" aria-hidden="true">${iconHtml("play", { line: true })}<em>${escapeHtml(train.video)}</em></div>
              <ol class="train-lessons">
            ${module.lessons.map((lesson, at) => lessonHtml(module, lesson, at)).join("\n            ")}
              </ol>
            </div>
          </details>
        </li>`;
const lessonCount = desk.training.reduce((sum, module) => sum + module.lessons.length, 0);
const minuteCount = desk.training.reduce((sum, module) => sum + module.minutes, 0);
const trainingHtml = `<section class="desk-panel wrap train" data-panel="training" hidden>
      ${head(train)}
      <div class="train-top mold">
        <div class="train-total"><strong data-train-total>${fill(train.watched, { done: 0, total: lessonCount })}</strong><span class="muted num">${fill(train.all, { modules: desk.training.length, minutes: minuteCount })}</span>
          <span class="train-bar" aria-hidden="true"><i data-train-bar></i></span></div>
        <button class="btn" type="button" data-train-next>${iconHtml("play", { line: true })}<span data-train-next-label>${escapeHtml(train.begin)}</span></button>
      </div>
      ${Object.entries(train.tracks).map(([track, label]) => { const own = desk.training.filter(module => module.track === track); return `<div class="train-track">
        <div class="train-track-head"><h3>${escapeHtml(label)}</h3><p>${escapeHtml(train.trackNotes[track])}</p></div>
        <ol class="desk-list train-list">
        ${own.map(moduleHtml).join("\n        ")}
        </ol>
      </div>`; }).join("\n      ")}
      <p class="desk-confirm"><span class="ph-tag">${escapeHtml(train.draft)}</span> ${escapeHtml(train.draftNote)}</p>
    </section>`;

const deskHtml = `<div data-view="desk" hidden>
    <header class="desk-head wrap">
      <div>
        <p class="eyebrow">${escapeHtml(words.deskEyebrow)} · ${escapeHtml(desk.store.name)}, ${escapeHtml(desk.store.place)}</p>
        <h1>${headlineHtml(fill(words.deskHeadline, { name: desk.associate }))}</h1>
        <p class="desk-preview"><span class="ph-tag">${escapeHtml(words.previewTag)}</span> ${escapeHtml(words.previewNote)}</p>
      </div>
      <div class="desk-go">
        <button class="btn" type="button" data-start>${iconHtml("full", { line: true })}${escapeHtml(words.start)}</button>
        <p class="muted">${escapeHtml(words.startHint)}</p>
        <button class="btn btn-quiet" type="button" data-open-tab="training">${iconHtml("play", { line: true })}${escapeHtml(words.openTraining)}</button>
        <dl class="desk-profile mold" aria-label="${escapeHtml(profile.title)}">
          <div><dt>${escapeHtml(profile.name)}</dt><dd>${escapeHtml(desk.associate)}</dd></div>
          <div><dt>${escapeHtml(profile.email)}</dt><dd data-profile-email>${escapeHtml(desk.associateEmail)}</dd></div>
          <div><dt>${escapeHtml(profile.store)}</dt><dd>${escapeHtml(desk.store.name)}</dd></div>
          <p>${escapeHtml(profile.note)} <button class="link-button" type="button" data-sign-out>${escapeHtml(words.signOut)}</button></p>
        </dl>
        <p class="associate-status" role="status" data-status></p>
      </div>
    </header>
    <dl class="desk-stats wrap">${stats.map(([id, value]) => `
      <div class="desk-stat mold"><dt>${escapeHtml(words.stats[id])}</dt><dd class="num" data-stat="${id}">${value}</dd></div>`).join("")}
    </dl>
    <div class="desk-tabs wrap">
      <div class="seg-row well desk-seg" style="--seg-count:${tabs.length}" role="group" aria-label="${escapeHtml(words.tabsLabel)}">${tabs.map(([id, label], index) =>
        `<label class="seg"><input type="radio" name="desk-tab" value="${id}"${index === 0 ? " checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("")}</div>
    </div>

    <section class="desk-panel wrap" data-panel="today">
      ${head(today, `<p class="desk-confirm"><span class="ph-tag">${escapeHtml(today.toConfirm)}</span> ${escapeHtml(today.toConfirmNote)}</p>`)}
      <ul class="desk-list" data-fittings>
        ${fittings.map(fittingRow).join("\n        ")}
      </ul>
    </section>

    <section class="desk-panel wrap" data-panel="leads" hidden>
      ${head(leads)}
      <ul class="desk-list" data-leads>
        ${desk.leads.map(leadRow).join("\n        ")}
      </ul>
    </section>

    <section class="desk-panel wrap" data-panel="patterns" hidden>
      ${head(patterns)}
      <form class="desk-lookup mold" data-lookup novalidate>
        <div class="field">
          <label for="desk-code">${escapeHtml(patterns.label)}</label>
          <input class="well num" id="desk-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="${example}">
          <span class="field-hint">${fill(patterns.hint, { example })}</span>
        </div>
        <button class="btn" type="submit">${escapeHtml(patterns.button)}</button>
        <p class="desk-lookup-status" role="status" data-lookup-status></p>
        <div class="desk-found" data-found hidden></div>
      </form>
      <h3 class="desk-sub">${escapeHtml(patterns.recent)}</h3>
      <ul class="desk-list desk-recent">${fittings.map(fitting => `
        <li class="desk-row mold"><span class="desk-time num">${escapeHtml(fitting.time)}</span>${bedHtml(fitting.bed)}<button class="desk-pattern num link-button" type="button" data-show-pattern="${fitting.bed.pattern}">${fitting.bed.pattern}</button></li>`).join("")}
      </ul>
    </section>

    <section class="desk-panel wrap" data-panel="kits" hidden>
      ${head(kits, `<p class="desk-confirm"><span class="ph-tag">${escapeHtml(support.placeholderTag)}</span> ${escapeHtml(kits.sample)}</p>`)}
      <ul class="desk-list">
        ${desk.kits.map(kitRow).join("\n        ")}
      </ul>
      <p class="desk-foot">${iconHtml("box")}<span>${escapeHtml(kits.boxes)}</span></p>
    </section>

    <section class="desk-panel wrap" data-panel="orders" hidden>
      ${head(orders)}
      <ul class="desk-list">
        ${desk.orders.map(orderRow).join("\n        ")}
      </ul>
      <p class="desk-foot">${iconHtml("truck")}<span>${escapeHtml(orders.boxes)}. ${escapeHtml(patterns.ringNote)}</span></p>
    </section>

    ${trainingHtml}
  </div>`;

/* ---------- The full-screen stage and the customer's hand-off card ---------- */
const welcome = words.welcome, hand = words.handOff, named = text => fill(text, { name: desk.associate });
const stage = `<div class="associate-stage" data-stage hidden>
      <iframe title="Sleep Fit" data-frame allow="camera; fullscreen"></iframe>
      <div class="stage-welcome" data-welcome hidden>
        <div class="stage-welcome-card mold">
          <p class="eyebrow">${escapeHtml(welcome.eyebrow)}</p>
          <h2>${headlineHtml(welcome.headline)}</h2>
          <p>${escapeHtml(welcome.body)}</p>
          <ul>${welcome.lines.map(([icon, line]) => `<li>${iconHtml(icon)}<span>${escapeHtml(line)}</span></li>`).join("")}</ul>
          <button class="btn" type="button" data-welcome-go>${escapeHtml(welcome.go)}</button>
        </div>
      </div>
      <div class="associate-bar">
        <p class="stage-private">${iconHtml("check", { line: true })}<span>${escapeHtml(welcome.short)}</span></p>
        <button class="btn" type="button" data-hand-off>${iconHtml("email", { line: true })}${escapeHtml(words.bar.handOff)}</button>
        <button class="btn btn-quiet" type="button" data-next>${escapeHtml(words.bar.next)}</button>
        <button class="btn btn-quiet" type="button" data-exit>${escapeHtml(words.bar.exit)}</button>
      </div>
      <dialog class="hand-off mold" data-hand aria-labelledby="hand-heading">
        <form method="dialog" data-hand-form novalidate>
          <p class="eyebrow">${escapeHtml(hand.body)}</p>
          <h2 id="hand-heading">${escapeHtml(hand.headline)}</h2>
          <p class="hand-pattern"><span>${escapeHtml(hand.pattern)}</span> <strong class="num" data-hand-pattern></strong><span class="muted" data-hand-none hidden>${escapeHtml(hand.noPattern)}</span></p>
          <label class="hand-check"><input type="checkbox" name="emailMe" checked><span>${escapeHtml(hand.emailMe)}</span></label>
          <div class="field" data-needs="emailMe storeEmail">
            <label for="hand-email">${escapeHtml(hand.email)}</label>
            <input class="well" id="hand-email" name="email" type="email" autocomplete="off" inputmode="email">
            <span class="field-hint">${escapeHtml(hand.emailHint)}</span>
          </div>
          <label class="hand-check"><input type="checkbox" name="storeEmail"><span>${named(hand.storeEmail)}<small>${named(hand.storeEmailHint)}</small></span></label>
          <div class="field" data-needs="storeEmail" hidden>
            <label for="hand-name">${escapeHtml(hand.name)}</label>
            <input class="well" id="hand-name" name="name" type="text" autocomplete="off" autocapitalize="words" maxlength="40">
          </div>
          <label class="hand-check" data-needs="storeEmail" hidden><input type="checkbox" name="storePhone"><span>${named(hand.storePhone)}</span></label>
          <div class="field" data-needs="storePhone" hidden>
            <label for="hand-phone">${escapeHtml(hand.phone)}</label>
            <input class="well" id="hand-phone" name="phone" type="tel" autocomplete="off" inputmode="tel">
          </div>
          <p class="hand-sees">${iconHtml("check", { line: true })}<span>${escapeHtml(hand.sees)}</span></p>
          <div class="hand-buttons">
            <button class="btn" type="submit" value="done">${escapeHtml(hand.done)}</button>
            <button class="btn btn-quiet" type="button" data-hand-cancel>${escapeHtml(hand.cancel)}</button>
          </div>
        </form>
      </dialog>
    </div>`;

/** What the page's script needs to draw new rows and a looked-up bed: words and names, no people. */
const forScript = {
  cleared: words.cleared, sent: hand.sent, sentShared: hand.sentShared, associateEmail: desk.associateEmail,
  training: { watched: train.watched, mark: train.mark, undo: train.undo, begin: train.begin, resume: train.resume, allDone: train.allDone }, today: { emailed: today.emailed, notEmailed: today.notEmailed, contact: today.contact, outcome: today.outcome, anonymous: today.anonymous, justNow: today.justNow },
  leads: { noPhone: leads.noPhone, mark: leads.mark, undo: leads.undo },
  patterns: { bad: patterns.bad, open: patterns.open, ring: patterns.ring, ringNote: patterns.ringNote, sides: patterns.sides, zones: patterns.zones, on: patterns.on, tag: support.placeholderTag },
  lines: Object.fromEntries(bedData.lines.map(line => [line.id, { name: line.name, words: codeWords(line.id) }])),
  sizes: SIZES, tops: copy.fit.model.tops
};

writePage("associate/index.html", pageHtml({
  madeBy: "build-associate.mjs", toRoot, current: "associate", styles: ["info"], bodyClass: "info-page associate-page",
  title: words.title, description: words.description, scripts: ["js/shared/clips.js", "js/associate/main.js"],
  main: `<main id="main">
    <nav class="crumbs wrap" aria-label="Breadcrumb"><a href="${toRoot}">${escapeHtml(support.crumbHome)}</a> / <span aria-current="page">${escapeHtml(page.crumb)}</span></nav>
    ${signedOut}
    ${deskHtml}
    ${stage}
    <script type="application/json" id="associate-words">${JSON.stringify(forScript).replace(/</g, "\\u003c")}</script>
  </main>`
}));
