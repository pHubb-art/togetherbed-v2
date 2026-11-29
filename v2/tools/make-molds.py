"""
Writes css/mold.css: the three molded surfaces every soft control is cut from.
Run from v2/ only if the linen color or the shadows change:
    python3 tools/make-molds.py

Why pictures and not box-shadow: the site allows squircle corners only, and Safari and
Firefox cannot yet round a box into a squircle. So each surface is a small drawing of a
squircle with its soft shadows already on it, stretched to fit any control (a "9-slice").
It looks the same in every browser and costs no extra work while scrolling.

The drawing is 220 units wide: a 100-unit squircle with 60 units of room around it for the
shadow. A control's corner size (--sq-r) equals 40 units of the drawing.
"""
import re, urllib.parse

LINEN, INK = "#f3e8df", "#231f20"
path = re.search(r'<path d="([^"]+)"', open("img/squircle.svg").read()).group(1)
shape = f'<path transform="translate(60 60)" d="{path}"'

def svg(fill, filters, use):
    body = f'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220"><defs>{filters}</defs>{shape} fill="{fill}" filter="url(#{use})"/></svg>'
    return "url(\"data:image/svg+xml," + urllib.parse.quote(body, safe="/:=' ()") + "\")"

raised = '<filter id="r" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="-13" dy="-13" stdDeviation="13" flood-color="#fff" flood-opacity=".95"/><feDropShadow dx="14" dy="14" stdDeviation="14" flood-color="#a07862" flood-opacity=".42"/></filter>'
ink = '<filter id="k" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="-10" dy="-10" stdDeviation="11" flood-color="#fff" flood-opacity=".95"/><feDropShadow dx="13" dy="16" stdDeviation="13" flood-color="#3c1e14" flood-opacity=".4"/></filter>'
def inner(dx, color, opacity, name):
    return (f'<feFlood flood-color="{color}" flood-opacity="{opacity}"/><feComposite in2="SourceAlpha" operator="out"/>'
            f'<feGaussianBlur stdDeviation="11"/><feOffset dx="{dx}" dy="{dx}"/><feComposite in2="SourceAlpha" operator="in" result="{name}"/>')
pressed = ('<filter id="p" x="-60%" y="-60%" width="220%" height="220%">' + inner(11, "#a07862", ".5", "dark") + inner(-11, "#fff", ".95", "light")
           + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge></filter>')

css = f'''/* Written by tools/make-molds.py. Change the shadows there, not here.
   The molded surfaces of the soft interface: a squircle with its shadows drawn on. */
:root {{
  --mold-raised: {svg(LINEN, raised, "r")};
  --mold-pressed: {svg(LINEN, pressed, "p")};
  --mold-ink: {svg(INK, ink, "k")};
}}

/* Every molded control is cut from one of those drawings. Its corner size is --sq-r.
   Add class "mold" to mold anything else; "is-pressed" pushes it into the surface. */
:is(.mold, .btn, .choice, .seg-row, .tile, .menu-button, .pill, .field input, .field select, .field textarea, .well) {{
  --mold: var(--mold-raised);
  border: 0 solid transparent;
  border-image: var(--mold) 100 fill / calc(var(--sq-r, 18px) * 2.5) / calc(var(--sq-r, 18px) * 1.5) stretch;
  background: none;
  border-radius: 0;
  -webkit-mask-box-image: none;
}}
:is(.mold, .choice, .menu-button).is-pressed, .choice:has(input:checked), .choice:active,
.field input, .field select, .field textarea, .well.well, .pill.pill {{ --mold: var(--mold-pressed); }}
/* The doubled class names only make these rules win over the list above. */
.btn.btn {{ --mold: var(--mold-ink); }}
.btn.btn-quiet, .pill.pill-honey {{ border-image: none; }}
/* The same cut for small parts that cannot be in the list (set --mold on them). */
.mold-part {{ border: 0 solid transparent; border-image: var(--mold, var(--mold-pressed)) 100 fill / calc(var(--sq-r, 12px) * 2.5) / calc(var(--sq-r, 12px) * 1.5) stretch; }}
@media (prefers-contrast: more) {{
  :is(.mold, .choice, .seg-row, .tile, .menu-button, .field input, .field select, .field textarea, .well) {{ outline: 1px solid var(--text); outline-offset: -1px; }}
}}
'''
open("css/mold.css", "w").write(css)
print(len(css), "bytes")
