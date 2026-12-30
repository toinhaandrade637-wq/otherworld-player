// Self-contained glTF 2.0 writer. Preserve joint hierarchies, skinning, vertex
// colour, metre scale and repeating textile pigments in the same binary.
import * as T from './three.js'
const join=(...arr)=>{
 const out=new Uint8Array(arr.reduce((k,a)=>k+a.byteLength,0))
 let i=0;for(const a of arr){out.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),i);i+=a.byteLength}
 return out
}
const word=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n)
const utf8=s=>new TextEncoder().encode(s)
function chunk(tag,bytes){
 let crc=-1;const data=join(utf8(tag),bytes)
 for(const v of data){crc^=v;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return join(word(bytes.length),data,word(~crc))
}
function png(tex,linear=false){
 const {width:w,height:h}=tex.image
 const data=tex.image.data||tex.image.getContext('2d').getImageData(0,0,w,h).data
 const raw=new Uint8Array(h*(w*4+1))
 for(let y=0;y<h;y++){
  const row=tex.flipY?h-1-y:y
  raw.set(data.subarray(row*w*4,(row+1)*w*4),y*(4*w+1)+1)
 }
 if(!linear&&tex.colorSpace!==T.SRGBColorSpace){
  for(let j=0;j<raw.length;j++){
   const k=j%(w*4+1)
   if(k%4)raw[j]=Math.round(255*T.ColorManagement.fromWorkingColorSpace(new T.Color(raw[j]/255,0,0),T.SRGBColorSpace).r)
  }
 }
 let a=1,b=0
 for(const v of raw){a=(a+v)%65521;b=(b+a)%65521}
 const blocks=[Uint8Array.of(120,1)]
 for(let k=0;k<raw.length;k+=65000){
  const t=raw.subarray(k,k+65000),n=t.length
  blocks.push(Uint8Array.of(+(k+n===raw.length),n,n>>>8,~n,~n>>>8),t)
 }
 return join(Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',join(word(w),word(h),Uint8Array.of(8,6,0,0,0))),
  chunk('IDAT',join(...blocks,word(b*65536+a))),chunk('IEND',new Uint8Array()))
}
const pad=n=>(4-n%4)%4
const push=(a,x)=>a.push(x)-1
const clamp=n=>Math.max(0,Math.min(1,n))
export function clipName(id,key){
 return id===6?({grip:'roll-call',watch:'check-register'})[key]||key:key
}
export function glb(actor,action='idle',animate=true,miniature=false){
 const {root,c}=actor
 const doc={asset:{version:'2.0',generator:'人间乐园 • 角色造型'},scene:0,scenes:[{name:c.name,nodes:[0]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]}
 const mini=miniature&&c.id<6&&c.episode===1
 const bin=[],materials=new Map(),textures=new Map(),nodes=[]
 let len=0
 function view(buf){
  const id=push(doc.bufferViews,{buffer:0,byteOffset:len,byteLength:buf.byteLength})
  bin.push(buf,new Uint8Array(pad(buf.byteLength)));len+=buf.byteLength+pad(buf.byteLength)
  return id
 }
 function acc(buf,n=1,range=false){
  const item={bufferView:view(buf),componentType:buf instanceof Float32Array?5126:buf instanceof Uint32Array?5125:5123,type:n===16?'MAT4':['','SCALAR','VEC2','VEC3','VEC4'][n],count:buf.length/n}
  if(range){
   item.min=Array(n).fill(Infinity);item.max=Array(n).fill(-Infinity)
   for(let i=0;i<buf.length;i++){const j=i%n;item.min[j]=Math.min(item.min[j],buf[i]);item.max[j]=Math.max(item.max[j],buf[i])}
  }
  return push(doc.accessors,item)
 }
 const use=name=>{
  const list=doc.extensionsUsed??=[]
  if(!list.includes(name))list.push(name)
 }
 // The rig uses scalar heights. Transfer the local surface slope into
 // tangent space so the same pore spacing survives in a glTF viewer.
 function normalTexture(m){
  const t=m.bumpMap,{width:w,height:h,data:s}=t.image
  const channels=s.length/(w*h)
  const out=new Uint8Array(w*h*4)
  const rs=t.repeat.x/(m.map?.repeat.x||1),rt=t.repeat.y/(m.map?.repeat.y||1)
  const height=(x,y)=>s[((x+w)%w+((y+h)%h)*w)*channels]/255
  const strength=Math.min(.6,m.bumpScale*(channels===1?3700:420))
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++){
   const dx=(height(x-1,y)-height(x+1,y))*strength
   const dy=(height(x,y-1)-height(x,y+1))*strength
   const inv=127.5/Math.hypot(dx,dy,1)
   out[j++]=Math.round(127.5+dx*inv);out[j++]=Math.round(127.5+dy*inv)
   out[j++]=Math.round(127.5+inv);out[j++]=255
  }
  return {map:{image:{width:w,height:h,data:out},flipY:t.flipY,wrapS:t.wrapS,wrapT:t.wrapT,name:'微表面法线'},scale:[rs,rt]}
 }
 function material(m){
  if(materials.has(m))return materials.get(m)
  const pbr={baseColorFactor:[...m.color.toArray().map(clamp),m.opacity],metallicFactor:m.metalness||0,roughnessFactor:m.roughness??.85}
  const data={name:m.name||'PBR '+doc.materials.length,pbrMetallicRoughness:pbr,doubleSided:true}
  if(m.isMeshBasicMaterial){
   use('KHR_materials_unlit')
   data.extensions={KHR_materials_unlit:{}}
  }
  if(m.transparent)data.alphaMode='BLEND'
  if(m.alphaTest>0){data.alphaMode='MASK';data.alphaCutoff=m.alphaTest}
  if(m.emissive?.getHex())data.emissiveFactor=m.emissive.toArray().map(k=>clamp(k*m.emissiveIntensity))
  const texture=(map,linear)=>{
   if(!doc.textures){doc.textures=[];doc.images=[];doc.samplers=[]}
   if(!textures.has(map)){
    // glTF UV origin agrees with these data textures. Avoid repeating
    // an opposite cheek or hairline on clamped skin UVs.
    const wrap=w=>w===T.RepeatWrapping?10497:w===T.MirroredRepeatWrapping?33648:33071
    const ws=wrap(map.wrapS),wt=wrap(map.wrapT)
    let sampler=doc.samplers.findIndex(d=>d.wrapS===ws&&d.wrapT===wt)
    if(sampler<0)sampler=push(doc.samplers,{magFilter:9729,minFilter:9987,wrapS:ws,wrapT:wt})
    const image=push(doc.images,{name:map.name||'surface',mimeType:'image/png',bufferView:view(png(map,linear))})
    textures.set(map,push(doc.textures,{source:image,sampler}))
   }
   return {index:textures.get(map)}
  }
  if(m.map)pbr.baseColorTexture=texture(m.map,false)
  if(m.bumpMap?.image?.data&&m.bumpScale){
   const {map,scale}=normalTexture(m)
   data.normalTexture=texture(map,true)
   if(scale.some(k=>k!==1)){
    use('KHR_texture_transform')
    data.normalTexture.extensions={KHR_texture_transform:{scale}}
   }
  }
  if(m.roughnessMap?.image?.data?.length===m.roughnessMap?.image?.width*m.roughnessMap?.image?.height*4&&m.metalness===0){
   const src=m.roughnessMap
   if(!m.map||m.map.repeat.equals(src.repeat)&&m.map.offset.equals(src.offset)){
    // roughness is linear, alpha is not used by glTF
    pbr.metallicRoughnessTexture=texture(src,true)
   }
  }
  const index=push(doc.materials,data);materials.set(m,index);return index
 }
 // Skinned vertices are authored in shoulder space. Keep the default mesh
 // transform at identity on the scene, and let the joint hierarchy supply
 // every enclosing transform (including the optional miniature scale) once.
 const armNodes=[],nodeFor=new Map()
 function traverse(o){
  const record={name:o.name||'part '+nodes.length,translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()}
  const index=push(doc.nodes,record);nodes.push(o);nodeFor.set(o,index)
  if(o.isMesh){
   const g=o.geometry,a=g.attributes,n=a.position.count
   const skin=animate&&o.armBinding
   const attr={POSITION:acc(skin?skin.bind:a.position.array,3,true)}
   if(skin){
    const {indices,weights,chains,inv}=skin
    if(skin.bind.length!==3*n||skin.restNormal.length!==3*n||indices.length!==4*n||weights.length!==4*n||inv.length!==chains.length)
     throw Error('Arm skin and mesh sizes disagree')
    const joints=new Uint16Array(indices.length)
    for(let k=0;k<joints.length;k++)if(weights[k]>0)joints[k]=indices[k]
    attr.JOINTS_0=acc(joints,4)
    attr.WEIGHTS_0=acc(weights,4)
    delete record.translation;delete record.rotation;delete record.scale
    armNodes.push({record,skin})
   }
   if(a.normal){
    const norm=new Float32Array(n*3),src=skin?skin.restNormal:a.normal.array
    for(let j=0;j<n;j++){
     const x=src[3*j],y=src[3*j+1],z=src[3*j+2],h=Math.hypot(x,y,z)
     if(h>1e-7){norm[3*j]=x/h;norm[3*j+1]=y/h;norm[3*j+2]=z/h}
     else norm[3*j+2]=1
    }
    attr.NORMAL=acc(norm,3)
   }
   if(a.color)attr.COLOR_0=acc(Float32Array.from(a.color.array,clamp),a.color.itemSize)
   if(a.uv){
    const uv=new Float32Array(a.uv.array)
    if(!Array.isArray(o.material)&&o.material.map){
     const map=o.material.map;map.updateMatrix();const v=new T.Vector2()
     for(let j=0;j<uv.length;j+=2)v.fromArray(uv,j).applyMatrix3(map.matrix).toArray(uv,j)
    }
    attr.TEXCOORD_0=acc(uv,2)
   }
   const groups=Array.isArray(o.material)?g.groups:[{start:0,count:g.index?.count||n,materialIndex:0}]
   const primitives=groups.map(range=>{
    const indices=g.index?.array.subarray(range.start,range.start+range.count)||Uint32Array.from({length:range.count},(_,i)=>i+range.start)
    return {attributes:attr,indices:acc(indices),material:material([o.material].flat()[range.materialIndex])}
   })
   record.mesh=push(doc.meshes,{name:record.name,primitives})
  }
  const children=[]
  for(const child of o.children)if(child.visible){
   const list=animate&&child.armBinding?doc.scenes[0].nodes:children
   list.push(traverse(child))
  }
  if(children.length)record.children=children
  return index
 }
 // Hidden head in first person remains part of the exported cast.
 const prior=actor.head.visible
 actor.head.visible=true
 try{
  if(animate)actor.pose(0,action)
  traverse(root)
 }finally{actor.head.visible=prior}
 for(const {record,skin} of armNodes){
  const joints=skin.chains.map(j=>nodeFor.get(j))
  if(joints.includes(undefined))throw Error('Missing arm joint in exported hierarchy')
  const matrices=new Float32Array(joints.length*16)
  skin.inv.forEach((matrix,j)=>matrix.toArray(matrices,16*j))
  record.skin=push(doc.skins??=[],{name:record.name,skeleton:joints[0],joints,inverseBindMatrices:acc(matrices,16)})
 }
 if(mini)doc.nodes[0].scale=doc.nodes[0].scale.map(x=>x*.03/c.height)
 doc.nodes[0].extras={role:c.name,costume:c.id>5?'solo':'EP0'+(c.episode??c.world),height:mini?.03:c.height,referenceHeight:c.height,units:'m'}
 if(animate){
  const clip={name:clipName(c.id,action),channels:[],samplers:[]}
  const fps=24,samples=c.id===6&&action==='grip'?216:97,times=Float32Array.from({length:samples},(_,i)=>i/fps)
  const tracks=[]
  nodes.forEach((o,node)=>{
   if(o.armBinding||!o.children.length&&o.isMesh)return
   for(const [path,field] of [['translation','position'],['rotation','quaternion'],['scale','scale']]){
    if(mini&&node===0&&path==='scale')continue
    const n=path==='rotation'?4:3
    tracks.push({path,node,n,obj:o[field],values:new Float32Array(samples*n)})
   }
  })
  for(let j=0;j<samples;j++){
   actor.pose(times[j],action)
   for(const {obj,values,n} of tracks)obj.toArray(values,j*n)
  }
  const timeID=acc(times,1,true)
  for(const {values,n,node,path} of tracks){
   if(!values.some((k,i)=>Math.abs(k-values[i%n])>1e-6))continue
   const sampler=push(clip.samplers,{input:timeID,output:acc(values,n),interpolation:'LINEAR'})
   clip.channels.push({sampler,target:{node,path}})
  }
  if(clip.channels.length)doc.animations=[clip]
  actor.pose(0,action)
 }
 doc.buffers=[{byteLength:len}]
 const s=utf8(JSON.stringify(doc)),json=join(s,new Uint8Array(pad(s.length)).fill(32))
 return join(new Uint32Array([0x46546c67,2,28+json.length+len,json.length,0x4e4f534a]),json,new Uint32Array([len,0x004e4942]),...bin)
}
