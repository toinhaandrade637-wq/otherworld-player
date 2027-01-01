// Run with Node 22+. These are geometry checks in the 1.76 m bind frame.
// They do not establish whole-costume collision freedom or visual quality.
import assert from 'node:assert/strict'
import {makeRig} from '../r11/rig.js'
import {design} from '../r8/design.js'
import * as T from '../r8/three.js'

const v=new T.Vector3()
function topology(arm){
 const g=arm.mesh.geometry
 const edges=new Set(),side=g.index.array,n=g.attributes.position.count
 for(let j=0;j<side.length;j++){
  const l=side[j],h=side[j%3===2?j-2:j+1],key=l*n+h
  assert(!edges.has(key),'duplicate directed edge')
  edges.add(key)
 }
 for(const key of edges)assert(edges.has((key%n)*n+Math.floor(key/n)),'open edge')
 assert.equal(n-edges.size/2+side.length/3,2)
 const w=g.attributes.skinWeight
 for(let j=0;j<w.count;j++)assert(Math.abs(w.getX(j)+w.getY(j)+w.getZ(j)+w.getW(j)-1)<1e-6)
}

function contact(arm){
 const {mesh,socket}=arm,g=mesh.geometry
 const inv=socket.matrixWorld.clone().invert()
 const [x,y]=socket.userData.radii
 const nearest=[Infinity,Infinity,Infinity,Infinity,Infinity]
 for(let j=0;j<g.attributes.position.count;j++){
  const id=g.attributes.skinIndex.getX(j)
  if(id<3||id>16)continue
  v.fromBufferAttribute(g.attributes.position,j)
  mesh.applyBoneTransform(j,v).applyMatrix4(inv)
  const digit=Math.floor((id-3)/3)
  nearest[digit]=Math.min(nearest[digit],Math.hypot(v.x/x,v.y/y)-1)
 }
 // Conservative bound on each finger's closest sampled radial distance
 // from the fitted reference handle. Not arbitrary objects or triangle interiors.
 const error=Math.max(...nearest.map(Math.abs))*Math.max(x,y)
 assert(error<.0001,'finger samples miss handle')
 return error
}

for(let id=0;id<8;id++){
 const r=makeRig(design(id,0))
 let heightError=0,gripError=0
 for(const a of r.arms)topology(a)
 const snapshot=()=>{
  r.pose(.24,'idle')
  r.root.updateMatrixWorld(true)
  return r.arms.flatMap(a=>a.joints.flatMap(j=>j.matrixWorld.toArray()))
 }
 const before=snapshot()
 for(const action of ['idle','walk','point','watch','grip']){
  const n=action==='walk'?97:17
  for(let k=0;k<n;k++){
   r.pose(k*.022,action)
   r.root.updateMatrixWorld(true)
   const floor=Math.min(...r.legs.map(l=>l.foot.getWorldPosition(v).y))
   heightError=Math.max(heightError,Math.abs(floor-.087))
   if(id===6&&k===0)gripError=Math.max(gripError,contact(r.arms[0]))
   if(action==='grip'&&k===0)gripError=Math.max(gripError,contact(r.arms[id===6?1:0]))
  }
 }
 assert.deepEqual(snapshot(),before,'non-deterministic rewind')
 assert(heightError<1e-7,'support ankle above target')
 console.log(r.root.name,{heightError,gripError})
}
