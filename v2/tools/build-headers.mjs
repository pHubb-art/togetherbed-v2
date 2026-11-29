/**
 * Stamps the shared header into the Sleep Fit page,
 * between their "site-header:start" and "site-header:end" comments.
 * Then writes configure/index.html ("Build it yourself"): the same page in manual mode
 * (body data-fit-mode="manual"), which opens the configurator on the standard bed with no questions.
 * Run after changing the navigation labels in data/copy.json:
 *   npm run build
 */
import fs from "node:fs";
import { siteHeaderHtml } from "./site-header.mjs";

const root = new URL("../", import.meta.url);
const copy = JSON.parse(fs.readFileSync(new URL("data/copy.json", root), "utf8"));
const SLOT = /(<!-- site-header:start -->)[\s\S]*?(<!-- site-header:end -->)/;

for (const page of ["fit"]) {
  const file = new URL(`${page}/index.html`, root);
  const html = fs.readFileSync(file, "utf8");
  if (!SLOT.test(html)) throw new Error(`${page}/index.html has no site-header slot`);
  fs.writeFileSync(file, html.replace(SLOT, (_, start, end) => `${start}\n  ${siteHeaderHtml(copy.nav, page, "../")}\n  ${end}`));
  console.log(`${page}/index.html header written`);
}

/* Build it yourself: the Sleep Fit page, set to manual */
const fitHtml = fs.readFileSync(new URL("fit/index.html", root), "utf8");
const manual = copy.fit.manual;
const swap = (html, from, to) => { if (!html.includes(from)) throw new Error(`fit/index.html no longer has: ${from}`); return html.replace(from, to); };
let configure = fitHtml.replace(SLOT, (_, start, end) => `${start}\n  ${siteHeaderHtml(copy.nav, "configure", "../")}\n  ${end}`);
configure = swap(configure, "<title>Sleep Fit | together bed</title>", `<title>${manual.config.eyebrow} | together bed</title>`);
configure = configure.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${copy.nav.notes.manual}">`);
configure = swap(configure, '<body class="fit-page">', '<body class="fit-page" data-fit-mode="manual">');
configure = swap(configure, "Skip to Sleep Fit", `Skip to ${manual.config.eyebrow}`);
configure = configure.replace(/<link rel="canonical" href="([^"]*)fit\/">/, '<link rel="canonical" href="$1configure/">');
fs.mkdirSync(new URL("configure/", root), { recursive: true });
configure = swap(configure, "<!doctype html>", "<!doctype html>\n<!-- Written by tools/build-headers.mjs from fit/index.html: edit that page, not this one. -->");
fs.writeFileSync(new URL("configure/index.html", root), configure);
console.log("configure/index.html written");
