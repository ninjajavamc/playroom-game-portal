# Blender --background --factory-startup --disable-autoexec --python scripts/build-ramp-car.py
# Official user-downloaded Ramp Car by overheat (CC BY 4.0).
import bpy, os
from pathlib import Path
source=Path(os.environ['TEMP'])/'city-sketchfab-import/ramp-car/ramp car.blend'
bpy.ops.wm.open_mainfile(filepath=str(source),use_scripts=False)
for obj in list(bpy.data.objects):
    if obj.type!='MESH' or obj.name=='Plane': bpy.data.objects.remove(obj,do_unlink=True)
for obj in bpy.data.objects:
    obj.hide_set(False);obj.hide_render=False
for mat in bpy.data.materials:
    if not mat.use_nodes: continue
    for node in mat.node_tree.nodes:
        if node.type=='BSDF_PRINCIPLED':
            c=node.inputs['Base Color'].default_value
            dark=max(c[:3])<.045
            node.inputs['Roughness'].default_value=.88 if dark else .32
            node.inputs['Metallic'].default_value=0 if dark else .6
out=Path(__file__).resolve().parent.parent/'assets/sketchfab';out.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out/'ramp-car.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False)
