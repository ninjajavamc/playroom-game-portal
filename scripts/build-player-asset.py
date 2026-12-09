# Licensed full-body default. Blender background mode with auto-execution disabled.
import bpy, bmesh, math, os
from pathlib import Path
from mathutils import Vector, kdtree
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
source=Path(os.environ['TEMP'])/'city-base-characters/Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf'
bpy.ops.import_scene.gltf(filepath=str(source))
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
body=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
def material(name,color,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;return m
jacket=material('City jacket',(0.045,.065,.078),.87)
pants=material('City trousers',(.024,.029,.035),.92)
shoes=material('City shoes',(.014,.017,.021),.9)
hairmat=material('City short hair',(.032,.024,.019),.95)
for mat in bpy.data.materials:
 if mat.name.startswith('MI_Hair') and mat.use_nodes:mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.06,.035,.02,1)
body.data.materials.append(jacket);body.data.materials.append(pants);body.data.materials.append(shoes)
indices={jacket.name:len(body.data.materials)-3,pants.name:len(body.data.materials)-2,shoes.name:len(body.data.materials)-1}
# Split clean garment borders while retaining interpolated original rig weights.
original=[(v.co.copy(),[(g.group,g.weight) for g in v.groups]) for v in body.data.vertices];tree=kdtree.KDTree(len(original))
for i,(co,weights) in enumerate(original):tree.insert(co,i)
tree.balance();bm=bmesh.new();bm.from_mesh(body.data);inv=body.matrix_world.inverted()
for height in [.105,.92,1.555]:
 normal=(body.matrix_world.to_3x3().transposed()@Vector((0,0,1))).normalized();bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=inv@Vector((0,0,height)),plane_no=normal,clear_inner=False,clear_outer=False)
bm.to_mesh(body.data);bm.free()
for v in body.data.vertices:
 nearby=tree.find_n(v.co,4);total=0;weights={}
 for co,index,distance in nearby:
  factor=1/max(.000001,distance)**2;total+=factor
  for group,weight in original[index][1]:weights[group]=weights.get(group,0)+weight*factor
 for group in body.vertex_groups:group.remove([v.index])
 for group,weight in weights.items():body.vertex_groups[group].add([v.index],weight/total,'REPLACE')
clothes=body.vertex_groups.new(name='City clothing smoothing')
regions={}
for v in body.data.vertices:
 weights={}
 for group in v.groups:
  name=body.vertex_groups[group.group].name.lower()
  role='skin'
  if any(k in name for k in ['foot','ball_']):role='shoes'
  elif any(k in name for k in ['thigh','calf','pelvis']):role='pants'
  elif any(k in name for k in ['spine','clavicle','upperarm','lowerarm']):role='jacket'
  weights[role]=weights.get(role,0)+group.weight
 role=max(weights,key=weights.get) if weights else 'skin';height=(body.matrix_world@v.co).z
 if height>1.555 or (role=='skin' and any(any(k in body.vertex_groups[g.group].name.lower() for k in ['hand','thumb','index','middle','ring','pinky']) and g.weight>.3 for g in v.groups)):role='skin'
 elif height<.105:role='shoes'
 else:role='pants' if height<.92 else 'jacket'
 regions[v.index]=role
for poly in body.data.polygons:
 counts={r:sum(regions[i]==r for i in poly.vertices) for r in ['skin','jacket','pants','shoes']};role=max(counts,key=counts.get)
 height=sum((body.matrix_world@body.data.vertices[i].co).z for i in poly.vertices)/len(poly.vertices)
 hands=sum(any(any(k in body.vertex_groups[g.group].name.lower() for k in ['hand','thumb','index','middle','ring','pinky']) and g.weight>.3 for g in body.data.vertices[i].groups) for i in poly.vertices)
 if height>1.555 or hands>len(poly.vertices)/2:role='skin'
 elif height<.105:role='shoes'
 else:role='pants' if height<.92 else 'jacket'
 if role!='skin':poly.material_index=indices[{'jacket':jacket.name,'pants':pants.name,'shoes':shoes.name}[role]]
# Preserve the artist's original topology and skin weights; material regions do not cut holes.
# Hair is original geometry, weighted to the existing head, not a second primitive head.
verts=[];faces=[];rings=12;segments=32
for r in range(rings+1):
 theta=(r/rings)*math.pi*.52
 for s in range(segments):
  phi=s/segments*math.pi*2;x=.098*math.sin(theta)*math.cos(phi);y=.13*math.sin(theta)*math.sin(phi)+.016;z=1.69+.13*math.cos(theta)
  if y<0:z=max(z,1.755)
  verts.append((x,y,z))
for r in range(rings):
 for s in range(segments):
  a=r*segments+s;b=r*segments+(s+1)%segments;c=(r+1)*segments+(s+1)%segments;d=(r+1)*segments+s;faces.append((a,b,c,d))
mesh=bpy.data.meshes.new('City hair');mesh.from_pydata(verts,[],faces);mesh.materials.append(hairmat);hair=bpy.data.objects.new('City hair',mesh);bpy.context.collection.objects.link(hair)
g=hair.vertex_groups.new(name='Head');g.add(list(range(len(verts))),1,'REPLACE');mod=hair.modifiers.new('Head movement','ARMATURE');mod.object=rig
for poly in mesh.polygons:poly.use_smooth=True
for image in bpy.data.images:
 if image.size[0]>1024 or image.size[1]>1024:image.scale(min(1024,image.size[0]),min(1024,image.size[1]))
out=Path(__file__).resolve().parent.parent/'assets/people/player.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_apply=False,export_animations=False,export_cameras=False,export_lights=False)
print('PLAYER_ASSET',out)
