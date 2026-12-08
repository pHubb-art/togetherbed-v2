import{a as f}from"./tb-chunk-2A6LAFXT.js";import{c as g}from"./tb-chunk-NSLZOHOD.js";import"./tb-chunk-LWLUTKLR.js";import"./tb-chunk-IWE4M6FJ.js";import"./tb-chunk-4TYNCOC3.js";import"./tb-chunk-KPZJFQ33.js";import{b}from"./tb-chunk-ENXR5ANE.js";import{a as $}from"./tb-chunk-P673ZBQD.js";function c(e,t){return String(e??"").replace(/\{(\w+)\}/g,(o,i)=>i in t?String(t[i]):o)}function R(e){return`${e.city}, ${e.region} ${e.zip}`.toLowerCase()}function w(e,t){let o=String(t??"").trim().toLowerCase();if(!o)return e;let i=o.split(/[\s,]+/).filter(Boolean);return e.filter(a=>{let r=R(a);return r.includes(o)||i.every(u=>r.includes(u))})}function j(e,t,o,i){let a=o.zones.map((r,u)=>`${r.label}: ${e.comfort[u]} ${i.ui.comfort}, ${e.support[u]} ${i.ui.support}`);return[i.ui.sleepers[t].toUpperCase(),`${i.storeHandoff.emailPrebuild}: ${e.prebuild.name}`,`${i.ui.pillow}: ${e.pillow}`,...a].join(`
`)}function y(e,t,o,i){let a=o.storeHandoff;return[c(a.emailStoreLine,{store:i.name,city:i.city}),a.emailBodyIntro,...e.sides.map((r,u)=>j(r,u,t,o)),`${a.emailLine}: ${e.line.name}`,a.emailSignoff].join(`

`)}function v(e,t,o){let i=encodeURIComponent(e.email).replace("%40","@"),a=r=>encodeURIComponent(String(r).replace(/\r?\n/g,`\r
`));return`mailto:${i}?subject=${a(t)}&body=${a(o)}`}function x(e){return`tel:${String(e).replace(/[^\d+]/g,"")}`}var d=document.getElementById("stores-app"),s,m,p,l=null,h="",L,n=e=>String(e??"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]);function k(){let e=b("fit-flow",null);if(!e||e.screen!=="result")return null;try{return g(e,m)}catch{return null}}function I(){let e=s.storeHandoff;if(!l)return`<div class="well stores-note"><p>${n(e.noResult)}</p><a class="btn" href="${$("fit/index.html")}">${n(e.fitLink)}</a></div>`;let t=c(e.resultReady,{left:l.sides[0].prebuild.name,right:l.sides[1].prebuild.name,line:l.line.name});return`<div class="well stores-note"><span class="pill pill-honey">${n(l.line.name)}</span><p>${n(t)}</p></div>`}function q(e){let t=s.storeHandoff,o=e.lines.map(a=>m.lines.find(r=>r.id===a)?.name).filter(Boolean),i=e.hasSamples&&o.length?`<p class="store-lines">${n(c(t.hasLines,{lines:o.join(" and ")}))}</p>`:"";return`
    <li class="store-card mold">
      <h3>${n(e.name)}</h3>
      <p class="muted">${n(e.address)}<br>${n(`${e.city}, ${e.region} ${e.zip}`)}</p>
      ${i}
      <button class="btn${l?"":" btn-quiet"}" type="button" data-action="choose" data-store="${n(e.id)}">${n(l?t.chooseCta:t.chooseCtaNoResult)}</button>
    </li>`}function T(){let e=w(p,h),t=c(s.storeHandoff.matchCount,{shown:e.length,total:p.length}),o=e.length?`<ul class="store-list" aria-label="${n(s.storeHandoff.listLabel)}">${e.map(q).join("")}</ul>`:`<p class="muted">${n(s.storeHandoff.noMatches)}</p>`;return`<p class="field-hint" role="status">${n(t)}</p>${o}`}function B(){let e=s.storeHandoff;return`
    <p class="finder-lede" tabindex="-1" data-focus>${n(e.body)}</p>
    ${I()}
    <div class="field">
      <label for="store-filter">${n(e.filterLabel)}</label>
      <input id="store-filter" type="search" autocomplete="off" aria-describedby="store-filter-hint" value="${n(h)}">
      <p id="store-filter-hint" class="field-hint">${n(e.filterHint)}</p>
    </div>
    <div id="store-results">${T()}</div>
    <p class="field-hint">${n(e.sampleNote)}</p>`}function E(e){let t=s.storeHandoff;if(!l)return`<div class="well stores-note"><p>${n(t.noResult)}</p><a class="btn" href="${$("fit/index.html")}">${n(t.fitLink)}</a></div>`;let o=y(l,m,s,e),i=e.lines.includes(l.line.id)||l.line.where==="online"?"":`<p class="muted">${n(c(t.lineNotListed,{line:l.line.name}))}</p>`;return`
    <section class="handoff" aria-labelledby="preview-heading">
      <h3 id="preview-heading">${n(c(t.previewHeading,{store:e.name}))}</h3>
      <p class="muted">${n(t.previewHint)}</p>
      ${i}
      <div id="email-preview" class="handoff-preview well" tabindex="0">${n(o)}</div>
      <div class="btn-row">
        <button class="btn btn-quiet" type="button" data-action="copy">${n(t.copyCta)}</button>
        <a class="btn" href="${n(v(e,t.emailSubject,o))}">${n(t.emailCta)}</a>
      </div>
    </section>`}function N(e){let t=s.storeHandoff;return`
    <button class="btn btn-quiet" type="button" data-action="list">${n(t.changeStore)}</button>
    <h3 class="store-name" tabindex="-1" data-focus>${n(e.name)}</h3>
    <p class="muted">${n(e.address)}<br>${n(`${e.city}, ${e.region} ${e.zip}`)}</p>
    ${E(e)}
    <section class="call-ahead mold" aria-labelledby="call-heading">
      <h3 id="call-heading">${n(t.callAhead.headline)}</h3>
      <p>${n(t.callAhead.body)}</p>
      <a class="phone" href="${n(x(e.phone))}" aria-label="${n(`${c(t.callLabel,{store:e.name})}, ${e.phone}`)}">${n(e.phone)}</a>
    </section>`}function H(e){d.innerHTML=e;let t=d.closest("section")||d;t.getBoundingClientRect().top<0&&t.scrollIntoView({block:"start"}),d.querySelector("[data-focus]")?.focus({preventScroll:!0})}function S(e){let t=document.querySelector(".toast");t||(t=document.createElement("div"),t.className="toast sq",t.setAttribute("role","status"),document.body.append(t)),t.textContent=e,t.hidden=!1,clearTimeout(L),L=setTimeout(()=>{t.hidden=!0},3200)}function A(){let e=document.getElementById("email-preview"),t=document.createRange();t.selectNodeContents(e);let o=window.getSelection();o.removeAllRanges(),o.addRange(t),e.focus()}async function z(){let e=document.getElementById("email-preview").textContent;try{await navigator.clipboard.writeText(e),S(s.storeHandoff.copied)}catch{A(),S(s.storeHandoff.copyFallback)}}var C={choose:e=>{let t=p.find(o=>o.id===e.dataset.store);t&&H(N(t))},list:()=>H(B()),copy:()=>z()};d.addEventListener("click",e=>{let t=e.target.closest("[data-action]");t&&C[t.dataset.action]&&C[t.dataset.action](t)});d.addEventListener("input",e=>{e.target.id==="store-filter"&&(h=e.target.value,document.getElementById("store-results").innerHTML=T())});async function M(){try{[s,m,{stores:p}]=await Promise.all([f("data/copy.json"),f("data/beds.json"),f("data/stores.json")])}catch{d.textContent="The store finder could not load. Please refresh the page.";return}l=k(),d.innerHTML=B()}M();
