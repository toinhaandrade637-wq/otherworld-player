// Place next to export.js. In the studio console run
// (await import('./r8/checkSkin.js')).checkSkin()
// Or run python characters/tests/armature.py.
import {performer} from './ensemble.js'
import {glb} from './export.js'
import {Matrix4,Quaternion,Vector3} from './three.js'

const assert=(condition,message)=>{if(!condition)throw Error(message)}
// Deliberately decode the exported chunks and animation tracks. The reader
// never looks up the rig's inverse bind matrices, indices or weights.
function decode(bytes){
 const start=bytes.byteOffset,header=new DataView(bytes.buffer,start,bytes.length)
 const u32=offset=>header.getUint32(offset,true)
 assert(u32(0)===0x46546c67&&u32(4)===2&&u32(8)===bytes.length,'Invalid GLB header')
 const bin=20+u32(12)
 assert(u32(16)===0x4e4f534a&&u32(bin+4)===0x004e4942&&bin+8+u32(bin)===bytes.length,'Invalid GLB chunks')
 const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,bin)))
 function read(id,type,component=5126){
  const a=doc.accessors[id],v=doc.bufferViews[a.bufferView]
  const dim={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],ArrayType=component===5123?Uint16Array:Float32Array
  assert(a.type===type&&a.componentType===component&&!v.byteStride&&v.buffer===0,'Unexpected accessor '+id)
  const size=dim*a.count,offset=a.byteOffset||0
  assert(offset+size*ArrayType.BYTES_PER_ELEMENT<=v.byteLength,'Truncated accessor '+id)
  return new ArrayType(bytes.buffer,start+bin+8+(v.byteOffset||0)+offset,size)
 }
 return {doc,read}
}

export function checkSkin(id=0,ep=0,action='grip',mini=false){
 const actor=performer(id,ep)
 try{
  const bytes=glb(actor,action,true,mini),{doc,read}=decode(bytes)
  const scene=doc.scenes[doc.scene],clip=doc.animations[0]
  assert(doc.skins?.length===2&&clip?.channels.length,'Missing skin or animation')
  const times=read(clip.samplers[0].input,'SCALAR')
  const nodes=doc.nodes.map(node=>({
   translation:new Vector3(...(node.translation||[0,0,0])),
   rotation:new Quaternion(...(node.rotation||[0,0,0,1])),
   scale:new Vector3(...(node.scale||[1,1,1])),world:new Matrix4()
  }))
  const channels=clip.channels.map(({sampler,target:{node,path}})=>{
   const track=clip.samplers[sampler],size=path==='rotation'?4:3
   assert(track.input===clip.samplers[0].input&&track.interpolation==='LINEAR','Keyframe time mismatch')
   const values=read(track.output,'VEC'+size)
   assert(values.length===size*times.length,'Channel length mismatch')
   return frame=>nodes[node][path].fromArray(values,frame*size)
  })
  function update(i,parent){
   const {translation,rotation,scale,world}=nodes[i]
   world.compose(translation,rotation.normalize(),scale)
   if(parent)world.premultiply(parent)
   for(const child of doc.nodes[i].children||[])update(child,world)
  }
  const arms=doc.skins.map(({joints,inverseBindMatrices},index)=>{
   const mesh=doc.nodes.find(n=>n.skin===index)
   const source=actor.root.getObjectByName(mesh.name)
   assert(source?.isMesh&&source.visible&&scene.nodes.includes(doc.nodes.indexOf(mesh)),'Invalid skinned mesh')
   const a=doc.meshes[mesh.mesh].primitives[0].attributes
   const pos=read(a.POSITION,'VEC3'),ids=read(a.JOINTS_0,'VEC4',5123)
   const w=read(a.WEIGHTS_0,'VEC4'),inv=read(inverseBindMatrices,'MAT4')
   const n=pos.length/3
   assert(ids.length===4*n&&w.length===4*n&&source.geometry.attributes.position.count===n,'Vertex count mismatch')
   assert(joints.length===17&&inv.length===16*joints.length,'Arm joint count mismatch')
   for(let j=0;j<w.length;j+=4){
    let sum=0
    for(let k=j;k<j+4;k++){
     assert(ids[k]<joints.length&&w[k]>=0&&w[k]<=1,'Bad skin influence')
     sum+=w[k]
    }
    assert(Math.abs(sum-1)<1e-6,'Unnormalized weights')
   }
   const inverse=joints.map((_,j)=>new Matrix4().fromArray(inv,16*j))
   const palette=joints.map(()=>new Matrix4())
   return {n,source,pos,ids,w,joints,inverse,palette}
  })
  const input=new Vector3(),decoded=new Vector3(),actual=new Vector3(),tmp=new Vector3()
  const factor=mini&&ep===1&&id<6?.03/actor.c.height:1
  let maxError=0,compared=0
  for(let f=0;f<times.length;f++){
   channels.forEach(sample=>sample(f))
   for(const i of scene.nodes)update(i)
   actor.pose(times[f],action)
   for(const {n,source,pos,ids,w,joints,inverse,palette} of arms){
    joints.forEach((id,j)=>palette[j].multiplyMatrices(nodes[id].world,inverse[j]))
    for(let j=0;j<n;j++){
     input.fromArray(pos,3*j)
     decoded.set(0,0,0)
     for(let k=4*j;k<4*j+4;k++){
      if(w[k]>0)decoded.addScaledVector(tmp.copy(input).applyMatrix4(palette[ids[k]]),w[k])
     }
     actual.fromBufferAttribute(source.geometry.attributes.position,j).applyMatrix4(source.matrixWorld).multiplyScalar(factor)
     maxError=Math.max(maxError,decoded.distanceTo(actual));compared++
    }
   }
  }
  assert(maxError<1e-6,'Skin mismatch in metres '+maxError)
  return {id,ep,action,mini,bytes:bytes.length,frames:times.length,joints:arms.map(a=>a.joints.length),
   vertices:arms.map(a=>a.n),compared,maxErrorMetres:maxError}
 }finally{actor.dispose()}
}
