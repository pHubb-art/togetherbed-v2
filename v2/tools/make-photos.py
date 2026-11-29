"""
Cuts the chosen photos to web sizes and writes data/photos.json.
Run from v2/ when photos are added or swapped:
    python3 tools/make-photos.py /path/to/site-assets
Each photo becomes two WebP files (800 and 1600 pixels wide) in img/photos/,
and pages pick them by the short key in data/photos.json (for example "l02-p").
File names keep the long search-friendly names the photos were delivered with.
"""
import glob, json, os, re, sys
from PIL import Image

SOURCE = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/site-assets"
WIDTHS = [800, 1600]

# Shot ids to bring in, by cover: p = Performance (blue top), n = Naturals (cream top)
CHOSEN = {
    "p": "l03 l02 daw dam dac daxc daxw b01 a08 a13 a12 l07 a09 l16 a06 l11 a03 l26 a18 k02b k07b k01 k05b k04 k12b k06 k09 k10 k08 k11 k03 a22 l22 l20 a15 l30b l18 l40 l36 l38 l34 l28 l13 l14 l12".split(),
    "n": "dbw dbm dbc dbxc dbxw l29 l27 l10n l08nb l02n l31b l39 l25 l37 l21 l19 l23 l33 l35 l06nb l03n".split(),
}
RENDERS = {"perf-exploded": "The bed opened up: cover, comfort blocks, coil cores and base", "nat-exploded": "The Naturals bed opened up, layer by layer",
           "inside": "Inside the bed: six comfort blocks over six coil cores", "perf-top": "The Performance top panel from above"}

def words(name):
    scene = re.sub(r"^together_bed_mattress_(naturals|performance)_cover_", "", name)
    scene = re.sub(r"^(lifestyle|craft|studio_product)_photo_|^depth_range_", "", scene)
    scene = re.sub(r"_[a-z0-9]+$", "", scene).replace("_", " ")
    return scene[:1].upper() + scene[1:]

def save(image, base):
    made = {}
    for width in WIDTHS:
        if image.width < width and width != WIDTHS[0]: continue
        sized = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        sized.save(f"img/photos/{base}-{width}.webp", "WEBP", quality=74, method=6)
        made[str(width)] = f"img/photos/{base}-{width}.webp"
    return made

photos = {"_note": "Written by tools/make-photos.py. Pages pick a photo by its key. To swap a photo, change the key a page uses, or rerun the tool with new files."}
for cover, ids in CHOSEN.items():
    cover_name = {"p": "performance", "n": "naturals"}[cover]
    for shot in ids:
        found = sorted(glob.glob(f"{SOURCE}/images/together_bed_mattress_{cover_name}_cover_*_{shot}.png"))
        if not found: print("missing", cover, shot); continue
        name = os.path.basename(found[0])[:-4]
        image = Image.open(found[0]).convert("RGB")
        photos[f"{shot}-{cover}"] = {"files": save(image, name), "width": image.width, "height": image.height, "alt": f"{words(name)}, together bed with the {cover_name.capitalize()} cover"}
for key, alt in RENDERS.items():
    image = Image.open(f"{SOURCE}/bed-refs-v2/{key}.png").convert("RGB")
    photos[key] = {"files": save(image, f"together_bed_render_{key.replace('-', '_')}"), "width": image.width, "height": image.height, "alt": alt}
json.dump(photos, open("data/photos.json", "w"), indent=1)
print(len(photos) - 1, "photos written")
