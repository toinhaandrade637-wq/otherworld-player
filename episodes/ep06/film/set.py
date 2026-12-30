"""Blender 4.3+ still set for EP06. Input from extract.py, output packed .blend and a frame.
blender -b --factory-startup -t 6 --python set.py -- /path/to/export /path/to/studio 1920 20 river
"""
import bpy,sys,json,math,collections
import numpy as np
from mathutils import Vector
from pathlib import Path
from math import pi
args=sys.argv[sys.argv.index('--')+1:]
folder=Path(args[0]); target=Path(args[1]).resolve()
width=int(args[2]) if len(args)>2 else 1920
samples=int(args[3]) if len(args)>3 else 20
hero=args[4] if len(args)>4 else 'river'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=samples or 64
S.cycles.max_bounces=5;S.cycles.diffuse_bounces=2;S.cycles.glossy_bounces=3
S.cycles.use_denoising=False;S.cycles.sample_clamp_indirect=.64;S.cycles.sample_clamp_direct=2.8
S.cycles.blur_glossy=1.3;S.cycles.light_sampling_threshold=.002
S.render.resolution_x=width;S.render.resolution_y=round(width*3/7);S.render.resolution_percentage=100
S.render.image_settings.file_format='PNG';S.render.filepath=str(target)+'.png'
S.view_settings.view_transform='AgX'
try:S.view_settings.look='AgX - Medium High Contrast'
except:pass
D=json.loads((folder/'set.json').read_text());data=(folder/'mesh.bin').read_bytes()
def arr(k,n=3,dtype='<f4'):
 if k is None:return
 return np.frombuffer(data,dtype=dtype,count=k[1],offset=k[0]).reshape(-1,n)
def xyz(a):return (a[0],-a[2],a[1])
def group(k):
 obj=bpy.data.collections.new(k);S.collection.children.link(obj);return obj
groups=[group(n) for n in ['01   岸上五铺  •  Arcade','02   水门街坊  •  Gate','03   河心与渡口  •  Fleet','04   远岸  •  Skyline','05   河水  •  River','06   月光和灯笼  •  Light','07   取景  •  Lenses']]
def node(t,typ,x,y):
 n=t.nodes.new(typ);n.location=(x,y);return n
def mixmul(t,aa,bb,x,y):
 n=node(t,'ShaderNodeMixRGB',x,y);n.blend_type='MULTIPLY';n.inputs[0].default_value=1
 for k,s in enumerate([aa,bb]):
  if isinstance(s,(list,tuple)):n.inputs[k+1].default_value=(*s,1)
  else:t.links.new(s,n.inputs[k+1])
 return n.outputs[0]
images={}
def image(t,u,name,y):
 path=folder/u['file']
 if (path,name) not in images:
  img=bpy.data.images.load(str(path));images[(path,name)]=img
  if name=='Bump':img.colorspace_settings.name='Non-Color'
  img.pack();img.filepath="//textures/"+path.name
 n=node(t,'ShaderNodeTexImage',-900,y);n.image=images[(path,name)]
 return n
