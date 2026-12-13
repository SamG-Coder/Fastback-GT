"""Render a ground shadow from the actual geometry with an overhead orthographic camera."""
from pathlib import Path
import bpy
import bl_shape
import _bl_cli

assert not bl_shape.preflight()["risks"]
s = bpy.context.scene
for o in s.objects:
    o.visible_camera = False
    o.visible_diffuse = True
    o.visible_glossy = False
    if any(slot.material.name == "Triplex" for slot in o.material_slots if slot.material):
        o.visible_shadow = False
bpy.ops.mesh.primitive_plane_add(size=16, location=(0,0,-.001))
m = bpy.data.materials.new("Matte")
m.use_nodes = True
tree = m.node_tree
surf = tree.nodes.new("ShaderNodeBsdfDiffuse")
surf.inputs["Color"].default_value = (.85,.85,.85,1.)
tree.links.new(surf.outputs[0], tree.nodes.get("Material Output").inputs[0])
bpy.context.object.data.materials.append(m)
s.world = bpy.data.worlds.new("White")
s.world.use_nodes = True
s.world.node_tree.nodes.get("Background").inputs[0].default_value = (1,1,1,1)
s.world.node_tree.nodes.get("Background").inputs[1].default_value = 1.18
bpy.ops.object.camera_add(location=(0,0,5))
s.camera = bpy.context.object
s.camera.data.type = "ORTHO"
s.camera.data.ortho_scale = 8
s.render.engine = "CYCLES"
s.cycles.samples = 112
s.cycles.use_denoising = True
s.cycles.max_bounces = 1
s.view_settings.view_transform = "Standard"
s.view_settings.look = "None"
s.render.resolution_percentage = 100
s.render.resolution_x = 1536
s.render.resolution_y = 1152
s.render.image_settings.file_format = "PNG"
s.render.image_settings.color_mode = "BW"
s.render.image_settings.color_depth = "8"
out = Path(__file__).resolve().parents[1]/"public"/"ground.png"
print(_bl_cli.file_action("render",out))
