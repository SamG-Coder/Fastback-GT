"""Run with BlenderCLI on a freshly opened copy of the Fastback GT scene."""
from pathlib import Path
import bpy
import bl_shape

here = Path(__file__).resolve().parents[1] / "work"
here.mkdir(exist_ok=True)
scene = bpy.context.scene
assert not bl_shape.preflight()["risks"]
assert len([o for o in scene.objects if o.type == "MESH"]) == 552
assert all(o.type in ("MESH", "CURVE", "EMPTY") for o in scene.objects)
# Replace Cycles-only procedural networks in memory with their material factors.
# The viewer supplies a physical coating and transparent glass in real time.
for mat in bpy.data.materials:
    tree = mat.node_tree
    if not tree:
        continue
    tree.nodes.clear()
    dst = tree.nodes.new("ShaderNodeOutputMaterial")
    surf = tree.nodes.new("ShaderNodeBsdfPrincipled")
    surf.inputs["Base Color"].default_value = mat.diffuse_color
    surf.inputs["Roughness"].default_value = mat.roughness
    surf.inputs["Metallic"].default_value = mat.metallic
    if mat.name == "Triplex":
        surf.inputs["Alpha"].default_value = .16
        mat.surface_render_method = "BLENDED"
    tree.links.new(surf.outputs[0], dst.inputs["Surface"])
for obj in scene.objects:
    if obj.type == "EMPTY":
        obj.name = obj.name.replace(" • hinge", " hinge")
    if obj.type == "CURVE":
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        with bpy.context.temp_override(selected_editable_objects=[obj]):
            bpy.ops.object.convert(target="MESH")
assert all(o.type in ("MESH","EMPTY") for o in scene.objects)
assert bpy.ops.export_scene.gltf(
    filepath=str(here / "original.glb"), export_format="GLB", export_apply=True,
    export_materials="EXPORT", export_texcoords=False, export_normals=True,
    export_animations=False, export_cameras=False, export_lights=False, export_yup=True,
) == {"FINISHED"}
