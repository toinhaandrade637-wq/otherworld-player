"""Offline reference path for the same EP05 meshes. Blender 4.3 / Cycles."""
import bpy, math, os, json, sys, numpy as np
from pathlib import Path
from mathutils import Vector
root,id,*args=sys.argv[sys.argv.index('--')+1:]
root=Path(root).resolve()
W=int(args[0]) if args else 1600
samples=int(args[1]) if len(args)>1 else 16
meta=json.loads((root/(id+'.json')).read_text())
def pos(a):return Vector((a[0],-a[2],a[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=samples
s.cycles.adaptive_threshold=.043
s.cycles.adaptive_min_samples=min(samples,8)
s.cycles.use_adaptive_sampling=True
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.cycles.volume_bounces=1
s.cycles.volume_step_rate=2
s.cycles.sample_clamp_indirect=6
s.cycles.use_denoising=bool(os.environ.get('DENOISE_EP05'))
s.render.resolution_percentage=100
s.render.resolution_x=W
s.render.resolution_y=round(W*9/16)
s.render.filepath=str(root/(id+'.png'))
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=.14
s.world=bpy.data.worlds.new('Copper sky')
def tree(m):
 m.use_nodes=True
 t=m.node_tree;t.nodes.clear()
 def node(s):return t.nodes.new('ShaderNode'+s)
 def link(a,b):t.links.new(a,b)
 return node,link
N,L=tree(s.world)
out=N('OutputWorld');bg=N('Background');sky=N('TexSky')
sky.sky_type='NISHITA'
sky.sun_elevation=math.radians(33);sky.sun_rotation=math.radians(35);sky.sun_disc=False
sky.air_density=1.15;sky.dust_density=2.2
bg.inputs['Strength'].default_value=.53
L(sky.outputs[0],bg.inputs[0]);L(bg.outputs[0],out.inputs[0])
def obj(name,data):
 o=bpy.data.objects.new(name,data);s.collection.objects.link(o);return o
cam=obj('EP05 '+id,bpy.data.cameras.new('35mm'))
s.camera=cam;cam.location=pos(meta['eye'])
cam.rotation_euler=(pos(meta['look'])-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.angle=2*math.atan(math.tan(math.radians(meta['fov'])*.5)*16/9)
cam.data.clip_end=1350;cam.data.clip_start=.038
sun=obj('Raking sun',bpy.data.lights.new('Sun','SUN'))
sun.data.color=(1,.807,.573);sun.data.energy=5.95;sun.data.angle=.032
sun.rotation_euler=Vector((-.9,.52,-.69)).to_track_quat('-Z','Y').to_euler()
ims={}
def mat(m):
 name=m['label'] or 'Prop'
 ma=bpy.data.materials.new(name);n,l=tree(ma);o=n('OutputMaterial');p=n('BsdfPrincipled')
 l(p.outputs[0],o.inputs['Surface'])
 def feed(x,y):
  if hasattr(x,'node'):l(x,y)
  else:y.default_value=x
 def mul(x,y):
  nd=n('Math');nd.operation='MULTIPLY';feed(x,nd.inputs[0]);feed(y,nd.inputs[1]);return nd.outputs[0]
 def rgb(x,y):
  nd=n('MixRGB');nd.blend_type='MULTIPLY';nd.inputs[0].default_value=1;feed(x,nd.inputs[1]);feed(y,nd.inputs[2]);return nd.outputs[0]
 def tex(t,linear=False):
  key=t['name'],linear
  if key not in ims:
   im=bpy.data.images.load(str(root/t['name']));ims[key]=im
   if linear:im.colorspace_settings.name='Non-Color'
  nt=n('TexImage');nt.image=ims[key]
  if t['flip']:
   v=n('VectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=(1,-1,1)
   l(n('TexCoord').outputs['UV'],v.inputs[0]);l(v.outputs[0],nt.inputs[0])
  return nt.outputs[0]
 def channel(t,i=0):
  a=n('SeparateXYZ');l(tex(t,True),a.inputs[0]);return a.outputs[i]
 vc=n('VertexColor');vc.layer_name='Tint'
 bc=rgb(vc.outputs[0],[*m['base'],1])
 if m['map']:bc=rgb(bc,tex(m['map']))
 feed(bc,p.inputs['Base Color'])
 metal=m.get('metal',0);rough=m.get('rough',.67)
 feed(metal,p.inputs['Metallic'])
 if m.get('roughMap'):rough=mul(rough,channel(m['roughMap'],1))
 feed(rough,p.inputs['Roughness'])
 if m['relief']:
  b=n('Bump');b.inputs['Distance'].default_value=.007 if metal>.4 else .048
  b.inputs['Strength'].default_value=.27 if metal>.4 else .6
  l(channel(m['relief']),b.inputs['Height']);l(b.outputs[0],p.inputs['Normal'])
 if m['normal']:
  b=n('NormalMap');b.inputs['Strength'].default_value=.35
  l(tex(m['normal'],True),b.inputs['Color']);l(b.outputs[0],p.inputs['Normal'])
 if m.get('glow') and sum(m['glow'])>0:
  feed([*m['glow'],1],p.inputs['Emission Color']);feed(m['gain']*1.65,p.inputs['Emission Strength'])
 if m['alpha']<1:
  feed(.61,p.inputs['Transmission Weight']);feed(.16,p.inputs['Roughness'])
 return ma
with (root/(id+'.bin')).open('rb') as f:
 for m in meta['materials']:
  c=m['count'];k=m['idx']
  a=np.fromfile(f,dtype='<f4',count=c*11).reshape((c,11))
  ix=np.fromfile(f,dtype='<i4',count=k)
  mesh=bpy.data.meshes.new(m['label'] or 'Fabricated')
  mesh.vertices.add(c);mesh.vertices.foreach_set('co',a[:,:3].ravel())
  mesh.loops.add(k);mesh.loops.foreach_set('vertex_index',ix)
  mesh.polygons.add(k//3);mesh.polygons.foreach_set('loop_start',np.arange(0,k,3,dtype='i4'))
  mesh.update(calc_edges=True)
  uv=mesh.uv_layers.new();uv.data.foreach_set('uv',a[ix,6:8].ravel())
  ca=mesh.color_attributes.new('Tint','FLOAT_COLOR','POINT')
  cols=np.ones((c,4),dtype='f4');cols[:,:3]=a[:,8:];ca.data.foreach_set('color',cols.ravel())
  mesh.normals_split_custom_set_from_vertices(a[:,3:6].tolist())
  mesh.polygons.foreach_set('use_smooth',np.ones(k//3,dtype=bool))
  mesh.materials.append(mat(m));obj(mesh.name,mesh)
# Bounded, noise-modulated steam. The kernel is zero at the sphere wall.
vmat=bpy.data.materials.new('Water vapour');N,L=tree(vmat)
vo=N('OutputMaterial');vol=N('VolumeScatter');vol.inputs['Color'].default_value=(.93,.953,1,1);vol.inputs['Anisotropy'].default_value=.32
L(vol.outputs[0],vo.inputs['Volume'])
t=N('TexCoord');noise=N('TexNoise');noise.inputs['Scale'].default_value=3.35
noise.inputs['Detail'].default_value=4;L(t.outputs['Generated'],noise.inputs[0])
distance=N('VectorMath');distance.operation='DISTANCE';distance.inputs[1].default_value=(.5,.5,.5)
L(t.outputs['Generated'],distance.inputs[0])
sub=N('Math');sub.operation='SUBTRACT';sub.use_clamp=True
L(noise.outputs['Fac'],sub.inputs[0]);L(distance.outputs['Value'],sub.inputs[1])
mix=N('Math');mix.operation='MULTIPLY';mix.inputs[1].default_value=.74
L(sub.outputs[0],mix.inputs[0]);L(mix.outputs[0],vol.inputs['Density'])
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1)
first=bpy.context.object;gas=first.data;gas.materials.append(vmat);bpy.data.objects.remove(first,do_unlink=True)
for a,r,opacity in meta['steam']:
 if r<.25 or (pos(a)-cam.location).length>200:continue
 cloud=obj('Vapour',gas);cloud.scale=(.56*r,.52*r,.5*r);cloud.location=pos(a)
# Depth dependent aerial perspective; reserve real volumes for local vapour.
s.use_nodes=True;ct=s.node_tree;ct.nodes.clear()
s.view_layers[0].use_pass_z=True
def comp(key):return ct.nodes.new('CompositorNode'+key)
r=comp('RLayers');m=comp('MapRange');m.use_clamp=True
m.inputs[1].default_value=6;m.inputs[2].default_value=348;m.inputs[3].default_value=0;m.inputs[4].default_value=.48
def link(x,y):ct.links.new(x,y)
link(r.outputs['Depth'],m.inputs[0])
# On builds without OIDN, use a short, edge-preserving compositor filter.
beauty=r.outputs[0]
if not s.cycles.use_denoising:
 bilateral=comp('Bilateralblur');bilateral.iterations=1;bilateral.sigma_space=2.5;bilateral.sigma_color=.26
 link(beauty,bilateral.inputs[0]);link(beauty,bilateral.inputs[1]);beauty=bilateral.outputs[0]
air=comp('MixRGB');air.inputs[2].default_value=(.624,.689,.724,1)
link(m.outputs[0],air.inputs[0]);link(beauty,air.inputs[1])
glow=comp('Glare');glow.glare_type='FOG_GLOW';glow.quality='HIGH';glow.threshold=2.35;glow.size=7;glow.mix=-.84
link(air.outputs[0],glow.inputs[0]);link(glow.outputs[0],comp('Composite').inputs[0])
if os.environ.get('SAVE_EP05_BLEND'):
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=str(root/(id+'.blend')),compress=True)
bpy.ops.render.render(write_still=True)
