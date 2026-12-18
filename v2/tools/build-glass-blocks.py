"""Turn models-src glass blocks (the GLB exported from Blender) into models/glass-blocks.json: plain lists the page
reads without a glTF loader. Positions are in inches. Run: python3 tools/build-glass-blocks.py"""
import json, struct, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
data = (root / "models" / "glass-blocks.glb").read_bytes()
size = struct.unpack("<I", data[12:16])[0]
gltf = json.loads(data[20:20 + size]); blob = data[20 + size + 8:]
KINDS = {"coil_block": "coil", "comfort_block": "comfort", "cover": "top", "base": "base"}
WIDTH = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}
FORMAT = {5126: "f", 5123: "H", 5125: "I", 5121: "B"}
def read(index):
    acc = gltf["accessors"][index]; view = gltf["bufferViews"][acc["bufferView"]]
    n = acc["count"] * WIDTH[acc["type"]]; fmt = FORMAT[acc["componentType"]]
    start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    return list(struct.unpack_from("<%d%s" % (n, fmt), blob, start))
out = {}
for mesh in gltf["meshes"]:
    prim = mesh["primitives"][0]; attrs = prim["attributes"]
    piece = {"position": [round(v / 0.0254, 3) for v in read(attrs["POSITION"])],
             "normal": [round(v, 3) for v in read(attrs["NORMAL"])], "index": read(prim["indices"])}
    if "TEXCOORD_0" in attrs: piece["uv"] = [round(v, 4) for v in read(attrs["TEXCOORD_0"])]
    out[KINDS[mesh["name"]]] = piece
(root / "models" / "glass-blocks.json").write_text(json.dumps(out, separators=(",", ":")))
print({k: len(v["index"]) // 3 for k, v in out.items()})
