"""Blender helper for a MetaHuman headed to Canopy. Run it in Blender's
Scripting tab after importing the body, face, clothing and hair FBX files.

Select every mesh of the character, then the body armature LAST (so it is the
active object), and press Run Script. It:
  1. Moves each selected mesh onto the body armature (the face FBX brings its
     own skeleton; the game only keeps the body one).
  2. Folds face-only bone weights (FACIAL_*, and any bone the body armature
     lacks) into the "head" bone, so the face follows the head.
  3. Keeps at most 4 bone influences per vertex and normalizes them.
  4. Prints the triangle count. Set TARGET_TRIANGLES to have it decimate.
Hair, brow and lash materials are switched to alpha clipping by the game
itself, so they need nothing here.

Check the result in Pose Mode before exporting. Undo (Ctrl+Z) reverts it.
"""
import bpy

TARGET_TRIANGLES = 0      # e.g. 40000 for a close-up character; 0 = leave as is
HEAD_BONE = "head"        # MetaHuman body skeleton name for the head bone
HAIR_WORDS = ("hair", "brow", "lash", "beard", "fuzz", "groom", "cards")

rig = bpy.context.active_object
meshes = [o for o in bpy.context.selected_objects if o.type == "MESH"]
if not rig or rig.type != "ARMATURE":
    raise SystemExit("Select the meshes, then the body armature last so it is active.")
bones = {b.name for b in rig.data.bones}
if HEAD_BONE not in bones:
    raise SystemExit(f'The active armature has no "{HEAD_BONE}" bone. Is it the body armature?')

def triangles(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

for o in meshes:
    # 1. One armature for everything.
    for m in [m for m in o.modifiers if m.type == "ARMATURE"]:
        m.object = rig
    if not any(m.type == "ARMATURE" for m in o.modifiers):
        o.modifiers.new("Armature", "ARMATURE").object = rig
    world = o.matrix_world.copy()
    o.parent = rig
    o.matrix_world = world

    # 2. Fold unknown groups into the head.
    head = o.vertex_groups.get(HEAD_BONE) or o.vertex_groups.new(name=HEAD_BONE)
    strays = [g for g in o.vertex_groups if g.name not in bones]
    stray_index = {g.index for g in strays}
    for v in o.data.vertices:
        extra = sum(e.weight for e in v.groups if e.group in stray_index)
        if extra > 0:
            head.add([v.index], extra, "ADD")
    for g in strays:
        o.vertex_groups.remove(g)

    # 3. Four influences, normalized.
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.vertex_groups:
        bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
        bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)

total = sum(triangles(o) for o in meshes)
print(f"Character triangles before decimate: {total}")

# 4. Optional decimate, shared evenly across meshes.
if TARGET_TRIANGLES and total > TARGET_TRIANGLES:
    ratio = TARGET_TRIANGLES / total
    for o in meshes:
        if any(w in o.name.lower() for w in HAIR_WORDS):
            continue  # hair cards break when decimated; pick a lower card LOD instead
        d = o.modifiers.new("Canopy decimate", "DECIMATE")
        d.ratio = ratio
        # Keep the armature last so skinning sees the reduced mesh.
        while o.modifiers.find(d.name) > 0:
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_move_up(modifier=d.name)
    print(f"Added Decimate at {ratio:.2f}. Export with Apply Modifiers on.")

bpy.ops.object.select_all(action="DESELECT")
for o in meshes + [rig]:
    o.select_set(True)
bpy.context.view_layer.objects.active = rig
print("Done. Check the face in Pose Mode, then export glTF Binary (.glb).")
