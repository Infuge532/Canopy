"""Writes data/characters/custom/standin.glb, a plain blocky test person.

It stands in for a MetaHuman while the drop-in character loader is tested.
On purpose it is modelled in centimetres (178 units tall, like an Unreal
export) and its Walk clip carries root motion, so the loader's height fit
and in-place locking both get exercised. Front faces +Z (glTF forward).

Usage: python3 make_standin.py OUTPUT.glb
"""
import json, math, struct, sys

# Bones: name, parent index, head position (cm, model space)
BONES = [
    ("root", -1, (0, 0, 0)),
    ("pelvis", 0, (0, 95, 0)),
    ("spine", 1, (0, 120, 0)),
    ("head", 2, (0, 152, 0)),
    ("thigh_l", 1, (10, 92, 0)),
    ("thigh_r", 1, (-10, 92, 0)),
    ("upperarm_l", 2, (22, 145, 0)),
    ("upperarm_r", 2, (-22, 145, 0)),
]
# Boxes: centre, size, bone
BOXES = [
    ((0, 120, 0), (36, 52, 20), 2),     # torso
    ((0, 98, 0), (32, 14, 18), 1),      # hips
    ((0, 164, 0), (20, 26, 22), 3),     # head
    ((0, 166, 11.5), (8, 4, 2), 3),     # nose block shows the front
    ((10, 46, 0), (13, 92, 14), 4),     # leg l
    ((-10, 46, 0), (13, 92, 14), 5),    # leg r
    ((25, 118, 0), (9, 52, 9), 6),      # arm l
    ((-25, 118, 0), (9, 52, 9), 7),     # arm r
]

def box(c, s, bone):
    cx, cy, cz = c; hx, hy, hz = (v / 2 for v in s)
    faces = [((1,0,0),[(1,-1,-1),(1,1,-1),(1,1,1),(1,-1,1)]),((-1,0,0),[(-1,-1,1),(-1,1,1),(-1,1,-1),(-1,-1,-1)]),
             ((0,1,0),[(-1,1,-1),(-1,1,1),(1,1,1),(1,1,-1)]),((0,-1,0),[(-1,-1,1),(-1,-1,-1),(1,-1,-1),(1,-1,1)]),
             ((0,0,1),[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]),((0,0,-1),[(1,-1,-1),(-1,-1,-1),(-1,1,-1),(1,1,-1)])]
    pos, nor, idx = [], [], []
    for n, corners in faces:
        base = len(pos)
        for x, y, z in corners:
            pos.append((cx + x * hx, cy + y * hy, cz + z * hz)); nor.append(n)
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    return pos, nor, idx, bone

pos, nor, joints, weights, idx = [], [], [], [], []
for c, s, b in BOXES:
    p, n, i, bone = box(c, s, b)
    off = len(pos)
    pos += p; nor += n; idx += [off + k for k in i]
    joints += [(bone, 0, 0, 0)] * len(p); weights += [(1, 0, 0, 0)] * len(p)

def quat(axis, deg):
    a = math.radians(deg) / 2
    s = math.sin(a)
    return (axis[0] * s, axis[1] * s, axis[2] * s, math.cos(a))

FPS = 30
def frames(seconds):
    n = int(seconds * FPS)
    return [k / FPS for k in range(n + 1)]

clips = {}
t = frames(2.0)
clips["Idle"] = [("spine", "rotation", t, [quat((0, 0, 1), 3 * math.sin(math.tau * k / 2)) for k in t]),
                 ("head", "rotation", t, [quat((0, 1, 0), 8 * math.sin(math.tau * k / 2)) for k in t])]
t = frames(1.0)
clips["Walk"] = [("thigh_l", "rotation", t, [quat((1, 0, 0), 25 * math.sin(math.tau * k)) for k in t]),
                 ("thigh_r", "rotation", t, [quat((1, 0, 0), -25 * math.sin(math.tau * k)) for k in t]),
                 ("upperarm_l", "rotation", t, [quat((1, 0, 0), -18 * math.sin(math.tau * k)) for k in t]),
                 ("upperarm_r", "rotation", t, [quat((1, 0, 0), 18 * math.sin(math.tau * k)) for k in t]),
                 # Root motion: 125 cm forward per second, like an engine export.
                 ("root", "translation", t, [(0, 0, 125 * k) for k in t])]
