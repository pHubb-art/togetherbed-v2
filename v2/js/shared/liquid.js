/**
 * Liquid glass. Adds one small SVG filter (#liquid) that bends whatever is behind a glass pane,
 * the way thick glass does. Only Chromium can use an SVG filter as a backdrop today, so only it
 * gets the "can-refract" class; css/components.css gives every other browser a light frost.
 */
const chromium = !!window.chrome || /Chrome\//.test(navigator.userAgent) && !/Edg\/|OPR\//.test(navigator.userAgent) || /Edg\//.test(navigator.userAgent);
if (chromium && CSS.supports("backdrop-filter", "blur(1px)")) {
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="liquid" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.011 0.016" numOctaves="2" seed="7" result="waves"/>
    <feGaussianBlur in="waves" stdDeviation="3" result="soft"/>
    <feDisplacementMap in="SourceGraphic" in2="soft" scale="34" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.6"/>
  </filter></svg>`);
  document.documentElement.classList.add("can-refract");
}
