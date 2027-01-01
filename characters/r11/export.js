// Self-contained glTF 2.0 binary for the R16 wardrobe. No viewer, renderer or
// network service is needed beyond the normal cast modules and texture assets.
import * as T from '../r8/three.js'
import {build,actions} from './cast.js'

const clamp=n=>Math.min(1,Math.max(0,n))
const append=(list,v)=>list.push(v)-1
const aligned=n=>Math.ceil(n/4)*4
const wrap=w=>w===T.RepeatWrapping?10497:w===T.MirroredRepeatWrapping?33648:33071

// glTF stores tangent normals, not scalar heights. Estimate the slope
// in each direction on the bind UVs. Clamp steep slopes on sparse pores.
function relief(image,tex,bumpScale){
 const {width:w,height:h,data}=image,out=new Uint8ClampedArray(data.length)
 const sx=tex.wrapS===T.RepeatWrapping,sy=tex.wrapT===T.RepeatWrapping
 const linear=tex.colorSpace===T.SRGBColorSpace
 const sample=(x,y)=>{
  const u=sx?(x+w)%w:Math.max(0,Math.min(w-1,x))
  const v=sy?(y+h)%h:Math.max(0,Math.min(h-1,y))
  const l=data[4*(v*w+u)]/255
  return linear?l**2.2:l
 }
 const strength=Math.min(1.75,Math.abs(bumpScale)*(tex.image.data?2200:2))
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=strength*(sample(x-1,y)-sample(x+1,y))
  const dy=strength*(sample(x,y-1)-sample(x,y+1))
  const f=127.5/Math.hypot(dx,dy,1)
  out[k++]=127.5+f*dx
  out[k++]=127.5+f*dy
  out[k++]=127.5+f
  out[k++]=255
 }
 data.set(out)
}

async function png(tex,bumpScale){
 const source=tex.image,{width:w,height:h}=source
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 if(source.data){
  if(source.data.length!==4*w*h)throw Error('需要 RGBA 纹理')
  const image=ctx.createImageData(w,h)
  image.data.set(source.data)
  ctx.putImageData(image,0,0)
 }else{
  if(tex.flipY){ctx.translate(0,h);ctx.scale(1,-1)}
  ctx.drawImage(source,0,0)
 }
 if(bumpScale){
  const image=ctx.getImageData(0,0,w,h)
  relief(image,tex,bumpScale)
  ctx.putImageData(image,0,0)
 }
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 canvas.width=canvas.height=0
 if(!blob)throw Error('嵌入贴图失败')
 return new Uint8Array(await blob.arrayBuffer())
}