def material(id,m):
 glass=m['opacity']<.4
 name='灯火' if m['basic'] else '玻璃' if glass else '铜铁' if m['metal']>.4 else '木石' if m['bump'] else '构件'
 M=bpy.data.materials.new(name+' · '+id);M.use_nodes=True;t=M.node_tree;M.cycles.emission_sampling="AUTO"
 b=t.nodes.get('Principled BSDF');ins=b.inputs;M.diffuse_color=(*m['rgb'],1)
 ins['Roughness'].default_value=m['rough'];ins['Metallic'].default_value=m['metal']
 vc=node(t,'ShaderNodeVertexColor',-890,320);vc.layer_name='Pigment';out=vc.outputs['Color']
 if m['base']:
  tex=image(t,m['base'],'Color',20);out=mixmul(t,out,tex.outputs[0],-450,340)
  if m['cut'] or m['basic']:t.links.new(tex.outputs[1],ins['Alpha'])
 t.links.new(out,ins['Base Color'])
 if m['basic']:
  t.links.new(out,ins['Emission Color']);rays=node(t,'ShaderNodeLightPath',-1130,0)
  vis=node(t,'ShaderNodeMath',-250,-55);vis.operation='MULTIPLY_ADD'
  t.links.new(rays.outputs['Is Camera Ray'],vis.inputs[0])
  vis.inputs[1].default_value=3.42 if m['base'] else 1.57
  vis.inputs[2].default_value=.67
  t.links.new(vis.outputs[0],ins['Emission Strength'])
 elif m['em'] and max(m['em'])>.01:
  col=mixmul(t,tex.outputs[0],m['em'],-358,-200) if m['base'] else m['em']
  if isinstance(col,list):ins['Emission Color'].default_value=(*col,1)
  else:t.links.new(col,ins['Emission Color'])
  ins['Emission Strength'].default_value=1.45
 if m['bump']:
  bump=node(t,'ShaderNodeBump',-245,-545)
  bump.inputs['Strength'].default_value=.36;bump.inputs['Distance'].default_value=.008 if m['quay'] else .004
  tx=image(t,m['bump'],'Bump',-550);t.links.new(tx.outputs[0],bump.inputs['Height']);t.links.new(bump.outputs[0],ins['Normal'])
 if m['quay']:
  sep=node(t,'ShaderNodeSeparateColor',-570,-837)
  t.links.new(tx.outputs[0],sep.inputs[0])
  t.links.new(sep.outputs[1],ins['Roughness'])
  ins['Coat Weight'].default_value=.52;ins['Coat Roughness'].default_value=.137
 if glass:
  ins['Transmission Weight'].default_value=.97;ins['IOR'].default_value=1.47;ins['Metallic'].default_value=0;ins['Roughness'].default_value=.046
 return M
mats={int(i):material(i,m) for i,m in D['materials'].items()}
def mesh(name,verts,faces,grp,mat,uv=None,col=None):
 V=np.ascontiguousarray(verts,dtype='f');F=np.ascontiguousarray(faces,dtype='i')
 me=bpy.data.meshes.new(name)
 me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel())
 me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel())
 me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,F.shape[1],dtype='i'))
 me.update(calc_edges=True)
 if uv is not None:
  layer=me.uv_layers.new(name='UVMap');layer.data.foreach_set('uv',np.ascontiguousarray(uv[F],dtype='f').ravel())
 if col is not None:
  layer=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
  C=np.ones((len(col),4),'f');C[:,:3]=col;layer.data.foreach_set('color',C.ravel())
 me.materials.append(mat);obj=bpy.data.objects.new(name,me);groups[grp].objects.link(obj)
 return obj
parts=collections.defaultdict(list)
for mi,gi,matrix,tint in D['meshes']:
 g=D['geos'][str(gi)];mat=D['materials'][str(mi)];tr=np.array(matrix,dtype='f').reshape(4,4).T
 p=arr(g['p'])@tr[:3,:3].T+tr[:3,3]
 idx=arr(g['idx'],3,'<u4') if g['idx'] else np.arange(len(p),dtype='i').reshape(-1,3)
 if np.linalg.det(tr[:3,:3])<0:idx=idx[:,::-1]
 uv=arr(g['uv'],2)
 if uv is None:uv=np.zeros((len(p),2),'f')
 elif mat['base']:
  tex=mat['base'];uv=uv*np.array(tex['repeat'],'f')
  if not tex['flip']:uv[:,1]=1-uv[:,1]
 c=np.broadcast_to(np.multiply(tint,mat['rgb']),(len(p),3))
 if mat['vc'] and g['c']:c=c*arr(g['c'])
 x,y,z=p.mean(axis=0);zone=1 if x<-8 else 0 if z<=.2 else 2 if z<16.8 else 3
 parts[zone,mi,round(x/7)].append((p[:,[0,2,1]]*[1,-1,1],idx,uv,c))
