"""Copies the icon set from the design system into img/icons, without the embedded
content-credential block (it makes each file ten times bigger). Run after the icons change:
    python3 tools/copy-icons.py [folder with icon_*.svg]   then   npm run build"""
import glob, os, re, sys
source = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/design-system/icons"
target = os.path.join(os.path.dirname(__file__), "..", "img", "icons")
for path in glob.glob(os.path.join(source, "icon_*.svg")):
    svg = re.sub(r"<metadata>.*?</metadata>", "", open(path).read(), flags=re.S).replace(' xmlns:c2pa="http://c2pa.org/manifest"', "")
    open(os.path.join(target, os.path.basename(path)), "w").write(svg)
print("icons copied")