t = frames(1.5)
clips["Wave"] = [("upperarm_r", "rotation", t, [quat((0, 0, 1), -150 * math.sin(math.pi * k / 1.5) + 12 * math.sin(math.tau * 3 * k)) for k in t])]

blob = bytearray()
views, accessors = [], []
def add(data_bytes, target=None):
    while len(blob) % 4: blob.append(0)
    views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data_bytes), **({"target": target} if target else {})})
    blob.extend(data_bytes)
    return len(views) - 1
def acc(fmt, comp, typ, rows, count, target=None, minmax=False):
    flat = [v for r in rows for v in (r if isinstance(r, tuple) else (r,))]
    view = add(struct.pack("<" + fmt * len(flat), *flat), target)
    a = {"bufferView": view, "componentType": comp, "count": count, "type": typ}
    if minmax:
        width = len(rows[0]) if isinstance(rows[0], tuple) else 1
        a["min"] = [min(r[i] if width > 1 else r for r in rows) for i in range(width)] if width > 1 else [min(rows)]
        a["max"] = [max(r[i] if width > 1 else r for r in rows) for i in range(width)] if width > 1 else [max(rows)]
    accessors.append(a)
    return len(accessors) - 1

A_POS = acc("f", 5126, "VEC3", pos, len(pos), 34962, True)
A_NOR = acc("f", 5126, "VEC3", nor, len(nor), 34962)
A_JNT = acc("B", 5121, "VEC4", joints, len(joints), 34962)
A_WGT = acc("f", 5126, "VEC4", [tuple(float(x) for x in w) for w in weights], len(weights), 34962)
A_IDX = acc("H", 5123, "SCALAR", idx, len(idx), 34963)

# Nodes: bones use local offsets from their parent.
nodes = []
for name, parent, head in BONES:
    ph = BONES[parent][2] if parent >= 0 else (0, 0, 0)
    nodes.append({"name": name, "translation": [head[i] - ph[i] for i in range(3)], "children": []})
for i, (_, parent, _) in enumerate(BONES):
    if parent >= 0: nodes[parent]["children"].append(i)
for n in nodes:
    if not n["children"]: del n["children"]
ibms = []
for _, _, h in BONES:
    ibms.append((1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -h[0], -h[1], -h[2], 1))
A_IBM = acc("f", 5126, "MAT4", [tuple(float(v) for v in m) for m in ibms], len(ibms))
nodes.append({"name": "StandIn", "mesh": 0, "skin": 0})
mesh_node = len(nodes) - 1
nodes.append({"name": "StandInRig", "children": [0, mesh_node]})
rig = len(nodes) - 1

bone_index = {b[0]: i for i, b in enumerate(BONES)}
animations = []
for clip, tracks in clips.items():
    samplers, channels = [], []
    for bone, path, times, values in tracks:
        ti = acc("f", 5126, "SCALAR", times, len(times), None, True)
        vi = acc("f", 5126, "VEC4" if path == "rotation" else "VEC3", [tuple(float(x) for x in v) for v in values], len(values))
        samplers.append({"input": ti, "output": vi, "interpolation": "LINEAR"})
        channels.append({"sampler": len(samplers) - 1, "target": {"node": bone_index[bone], "path": path}})
    animations.append({"name": clip, "samplers": samplers, "channels": channels})

gltf = {
    "asset": {"version": "2.0", "generator": "Canopy make_standin.py"},
    "scene": 0, "scenes": [{"nodes": [rig]}], "nodes": nodes,
    "meshes": [{"name": "StandIn", "primitives": [{"attributes": {"POSITION": A_POS, "NORMAL": A_NOR, "JOINTS_0": A_JNT, "WEIGHTS_0": A_WGT}, "indices": A_IDX, "material": 0}]}],
    "materials": [{"name": "StandIn grey", "pbrMetallicRoughness": {"baseColorFactor": [.62, .6, .56, 1], "metallicFactor": 0, "roughnessFactor": .85}}],
    "skins": [{"name": "StandInRig", "joints": list(range(len(BONES))), "inverseBindMatrices": A_IBM, "skeleton": 0}],
    "animations": animations, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": 0}],
}
while len(blob) % 4: blob.append(0)
gltf["buffers"][0]["byteLength"] = len(blob)
js = json.dumps(gltf, separators=(",", ":")).encode()
js += b" " * ((4 - len(js) % 4) % 4)
out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
out += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
open(sys.argv[1], "wb").write(out)
print("Wrote", sys.argv[1], len(out), "bytes")
