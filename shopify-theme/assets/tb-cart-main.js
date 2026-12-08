import{b as p,e as l,g as $}from"./tb-chunk-KFGK5EXC.js";import"./tb-chunk-3I3AAPGQ.js";import"./tb-chunk-4TYNCOC3.js";import"./tb-chunk-KPZJFQ33.js";import"./tb-chunk-ENXR5ANE.js";import{a as r}from"./tb-chunk-CUWYWQLP.js";var c=document.getElementById("cart-app"),s=JSON.parse(c.dataset.copy),a=t=>String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),m=t=>"$"+t.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),u=()=>`<span class="cart-bed-art" aria-hidden="true">${Array.from({length:6},(t,e)=>`<i class="pane sq${e%2?" is-right":""}" style="--c:var(--color-${e%2?"rose":"apricot"});--a:${[.42,.64,.42][Math.floor(e/2)]}"></i>`).join("")}</span>`;function h(t){let e=t.kind==="bed"?u():`<img src="${a(/^https?:/.test(t.image||"")?t.image:r(t.image))}" alt="" width="300" height="300" loading="lazy">`,n=t.kind==="bed"?"":`<label class="field cart-qty"><span class="visually-hidden">${a(s.qty)}</span>
        <select data-key="${a(t.key)}">${Array.from({length:Math.max(6,t.quantity)},(g,d)=>`<option${d+1===t.quantity?" selected":""}>${d+1}</option>`).join("")}</select></label>`,i=t.kind!=="bed"?"":`
        <p class="cart-code"><span>${a(s.code)}</span> ${/^[0-9A-Z]{3}-[0-9A-Z]{3}(-[0-9A-Z]{3})?$/.test(t.code)?`<a class="num" href="${r("build/?code=")}${a(t.code)}"><strong>${a(t.code)}</strong></a>`:`<strong class="num">${a(t.code)}</strong>`}</p>
        ${t.where==="in store"?`<p class="cart-instore">${a(s.inStore)} <a href="${r("stores/")}">${a(s.pickStore)}</a></p>`:`<p class="cart-instore">${a(s.bedNote)}</p>`}
        <a class="cart-edit" href="${r("fit/")}">${a(s.edit)}</a>`;return`<li class="cart-line mold">
      <a class="cart-picture" href="${a(r(t.url))}">${e}</a>
      <div class="cart-info">
        <a class="cart-name" href="${a(r(t.url))}">${a(t.name)}</a>
        <p class="cart-option">${a(t.option)}</p>${i}
        <div class="cart-controls">${n}<button class="btn btn-quiet" type="button" data-remove="${a(t.key)}">${a(s.remove)}</button></div>
      </div>
      <p class="cart-price num">${m(t.price*t.quantity)}</p>
    </li>`}function o(){let t=p();if(!t.length){c.innerHTML=`<div class="well cart-empty"><h2>${a(s.empty)}</h2><p>${a(s.emptyBody)}</p>
      <div class="cart-actions"><a class="btn" href="${r("fit/")}">${a(s.build)}</a><a class="btn btn-quiet" href="${r("sheets/")}">${a(s.sheets)}</a><a class="btn btn-quiet" href="${r("pillows/")}">${a(s.pillows)}</a></div></div>`;return}let e=[...t].sort((n,i)=>(i.kind==="bed")-(n.kind==="bed"));c.innerHTML=`<div class="cart-layout">
    <ol class="cart-lines">${e.map(h).join("")}</ol>
    <aside class="cart-summary well">
      <p class="cart-subtotal"><span>${a(s.subtotal)}</span> <strong class="num">${m($(t))}</strong></p>
      <p class="cart-small">${a(s.shipping)}</p>
      <a class="btn cart-checkout" href="${r("checkout/")}">${a(s.checkout)}</a>
    </aside>
  </div>`}c.addEventListener("change",t=>{t.target.dataset.key&&(l(t.target.dataset.key,t.target.value),o())});c.addEventListener("click",t=>{let e=t.target.closest("[data-remove]");e&&(l(e.dataset.remove,0),o())});addEventListener("pageshow",o);o();
