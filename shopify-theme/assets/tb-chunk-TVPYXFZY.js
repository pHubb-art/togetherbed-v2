import{f as C}from"./tb-chunk-KPZJFQ33.js";import{a as Q}from"./tb-chunk-CUWYWQLP.js";var he={title:"Your bed build",kicker:"Sleep Fit",madeFor:{one:"Made for {a}",two:"Made for {a} and {b}"},models:{1:["Hybrid","Hybrid foam, smooth top"],2:["Performance","Memory foam, smooth top"],3:["Natural","Natural latex foam, quilted wool top"]},tops:{smooth:"Smooth top",quilted:"Quilted wool top"},sizes:{Q:"Queen",K:"King",C:"California King",X:"Twin XL"},sleeps:{side:"Side sleeper",back:"Back sleeper",stomach:"Stomach sleeper",combo:"Moves around"},sidesLine:{one:"The whole bed is yours, both sides built for you",two:"Two sides, each built for one of you"},head:"Head end",pattern:"Your pattern",patternNote:"Nine characters that describe the bed, never you. Type it on Enter your pattern, or show it in a store, to see this bed again.",scan:"Scan to open this bed",splitTitle:"We recommend your support. You choose your comfort.",support:{title:"Support is what you need",body:"The coils underneath hold your spine in line. How firm they need to be follows your body, mostly your weight and where you carry it, so we set them for you, zone by zone."},comfort:{title:"Comfort is what you feel",body:"The comfort blocks are about how you like a bed to feel: sinking in, or lying on top. Their feel and their foam are yours to choose, and yours to change, in store or on Sleep Fit."},suit:"Think of a good suit: it is cut to your body, and the lining is your pick.",layersTitle:"Your build, layer by layer",layersIntro:"Seen from above, head end at the top. The fuller the color, the firmer the piece.",layerNames:{top:"Top",comfort:"Comfort",support:"Support"},layerHow:{sheet:"One solid piece across the bed",shared:"One solid piece across the bed",zones:"Three blocks per side"},zones:["Shoulders","Hips","Legs"],materials:{coil:"Butterfly coils",memory:"Memory foam",hybrid:"Hybrid foam",latex:"Natural latex foam",smooth:"Smooth top",quilted:"Quilted top with wool"},means:{coil:"Pocketed springs that hold your spine straight. Set by your body type.",memory:"A slow, close hug. It shapes around you and takes pressure off shoulders and hips.",hybrid:"In between: it contours a little and bounces back, so it is easy to turn over.",latex:"Springy and lifted. You lie on it more than in it, and it bounces back fast.",smooth:"One solid piece with about an inch of foam inside. It zips over the blocks, so six pieces feel like one bed.",quilted:"One solid piece, quilted with wool, with a layer of foam inside. It zips over the blocks, so six pieces feel like one bed."},materialsTitle:"What each piece is",nextTitle:"What happens next",steps:[["store","Lie on it in a store","Bring this page or your pattern. The team sets up your sides so you can feel your build before you buy."],["tune","Change what you feel","Your comfort is yours to change. Swap a block in store, or go back to Sleep Fit and adjust it."],["box","Built for you, in pieces","Your bed arrives in labelled boxes, every piece marked by layer, zone and side. Zip it together in minutes."]],storeTitle:"Your nearest store",walkIn:"Walk in any time. No booking needed. A quick call ahead lets them set up your build before you arrive.",noStore:"Find your nearest store with the store finder on our site. Walk in any time, no booking needed.",privacyTitle:"Nothing about you was stored",privacy:"This page was made on your own device. Your answers stayed in your browser, and we kept nothing. Your pattern describes a bed, never a person: no names, no body details. The names on this page are here only because you typed them.",privacyAnonymous:"This page was made on your own device from your pattern alone. A pattern describes a bed, never a person: no names, no body details.",bedLabel:"Your bed, layer by layer"},s=he,u={coil:C.coil,latex:C.foam.latex,memory:C.foam.memory,hybrid:C.foam.hybrid,cover:{smooth:"#C9C3D8",quilted:"#E0CFA6"},base:"#BDB8B4",plum:"#3B3550",paper:"#FFF7F1"},$e={Plush:.66,Medium:.66,Firm:.66},ke=.92,ze=.16,K={support:"zones",comfort:"zones",top:"sheet"},H={1:K,2:K,3:K},o=e=>String(e??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n]),pe=(e,n)=>e.replace(/\{(\w+)\}/g,(m,p)=>n[p]??""),le=e=>[1,3,5].map(n=>parseInt(e.slice(n,n+2),16)),Se=e=>"#"+e.map(n=>Math.round(Math.max(0,Math.min(255,n))).toString(16).padStart(2,"0")).join(""),j=(e,n,m)=>Se(le(e).map((p,r)=>p+(le(n)[r]-p)*m));function P(e,n,m=.16){let p=j(e,u.plum,n*m);return j(u.paper,p,n*.9+.06)}function X(e,n,m,p){let r=e.sides[m]||e.sides[0];if(n==="support")return{material:"coil",level:r.support[p],color:u.coil[r.support[p]]||u.coil.Firm,full:ke,deepen:0};if(n==="comfort"){let c=r.foams?.[p]||"memory";return{material:c,level:r.comfort[p],color:C.foamTints[c]?.[r.comfort[p]]||u[c],full:$e[r.comfort[p]]}}return{material:e.top,level:"",color:u.cover[e.top]||u.cover.smooth,full:ze}}var A={base:1,support:8,comfort:4,top:2,gap:4.6},ce=e=>.22+e*.78;function Fe(e,{yaw:n=32,pitch:m=24,width:p=620}={}){let r=n*Math.PI/180,c=m*Math.PI/180,l=([t,a,h])=>{let g=t*Math.cos(r)-h*Math.sin(r),y=t*Math.sin(r)+h*Math.cos(r);return[g,-(a*Math.cos(c)-y*Math.sin(c)),a*Math.sin(c)+y*Math.cos(c)]},S=([t,a,h])=>l([t,a,h])[2]-l([0,0,0])[2],f=[],F=H[e.model]||H[3],i=0;f.push({layer:"base",cx:0,cz:0,w:61,d:81,y:i,h:A.base,color:j(u.paper,u.base,.62),etch:!1,order:0}),i+=A.base+A.gap,["support","comfort","top"].forEach((t,a)=>{let h=A[t];if(F[t]==="sheet"){let g=X(e,t,0,1);f.push({layer:t,cx:0,cz:0,w:60,d:80,y:i,h,color:P(g.color,t==="top"?g.full:ce(g.full),g.deepen),etch:t==="support",glass:t==="top",order:a+1})}else for(let g of[0,1])for(let y of[0,1,2]){let d=X(e,t,e.solo?0:g,y);f.push({layer:t,cx:(g?1:-1)*15,cz:(y-1)*26.67,w:29,d:25.7,y:i,h,color:P(d.color,t==="top"?d.full:ce(d.full),d.deepen),etch:t==="support",glass:t==="top",order:a+1})}i+=h+A.gap});let w=(t,a=2.2,h=5)=>{let g=[],y=t.w/2,d=t.d/2,b=[[y-a,d-a,0],[-y+a,d-a,90],[-y+a,-d+a,180],[y-a,-d+a,270]];for(let[k,M,T]of b)for(let z=0;z<=h;z++){let E=(T+z*90/h)*Math.PI/180;g.push([t.cx+k+a*Math.cos(E),t.cz+M+a*Math.sin(E)])}return g},$=[],x=f.map(t=>({p:t,depth:l([t.cx,t.y,t.cz])[2]})).sort((t,a)=>t.p.order-a.p.order||t.depth-a.depth);for(let{p:t}of x){let a=w(t),h=[],g=t.glass?' fill-opacity="0.34"':"";for(let d=0;d<a.length;d++){let[b,k]=a[d],[M,T]=a[(d+1)%a.length],z=T-k,E=-(M-b),L=Math.hypot(z,E)||1;if(S([z/L,0,E/L])<=.02)continue;let R=z/L*-.35+E/L*.75,te=R>0?j(t.color,"#ffffff",R*.22):j(t.color,u.plum,-R*.16),xe=[[b,t.y+t.h,k],[M,t.y+t.h,T],[M,t.y,T],[b,t.y,k]].map(l);h.push(`<path d="M${xe.map(I=>`${I[0].toFixed(2)} ${I[1].toFixed(2)}`).join("L")}Z" fill="${te}" stroke="${te}" stroke-width="0.25"${g}/>`);let N=Math.hypot(M-b,T-k);if(t.etch&&N>10){let I=Math.max(2,Math.floor(N/5.2)),U=(M-b)/N,Z=(T-k)/N;for(let _=0;_<I;_++){let oe=(_+.5)*N/I;for(let W of[-1,1]){let ye=b+U*oe+U*W*1.05,we=k+Z*oe+Z*W*1.05,ve=t.y+t.h/2,se=[];for(let q=0;q<14;q++){let ie=q/14*Math.PI*2,Y=W*.42,ae=Math.cos(ie)*.75,ne=Math.sin(ie)*2.3,re=ae*Math.cos(Y)-ne*Math.sin(Y),be=ae*Math.sin(Y)+ne*Math.cos(Y);se.push(l([ye+U*re+z/L*.01,ve+be,we+Z*re+E/L*.01]))}h.push(`<path d="M${se.map(q=>`${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.32"/>`)}}}}let y=a.map(([d,b])=>l([d,t.y+t.h,b]));h.push(`<path d="M${y.map(d=>`${d[0].toFixed(2)} ${d[1].toFixed(2)}`).join("L")}Z" fill="${j(t.color,"#ffffff",.2)}" stroke="#ffffff" stroke-opacity="0.75" stroke-width="0.35"${g}/>`),$.push(`<g data-layer="${t.layer}">${h.join("")}</g>`)}let v=[];(e.solo?[e.names[0]]:e.names).forEach((t,a)=>{let h=e.solo?0:a?15:-15,[g,y]=l([h,-2,46]),d=e.solo?u.memory:a?u.hybrid:u.memory;v.push(`<g transform="translate(${g.toFixed(2)} ${(y+5).toFixed(2)})"><rect x="-${(t.length*1.35+3.4).toFixed(2)}" y="-2.3" width="2.6" height="2.6" rx="0.8" fill="${d}"/><text x="${(-t.length*1.35+.2).toFixed(2)}" y="0.25" font-size="3.7" font-weight="700" fill="#231F20">${o(t)}</text></g>`)});let[me,ge]=l([0,i+1.5,-40]);v.push(`<text x="${me.toFixed(2)}" y="${(ge-2.5).toFixed(2)}" font-size="2.6" letter-spacing="0.25" fill="#6E5A63" text-anchor="middle">${o(s.head.toUpperCase())}</text>`);let D=[];for(let t of f)for(let[a,h]of[[-t.w/2,-t.d/2],[t.w/2,-t.d/2],[t.w/2,t.d/2],[-t.w/2,t.d/2]])for(let g of[t.y,t.y+t.h])D.push(l([t.cx+a,g,t.cz+h]));let G=D.map(t=>t[0]),J=D.map(t=>t[1]),B=6,V=Math.min(...G)-B,ee=Math.min(...J)-B-4,fe=Math.max(...G)-V+B,ue=Math.max(...J)-ee+B+8;return`<svg class="sheet-bed" viewBox="${V.toFixed(1)} ${ee.toFixed(1)} ${fe.toFixed(1)} ${ue.toFixed(1)}" width="${p}" role="img" aria-label="${o(s.bedLabel)}" font-family="Albert Sans, sans-serif">${$.join("")}${v.join("")}</svg>`}function Me(e,n){let m=(H[e.model]||H[3])[n],p=(c,l,S)=>{let f=X(e,n,e.solo?0:c,l),F=P(f.color,f.full,f.deepen),i=(f.full>.75&&n!=="top","#231F20"),w=s.materials[f.material],$=n==="top"?"":`<b>${o(f.level)}</b>`;return`<div class="cell sq${S?" is-sheet":""}" style="background:${F};color:${i}${S?";grid-column:1 / -1;grid-row:1 / -1":`;grid-column:${c+1};grid-row:${l+1}`}">${$}<span>${o(w)}</span></div>`},r="";if(m==="sheet")r=p(0,1,!0);else for(let c of[0,1])for(let l of[0,1,2])r+=p(c,l,!1);return`<figure class="map">
      <figcaption><strong>${o(s.layerNames[n])}</strong><span>${o(s.layerHow[m==="sheet"&&!e.solo?"shared":m])}</span></figcaption>
      <div class="map-who">${m==="sheet"&&!e.solo?`<span class="span2">${o(e.names.join(" + "))}</span>`:e.solo?`<span class="span2">${o(e.names[0])}</span>`:e.names.map((c,l)=>`<span><i class="dot" data-sleeper="${l}"></i>${o(c)}</span>`).join("")}</div>
      <div class="map-grid">${r}</div>
    </figure>`}function Te(e){return`<svg class="model-icon" viewBox="0 0 24 22" width="22" height="20" fill="currentColor" aria-hidden="true">${[...{1:"SZS",2:"ZSS",3:"ZZZ"}[e]].reverse().map((p,r)=>{let c=1+r*7;return p==="S"?`<rect x="1" y="${c}" width="22" height="5" rx="1.6"/>`:[0,1,2].map(l=>`<rect x="${1+l*7.67}" y="${c}" width="6.67" height="5" rx="1.6"/>`).join("")}).join("")}</svg>`}var O=(e,n)=>e.assets?.icons?.[n]?`<span class="icon" aria-hidden="true">${e.assets.icons[n]}</span>`:"";function Ee(e,n){s=n||he;let[m,p]=s.models[e.model],r=e.solo?[e.names[0]]:e.names,c=e.anonymous?s.title:e.solo?pe(s.madeFor.one,{a:r[0]}):pe(s.madeFor.two,{a:r[0],b:r[1]}),l=(e.sleeps||[]).slice(0,r.length).map((i,w)=>`<span><i class="dot" data-sleeper="${w}"></i>${o(r[w])}, ${o(s.sleeps[i]||i).toLowerCase()}</span>`).join(""),f=["coil",...[...new Set((e.solo?[e.sides[0]]:e.sides).flatMap(i=>i.foams))],e.top].map(i=>`<li><i class="swatch sq" style="background:${i==="coil"?u.coil.Firm:P(i===e.top?u.cover[i]:u[i],i===e.top?.5:.7)}"></i><div><strong>${o(s.materials[i])}</strong><span>${o(s.means[i])}</span></div></li>`).join(""),F=e.store?`<p class="store-name"><strong>${o(e.store.name)}</strong></p><p>${o(e.store.address)}<br>${o(e.store.city)}, ${o(e.store.region)} ${o(e.store.zip)}<br>${o(e.store.phone)}</p><p class="muted">${o(s.walkIn)}</p>`:`<p>${o(s.noStore)}</p>`;return`
<section class="page page-1">
  <div class="wash" aria-hidden="true"><i class="w1"></i><i class="w2"></i><i class="w3"></i></div>
  <header class="top">
    <div class="logo">${e.assets?.logoSvg||"together bed"}</div>
    <p class="kicker">${o(s.kicker)} \xB7 ${o(e.date)}</p>
  </header>

  <div class="hero">
    <p class="eyebrow">${o(c)}</p>
    <h1>${o(m)} <span class="model-tag">${Te(e.model)}<span>${o(p)}</span></span></h1>
    <p class="facts"><span class="chip">${o(s.tops[e.top])}</span><span class="chip">${o(s.sizes[e.size])}</span><span class="chip chip-quiet">${o(e.solo?s.sidesLine.one:s.sidesLine.two)}</span></p>
    ${l?`<p class="sleeps">${l}</p>`:""}
  </div>

  <div class="bed-art">${Fe(e)}</div>

  <div class="pattern mold sq">
    <div class="pattern-text">
      <p class="label">${o(s.pattern)}</p>
      <p class="code num">${o(e.code)}</p>
      <p class="note">${o(s.patternNote)}</p>
    </div>
    <div class="qr">${e.qrSvg||""}<span>${o(s.scan)}</span></div>
  </div>

  <section class="split">
    <h2>${o(s.splitTitle)}</h2>
    <div class="split-cols">
      <div class="split-col">${O(e,"support")}<div><h3>${o(s.support.title)}</h3><p>${o(s.support.body)}</p></div></div>
      <div class="split-col">${O(e,"comfort")}<div><h3>${o(s.comfort.title)}</h3><p>${o(s.comfort.body)}</p></div></div>
    </div>
    <p class="suit">${o(s.suit)}</p>
  </section>
  <footer class="foot"><span>together bed</span><span>${o(e.code)}</span><span>1 / 2</span></footer>
</section>

<section class="page page-2">
  <header class="top top-small">
    <div class="logo logo-small">${e.assets?.logoSvg||"together bed"}</div>
    <p class="kicker">${o(m)} \xB7 ${o(s.tops[e.top])} \xB7 ${o(s.sizes[e.size])} \xB7 ${o(e.code)}</p>
  </header>

  <section class="layers">
    <h2>${o(s.layersTitle)}</h2>
    <p class="muted">${o(s.layersIntro)}</p>
    <div class="maps">
      <div class="map-key" aria-hidden="true"><span class="key-spacer"></span>${s.zones.map(i=>`<span>${o(i)}</span>`).join("")}</div>
      <div class="map-row">${["top","comfort","support"].map(i=>Me(e,i)).join("")}</div>
    </div>
  </section>

  <section class="glossary">
    <h2>${o(s.materialsTitle)}</h2>
    <ul>${f}</ul>
  </section>

  <section class="next">
    <h2>${o(s.nextTitle)}</h2>
    <div class="next-grid">
      <ol class="steps">${s.steps.map(([i,w,$],x)=>`<li>${O(e,i)}<div><h3><span class="n">${x+1}</span>${o(w)}</h3><p>${o($)}</p></div></li>`).join("")}</ol>
      <div class="store mold sq">${O(e,"pin")}<div><p class="label">${o(s.storeTitle)}</p>${F}</div></div>
    </div>
  </section>

  <section class="privacy sq">
    ${O(e,"check")}
    <div><h3>${o(s.privacyTitle)}</h3><p>${o(e.anonymous?s.privacyAnonymous:s.privacy)}</p></div>
  </section>
  ${e.sampleNote?`<p class="sample-note">${o(e.sampleNote)}</p>`:""}
  <footer class="foot"><span>together bed</span><span>${o(e.link||"")}</span><span>2 / 2</span></footer>
</section>`}var Le=`
.fit-sheet {
  --apricot: #E8A875; --rose: #EB86A6; --mulberry: #8E2F5E; --honey: #78C2E8; --lilac: #D199CC; --sky: #78C2E8; --orchid: #D199CC;
  --cream: #FFF7F1; --linen: #F3E8DF; --ink: #231F20; --muted: #6E5A63;
  font-family: "Albert Sans", system-ui, sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact;
  font-size: 9.6pt; line-height: 1.38;
}
.fit-sheet * { box-sizing: border-box; }
.fit-sheet h1, .fit-sheet h2, .fit-sheet h3, .fit-sheet p, .fit-sheet ul, .fit-sheet ol, .fit-sheet figure { margin: 0; padding: 0; }
.fit-sheet .sq { border-radius: 14px; corner-shape: squircle; }
.fit-sheet .num { font-variant-numeric: tabular-nums; }
.fit-sheet .muted { color: var(--muted); }

.page { position: relative; width: 8.5in; height: 11in; overflow: hidden; background: var(--cream); padding: 0.5in 0.6in 0.55in; page-break-after: always; break-after: page; display: flex; flex-direction: column; }
.page:last-child { page-break-after: auto; break-after: auto; }

/* color fills the frame, behind everything, never the hero */
.wash { position: absolute; inset: 0; pointer-events: none; }
.wash i { position: absolute; border-radius: 38%; filter: blur(46px); opacity: 0.55; }
.wash .w1 { width: 4.6in; height: 4.2in; left: -1.2in; top: 2.2in; background: var(--apricot); opacity: 0.34; }
.wash .w2 { width: 4.4in; height: 4in; right: -1.4in; top: 1.4in; background: var(--rose); opacity: 0.26; }
.wash .w3 { width: 5in; height: 3in; right: 0.6in; top: 4.6in; background: var(--lilac); opacity: 0.3; }
.page > :not(.wash) { position: relative; }

.top { display: flex; justify-content: space-between; align-items: center; }
.logo svg { height: 26px; width: 106px; display: block; }
.logo-small svg { height: 18px; width: 73.5px; }
.kicker { font-size: 8.2pt; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); font-weight: 600; }

.hero { margin-top: 0.34in; }
.eyebrow { font-size: 10pt; font-weight: 600; color: var(--mulberry); }
.hero h1 { font-size: 38pt; line-height: 1.02; font-weight: 700; letter-spacing: -0.02em; margin-top: 4px; display: flex; align-items: center; gap: 14px; }
.model-tag { display: inline-flex; align-items: center; gap: 7px; font-size: 11pt; font-weight: 600; letter-spacing: 0; padding: 6px 12px 6px 10px; background: var(--linen); border-radius: 12px; corner-shape: squircle; box-shadow: 3px 3px 7px rgb(166 138 120 / 0.28), -3px -3px 7px rgb(255 255 255 / 0.9); }
.facts { display: flex; gap: 6px; margin-top: 12px; flex-wrap: wrap; align-items: center; }
.chip { font-size: 8.8pt; font-weight: 600; padding: 4px 10px; border-radius: 10px; corner-shape: squircle; background: var(--ink); color: #fff; }
.chip-quiet { background: transparent; color: var(--muted); font-weight: 500; padding-left: 4px; }
.sleeps { display: flex; gap: 18px; margin-top: 12px; font-size: 9pt; color: var(--muted); }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; background: #F7A980; margin-right: 6px; vertical-align: -0.5px; }
.dot[data-sleeper="1"] { background: #F09BB8; }

.bed-art { flex: 1; display: grid; place-items: center; min-height: 0; margin: 0.05in 0 0.08in; }
.sheet-bed { width: 100%; max-width: 6.9in; height: auto; max-height: 4.5in; }

.pattern { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 16px 20px; background: var(--linen); border-radius: 22px; corner-shape: squircle;
  box-shadow: 6px 6px 14px rgb(166 138 120 / 0.3), -6px -6px 14px rgb(255 255 255 / 0.95), inset 0 0 0 1px rgb(255 255 255 / 0.5); }
.label { font-size: 8pt; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; color: var(--muted); }
.pattern .code { font-size: 30pt; font-weight: 700; letter-spacing: 0.06em; line-height: 1.1; margin: 2px 0 4px; }
.pattern .note { max-width: 4.1in; color: var(--muted); font-size: 8.6pt; }
.qr { display: grid; justify-items: center; gap: 4px; font-size: 7.4pt; color: var(--muted); }
.qr svg { width: 1.05in; height: 1.05in; display: block; border-radius: 10px; }

.fit-sheet .split { margin-top: 0.2in; }
.split h2 { font-size: 15pt; font-weight: 700; letter-spacing: -0.01em; }
.fit-sheet .split-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 10px; }
.split-col { display: grid; grid-template-columns: 34px 1fr; gap: 10px; align-items: start; }
.split h3 { font-size: 10.4pt; font-weight: 700; margin-bottom: 2px; }
.split p { color: #3d3438; }
.fit-sheet .suit { margin-top: 12px; font-style: italic; color: var(--muted); }
.icon { display: block; width: 32px; height: 32px; }
.icon svg { width: 100%; height: 100%; display: block; color: var(--ink); }

.foot { position: absolute !important; left: 0.6in; right: 0.6in; bottom: 0.26in; display: flex; justify-content: space-between; font-size: 7.2pt; color: var(--muted); }

/* page 2 */
.page-2 { padding-top: 0.42in; }
.page-2 h2 { font-size: 15pt; font-weight: 700; letter-spacing: -0.01em; margin-bottom: 3px; }
.layers { margin-top: 0.26in; }
.maps { display: grid; grid-template-columns: 0.62in 1fr; gap: 6px; margin-top: 12px; }
.map-key { display: flex; flex-direction: column; font-size: 7.8pt; color: var(--muted); font-weight: 600; }
.map-key span { display: flex; align-items: center; height: 0.78in; margin-bottom: 5px; }
.map-key .key-spacer { height: 64px; margin: 0; }
.map-who { display: grid; grid-template-columns: 1fr 1fr; font-size: 8pt; font-weight: 700; padding: 0 2px 4px; }
.map-who span { text-align: center; }
.map-who .span2 { grid-column: 1 / -1; }
.map-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.map { display: grid; grid-template-rows: 46px 18px auto; }
.map figcaption { display: grid; align-content: end; padding-bottom: 6px; }
.map figcaption strong { font-size: 10.5pt; }
.map figcaption span { font-size: 7.8pt; color: var(--muted); }
.map-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(3, 0.78in); gap: 5px; }
.cell { display: grid; align-content: center; justify-items: center; text-align: center; padding: 6px; border-radius: 12px; corner-shape: squircle;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.6), 2px 3px 6px rgb(120 70 80 / 0.14); }
.cell b { font-size: 9.6pt; }
.cell span { font-size: 7.3pt; line-height: 1.2; }
.cell.is-sheet { border-radius: 16px; }
.cell.is-sheet b { font-size: 11pt; }
.cell.is-sheet span { font-size: 8pt; }
.glossary { margin-top: 0.24in; }
.glossary ul { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 22px; margin-top: 8px; }
.glossary li { display: grid; grid-template-columns: 22px 1fr; gap: 9px; align-items: start; }
.swatch { width: 22px; height: 22px; border-radius: 7px; display: block; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.6); }
.glossary strong { display: block; font-size: 9.2pt; }
.glossary span { color: #3d3438; font-size: 8.6pt; }

.next { margin-top: 0.24in; }
.next-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; margin-top: 10px; align-items: start; }
.steps { list-style: none; display: grid; gap: 10px; }
.steps li { display: grid; grid-template-columns: 32px 1fr; gap: 10px; align-items: start; }
.steps h3 { font-size: 10pt; font-weight: 700; display: flex; align-items: center; gap: 6px; }
.steps .n { display: inline-grid; place-items: center; width: 16px; height: 16px; border-radius: 5px; background: var(--ink); color: #fff; font-size: 7.6pt; }
.steps p { color: #3d3438; font-size: 8.8pt; }
.store { display: grid; grid-template-columns: 30px 1fr; gap: 10px; padding: 14px 16px; background: var(--linen); border-radius: 20px; corner-shape: squircle;
  box-shadow: 5px 5px 12px rgb(166 138 120 / 0.28), -5px -5px 12px rgb(255 255 255 / 0.95); }
.store .icon { width: 28px; height: 28px; }
.store p { font-size: 8.8pt; margin-top: 3px; }
.store .store-name { font-size: 10pt; margin-top: 4px; }

.privacy { margin-top: auto; margin-bottom: 0.18in; display: grid; grid-template-columns: 28px 1fr; gap: 10px; padding: 12px 16px; border-radius: 16px; corner-shape: squircle; background: rgb(183 163 217 / 0.22); }
.privacy .icon { width: 26px; height: 26px; }
.privacy h3 { font-size: 9.6pt; font-weight: 700; }
.privacy p { font-size: 8.4pt; color: #3d3438; }
.sample-note { font-size: 7pt; color: var(--muted); margin-top: -0.1in; margin-bottom: 0.1in; }
`,qe=`@page { size: letter; margin: 0; }
@media screen { .fit-sheet-host { position: absolute; left: -200vw; top: 0; width: 8.5in; visibility: hidden; } }
@media print { html, body { margin: 0 !important; padding: 0 !important; background: none !important; } body > :not(.fit-sheet-host) { display: none !important; } }`,de=["support","comfort","store","tune","box","pin","check"];async function Ae(e,{toRoot:n="../",words:m,qr:p}={}){let r=x=>fetch(Q(x)).then(v=>v.ok?v.text():"").catch(()=>""),[c,l,...S]=await Promise.all([r("img/logo.svg"),p?p(e.code).catch(()=>""):"",...de.map(x=>r(`img/icons/icon_${x}.svg`).then(v=>v.replace(/id="/g,`id="${x}-`).replace(/url\(#/g,`url(#${x}-`).replace(/href="#/g,`href="#${x}-`)))]),f=new URL(Q(`build/?code=${encodeURIComponent(e.code)}`),location.href).href.replace(/^https?:\/\//,""),F={...e,qrSvg:l,link:f,assets:{logoSvg:c.replace(/<\?xml[^>]*>/,"").replace(/<\/svg>\s*$/,'<use href="#wordmark"/></svg>'),icons:Object.fromEntries(de.map((x,v)=>[x,S[v]]))},date:e.date||new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})};document.querySelector(".fit-sheet-host")?.remove();let i=document.createElement("div"),w=document.createElement("style");i.className="fit-sheet-host",i.setAttribute("aria-hidden","true"),w.textContent=qe,i.attachShadow({mode:"open"}).innerHTML=`<style>${Le}</style><div class="fit-sheet">${Ee(F,m)}</div>`,document.head.append(w),document.body.append(i);let $=()=>{i.remove(),w.remove()};window.addEventListener("afterprint",$,{once:!0});try{await document.fonts?.ready}catch{}return await new Promise(x=>requestAnimationFrame(()=>requestAnimationFrame(x))),window.print(),i}export{u as COLORS,$e as FULLNESS,H as MODEL_LAYERS,Le as SHEET_CSS,he as WORDS,Fe as blockBedSvg,P as pieceColor,Ae as printSheet,Ee as sheetHtml};