for (zone,mi,bay),batch in parts.items():
 n=0;faces=[]
 for p,i,uv,c in batch:faces.append(n+i);n+=len(p)
 sub=lambda j:np.concatenate([a[j] for a in batch])
 M=mats[mi]
 obj=mesh(str(bay)+' / '+M.name,sub(0),np.concatenate(faces),zone,M,sub(2),sub(3))
 if M.name.startswith('灯火'):obj.visible_shadow=False
 if M.name.startswith('玻璃'):
  obj.data.polygons.foreach_set('use_smooth',np.ones(len(obj.data.polygons),dtype=bool))
# Surface displacements in actual metres. The camera sees a physical reflection in Cycles.
water=bpy.data.materials.new('深水 • 潮汐');water.use_nodes=True
t=water.node_tree;bs=t.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.008,.028,.039,1)
bs.inputs['Metallic'].default_value=.41;bs.inputs['Roughness'].default_value=.128;bs.inputs['IOR'].default_value=1.333
noise=node(t,'ShaderNodeTexNoise',-640,0);noise.inputs['Scale'].default_value=7;noise.inputs['Detail'].default_value=3.2
tex=node(t,'ShaderNodeTexCoord',-900,0);t.links.new(tex.outputs['Object'],noise.inputs['Vector'])
bump=node(t,'ShaderNodeBump',-245,0);bump.inputs['Strength'].default_value=.3;bump.inputs['Distance'].default_value=.011
t.links.new(noise.outputs['Fac'],bump.inputs['Height']);t.links.new(bump.outputs[0],bs.inputs['Normal'])
w,h=691,231;X,Y=np.meshgrid(np.linspace(-38,51,w),np.linspace(-17.1,.09,h))
Z=-1.25+.011*np.sin(2.2*X+5*Y+.7*np.sin(X-Y))+.007*np.sin(7.8*Y-3*X)+.004*np.cos(9*X-13*Y)
ix=np.arange(w*h).reshape(h,w)[:-1,:-1].ravel()
o=mesh('01 / 流水',np.stack((X,Y,Z),axis=2).reshape(-1,3),ix[:,None]+np.array([0,1,w+1,w]),4,water)
o.data.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool))
world=bpy.data.worlds.new('入夜 • 天光');S.world=world;world.use_nodes=True
sky=world.node_tree.nodes.get('Background');sky.inputs[0].default_value=(.078,.14,.289,1);sky.inputs[1].default_value=.66
# Cooler clouds at the zenith. The water also reflects the sky.
wt=world.node_tree
v=node(wt,'ShaderNodeTexCoord',-1050,260)
cloud=node(wt,'ShaderNodeTexNoise',-780,260)
cloud.inputs['Scale'].default_value=5.1;cloud.inputs['Detail'].default_value=4.3
wt.links.new(v.outputs['Normal'],cloud.inputs['Vector'])
ramp=node(wt,'ShaderNodeValToRGB',-540,260)
ramp.color_ramp.elements[0].position=.32;ramp.color_ramp.elements[0].color=(.013,.025,.07,1)
ramp.color_ramp.elements[1].position=.71;ramp.color_ramp.elements[1].color=(.075,.117,.241,1)
wt.links.new(cloud.outputs[0],ramp.inputs[0]);wt.links.new(ramp.outputs[0],sky.inputs[0])
def lamp(name,p,power,colour,radius,kind='POINT',at=None):
 d=bpy.data.lights.new(name,kind);ob=bpy.data.objects.new(name,d);groups[5].objects.link(ob);ob.location=xyz(p)
 d.energy=power;d.color=colour
 if kind=='SUN':d.angle=.13
 elif kind=='POINT':d.shadow_soft_size=radius
 else:d.shape='DISK';d.size=radius
 if at:ob.rotation_euler=(Vector(xyz(at))-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
lamp('月光',(-13,29,15),.71,(.49,.65,1),1,'SUN',(12,0,2))
lamp('水上散射',(4,12,10),2470,(.42,.63,1),15,'AREA',(3,0,9))
lamp('门楣反照',(-5,4,8.5),214,(1,.44,.21),6,'AREA',(-11,3,8.5))
lamp('舟顶冷光',(17,6.1,9),560,(.48,.674,1),5,'AREA',(15,2,6))
lamp('试秤灯下',(14.4,1.78,6.39),24,(1,.476,.21),.32)
lamp('近岸黄灯',(3.77,1.39,13.18),47,(1,.46,.19),.37)
lamp('船尾照水',(-2.04,.93,6.59),42,(1,.50,.25),.3)
lamp('楼下小摊',(12.2,1.63,15.92),65,(1,.55,.25),.36)
lamp('青窗',(28.32,3.031,-6.461),56,(.14,.64,1),.76)
lamp('船舷擦光',(18.8,1.7,7.77),46,(1,.387,.167),1.9,'AREA',(15,.2,6))
lamp('对岸水光',(5.9,3.4,14.32),240,(1,.452,.222),4,'AREA',(1,1,18))
for x in [0,7,14,21,28]:lamp('摊灯',(x,2.19,-5.175 if x==28 else -4.42),32 if x==28 else 60,(1,.54,.29),.49)
for i,(x,y,z) in enumerate(D['lights']):
 if abs(x)>36:continue
 lamp('渡灯 %02d'%i,(x,y-.12,z),32,(1,.363,.085),.26)
for st in D['shots']:
 cam=bpy.data.cameras.new(st['label']);ob=bpy.data.objects.new(st['label'],cam);groups[6].objects.link(ob)
 ob.location=xyz(st['eye']);direct=Vector(xyz(st['aim']))-ob.location
 ob.rotation_euler=direct.to_track_quat('-Z','Y').to_euler();cam.sensor_fit='VERTICAL'
 cam.lens=cam.sensor_height/(2*math.tan(math.radians(st['fov'])*.5))
 cam.clip_start=.026;cam.clip_end=290;cam.dof.focus_distance=direct.length
 if st['id'] in D['focus']:
  metres,softness=D['focus'][st['id']]
  cam.dof.use_dof=True;cam.dof.focus_distance=metres
  cam.dof.aperture_fstop=max(.92,cam.lens**2/(metres*24*softness*2.9))
  cam.dof.aperture_blades=9
 if st['id']==hero:S.camera=ob
S.view_layers[0].use_pass_mist=True;world.mist_settings.start=4;world.mist_settings.depth=64;world.mist_settings.falloff='LINEAR'
S.use_nodes=True;t=S.node_tree;t.nodes.clear()
layers=node(t,'CompositorNodeRLayers',-645,0)
f=node(t,'CompositorNodeMath',-385,120);f.operation='MULTIPLY';f.inputs[1].default_value=.50
t.links.new(layers.outputs['Mist'],f.inputs[0])
blur=node(t,'CompositorNodeBilateralblur',-395,-85)
blur.sigma_space=1.16;blur.sigma_color=.05;blur.iterations=1
for inp in blur.inputs:t.links.new(layers.outputs['Image'],inp)
mix=node(t,'CompositorNodeMixRGB',-135,20);mix.inputs[2].default_value=(.042,.079,.132,1)
t.links.new(f.outputs[0],mix.inputs[0]);t.links.new(blur.outputs[0],mix.inputs[1])
gl=node(t,'CompositorNodeGlare',90,0);gl.glare_type='FOG_GLOW';gl.quality='HIGH';gl.size=8;gl.threshold=1.25;gl.mix=-.49
t.links.new(mix.outputs[0],gl.inputs[0]);t.links.new(gl.outputs[0],node(t,'CompositorNodeComposite',340,0).inputs[0])
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL'
S['project']='EP06 • 织梦 | 夜市空镜 • V7.4.2';S['units']='m';S.unit_settings.system='METRIC'
S.render.filepath='//'+target.name+'.png'
bpy.ops.wm.save_as_mainfile(filepath=str(target)+'.blend',compress=True)
S.render.filepath=str(target)+'.png'
if samples>0:bpy.ops.render.render(write_still=True)