function writer(doc){
 const parts=[]
 let size=0
 function view(data,target){
  const i=append(doc.bufferViews,{buffer:0,byteOffset:size,byteLength:data.byteLength,target})
  parts.push(new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
  size+=aligned(data.byteLength)
  return i
 }
 function accessor(data,width,range=false,target){
  const type=width===16?'MAT4':['','SCALAR','VEC2','VEC3','VEC4'][width]
  const componentType=data instanceof Float32Array?5126:data instanceof Uint32Array?5125:data instanceof Uint16Array?5123:null
  if(!componentType||!type||!data.length||data.length%width)throw Error('无效的几何或动画数据')
  const acc={bufferView:view(data,target),componentType,type,count:data.length/width}
  if(range){
   acc.min=Array(width).fill(Infinity)
   acc.max=Array(width).fill(-Infinity)
   for(let i=0;i<data.length;i++){
    const k=i%width
    acc.min[k]=Math.min(acc.min[k],data[i])
    acc.max[k]=Math.max(acc.max[k],data[i])
   }
   if(!acc.min.every(Number.isFinite)||!acc.max.every(Number.isFinite))throw Error('非有限的坐标')
  }
  return append(doc.accessors,acc)
 }
 function finish(){
  doc.buffers=[{byteLength:size}]
  const data=new TextEncoder().encode(JSON.stringify(doc)),jsonSize=aligned(data.length)
  const bytes=new Uint8Array(28+jsonSize+size)
  new Uint32Array(bytes.buffer,0,5).set([0x46546c67,2,bytes.length,jsonSize,0x4e4f534a])
  bytes.set(data,20)
  bytes.fill(32,20+data.length,20+jsonSize)
  new Uint32Array(bytes.buffer,20+jsonSize,2).set([size,0x004e4942])
  let offset=28+jsonSize
  for(const part of parts){bytes.set(part,offset);offset+=aligned(part.byteLength)}
  return bytes.buffer
 }
 return {view,accessor,finish}
}

function finishes(doc,stream){
 const maps=new Map(),materials=new Map(),pending=[]
 function use(name){
  const list=doc.extensionsUsed??=[]
  if(!list.includes(name))list.push(name)
 }
 function texture(tex,bumpScale=0){
  const id=tex.uuid+'/'+bumpScale
  if(!maps.has(id)){
   const wrapS=wrap(tex.wrapS),wrapT=wrap(tex.wrapT)
   let sampler=doc.samplers.findIndex(a=>a.wrapS===wrapS&&a.wrapT===wrapT)
   if(sampler<0)sampler=append(doc.samplers,{wrapS,wrapT,magFilter:9729,minFilter:9987})
   const image={mimeType:'image/png'}
   const source=append(doc.images,image)
   pending.push(png(tex,bumpScale).then(bytes=>{image.bufferView=stream.view(bytes)}))
   maps.set(id,append(doc.textures,{source,sampler}))
  }
  const ref={index:maps.get(id)}
  if(tex.repeat.x!==1||tex.repeat.y!==1||tex.offset.lengthSq()){
   use('KHR_texture_transform')
   ref.extensions={KHR_texture_transform:{scale:tex.repeat.toArray(),offset:tex.offset.toArray()}}
  }
  return ref
 }
 function material(m){
  if(materials.has(m))return materials.get(m)
  const pbr={baseColorFactor:[...m.color.toArray().map(clamp),m.opacity],
   metallicFactor:m.metalness??0,roughnessFactor:m.roughness??1}
  const item={name:m.name||'Surface_'+doc.materials.length,pbrMetallicRoughness:pbr,doubleSided:m.side===T.DoubleSide}
  if(m.transparent)item.alphaMode='BLEND'
  if(m.alphaTest>0){item.alphaMode='MASK';item.alphaCutoff=m.alphaTest}
  if(m.map)pbr.baseColorTexture=texture(m.map)
  if(m.roughnessMap)pbr.metallicRoughnessTexture=texture(m.roughnessMap)
  if(m.normalMap)item.normalTexture={...texture(m.normalMap),scale:m.normalScale.x}
  else if(m.bumpMap&&m.bumpScale)item.normalTexture=texture(m.bumpMap,m.bumpScale)
  if(m.isMeshPhysicalMaterial&&m.specularIntensity!==1){
   use('KHR_materials_specular')
   item.extensions={KHR_materials_specular:{specularFactor:m.specularIntensity}}
  }
  if(m.sheen>0){
   use('KHR_materials_sheen')
   item.extensions??={}
   item.extensions.KHR_materials_sheen={
    sheenColorFactor:m.sheenColor.toArray().map(x=>clamp(x*m.sheen)),
    sheenRoughnessFactor:clamp(m.sheenRoughness)
   }
  }
  if(m.anisotropy>0){
   use('KHR_materials_anisotropy')
   item.extensions??={}
   item.extensions.KHR_materials_anisotropy={anisotropyStrength:m.anisotropy,anisotropyRotation:m.anisotropyRotation}
  }
  if(m.clearcoat>0){
   use('KHR_materials_clearcoat')
   item.extensions??={}
   const coat={clearcoatFactor:m.clearcoat,clearcoatRoughnessFactor:m.clearcoatRoughness}
   if(m.clearcoatRoughnessMap)coat.clearcoatRoughnessTexture=texture(m.clearcoatRoughnessMap)
   if(m.clearcoatNormalMap)coat.clearcoatNormalTexture={...texture(m.clearcoatNormalMap),scale:m.clearcoatNormalScale.x}
   item.extensions.KHR_materials_clearcoat=coat
  }
  const index=append(doc.materials,item)
  materials.set(m,index)
  return index
 }
 return {material,pending}
}

function normals(src){
 const out=new Float32Array(src.length)
 for(let j=0;j<src.length;j+=3){
  const h=Math.hypot(src[j],src[j+1],src[j+2])
  if(h>1e-10)for(let k=0;k<3;k++)out[j+k]=src[j+k]/h
  else out[j+2]=1
 }
 return out
}

function encodeMesh(obj,doc,accessor,material){
 const g=obj.geometry,a=g.attributes,m=obj.material
 if(Array.isArray(m))throw Error('R16 导出需要按材质拆分衣片')
 const attr={POSITION:accessor(a.position.array,3,true,34962)}
 if(a.normal)attr.NORMAL=accessor(normals(a.normal.array),3,false,34962)
 if(a.tangent)attr.TANGENT=accessor(a.tangent.array,4,false,34962)
 if(a.uv)attr.TEXCOORD_0=accessor(a.uv.array,2,false,34962)
 if(a.color&&m.vertexColors)attr.COLOR_0=accessor(Float32Array.from(a.color.array,clamp),a.color.itemSize,false,34962)
 if(obj.isSkinnedMesh){
  const indices=a.skinIndex.array.slice(),weights=a.skinWeight.array
  for(let k=0;k<weights.length;k++)if(!weights[k])indices[k]=0
  attr.JOINTS_0=accessor(indices,4,false,34962)
  attr.WEIGHTS_0=accessor(weights,4,false,34962)
 }
 const primitive={attributes:attr,material:material(m)}
 if(g.index)primitive.indices=accessor(g.index.array,1,false,34963)
 const mesh={name:obj.name,primitives:[primitive]}
 if(obj.morphTargetInfluences?.length){
  const targets=g.morphAttributes.position
  mesh.weights=[...obj.morphTargetInfluences]
  mesh.extras={targetNames:targets.map(t=>t.name)}
  primitive.targets=targets.map((t,i)=>{
   const delta=g.morphTargetsRelative?t.array:Float32Array.from(t.array,(v,k)=>v-a.position.array[k])
   const target={POSITION:accessor(delta,3,true,34962)}
   const n=g.morphAttributes.normal?.[i]
   if(n)target.NORMAL=accessor(g.morphTargetsRelative?n.array:Float32Array.from(n.array,(v,k)=>v-a.normal.array[k]),3,false,34962)
   return target
  })
 }
 return append(doc.meshes,mesh)
}

function hierarchy(actor,doc,accessor,material){
 const ids=new Map(),skins=new Map(),detached=[]
 function visit(o){
  const node={name:o.name||'Node_'+doc.nodes.length}
  const index=append(doc.nodes,node)
  ids.set(o,index)
  if(o.isMesh)node.mesh=encodeMesh(o,doc,accessor,material)
  if(!o.isSkinnedMesh){
   node.translation=o.position.toArray()
   node.rotation=o.quaternion.toArray()
   node.scale=o.scale.toArray()
  }
  if(o.userData.radii)node.extras={radii:o.userData.radii}
  const children=[]
  for(const child of o.children){
   if(!child.visible)continue
   // glTF skinned vertices already carry the full skeleton transform.
   // Keep their mesh nodes at the scene root with no second parent TRS.
   const list=child.isSkinnedMesh?detached:children
   list.push(visit(child))
  }
  if(children.length)node.children=children
  return index
 }
 const first=visit(actor.root)
 doc.nodes[first].extras={id:actor.id,episode:actor.episode,height:actor.height,walkSpeed:actor.walkSpeed,units:'m'}
 doc.scenes[0].nodes=[first,...detached]
 for(const [o,index] of ids){
  if(!o.isSkinnedMesh)continue
  const s=o.skeleton,joints=s.bones.map(b=>ids.get(b))
  if(joints.includes(undefined))throw Error('缺失蒙皮关节')
  // A sleeve is authored about its torso, a trouser in the rest frame.
  // Their inverse binds cannot be interchanged even if bones are shared.
  const key=joints.join(',')+'/'+o.bindMatrix.elements.join(',')
  if(!skins.has(key)){
   const inverse=new Float32Array(16*joints.length)
   s.boneInverses.forEach((m,k)=>m.clone().multiply(o.bindMatrix).toArray(inverse,k*16))
   const inverseBindMatrices=accessor(inverse,16)
   skins.set(key,append(doc.skins,{joints,inverseBindMatrices}))
  }
  doc.nodes[index].skin=skins.get(key)
 }
 return ids
}

function animate(actor,takes,start,doc,ids,accessor){
 const fps=24,frames=fps*4+1
 const times=Float32Array.from({length:frames},(_,j)=>j/fps)
 const input=accessor(times,1,true),tracks=[]
 const clips=takes.map(name=>({name,channels:[],samplers:[]}))
 for(const [o,node] of ids){
  if(o.isSkinnedMesh&&!o.morphTargetInfluences?.length)continue
  function record(path,source,width){
   tracks.push({node,path,source,width,curves:takes.map(()=>new Float32Array(frames*width))})
  }
  if(!o.isMesh||o.children.length){
   record('rotation',o.quaternion,4)
   record('translation',o.position,3)
   record('scale',o.scale,3)
  }
  if(o.morphTargetInfluences?.length)record('weights',o.morphTargetInfluences,o.morphTargetInfluences.length)
 }
 for(const [index,action] of takes.entries()){
  for(let j=0;j<frames;j++){
   actor.pose(start+times[j],action)
   for(const {source,curves,width,path} of tracks){
    const buffer=curves[index]
    if(path==='weights')buffer.set(source,j*width)
    else source.toArray(buffer,j*width)
   }
  }
 }
 // A pose can hold a joint still away from its bind position. Key the
 // union of active channels in every clip so a grip never leaks into idle.
 for(const {node,path,width,curves} of tracks){
  if(!curves.some(values=>values.some((v,k)=>Math.abs(v-curves[0][k%width])>1e-7)))continue
  for(const [index,clip] of clips.entries()){
   const output=accessor(curves[index],path==='weights'?1:width)
   const sampler=append(clip.samplers,{input,output,interpolation:'LINEAR'})
   clip.channels.push({sampler,target:{node,path}})
  }
 }
 doc.animations=clips
}

// Export an isolated take. A scene's parent transforms, hidden state, carried
// custom objects and current crossfade must not leak into the reusable asset.
export async function exportActor(actor,action='idle',time=0){
 const takes=action==='all'?actions:[action]
 if(!actor?.c||!takes.every(a=>actions.includes(a))||!Number.isFinite(time))throw RangeError('无效人物、动作或起始时间')
 const {id,episode,height,c:{detail}}=actor
 const take=build({id,episode,height,detail})
 try{
  await take.ready
  take.pose(time,takes[0])
  const doc={asset:{version:'2.0',generator:'人间乐园 · R16'},scene:0,scenes:[{name:take.root.name}],
   nodes:[],meshes:[],materials:[],textures:[],images:[],samplers:[],skins:[],accessors:[],bufferViews:[]}
  const stream=writer(doc),materials=finishes(doc,stream)
  const ids=hierarchy(take,doc,stream.accessor,materials.material)
  animate(take,takes,time,doc,ids,stream.accessor)
  await Promise.all(materials.pending)
  return stream.finish()
 }finally{
  take.dispose()
 }
}
