// No WebGL context needed. Checks the garment meshes separately from hands
// and lower garments. These measurements do not certify collision freedom.
import assert from 'node:assert/strict'
import * as T from '../r8/three.js'
import {design} from '../r8/design.js'
import {makeRig} from '../r11/rig.js'
import {addTops} from '../r11/tops.js'

const vec=new T.Vector3()
const rest=new T.Vector3()

// Intersect actual triangle edges with frontal vertical lines spaced 1 mm
// apart. Exclude the outer sleeve wall beyond the set-in seam and the collar.
function shoulder(meshes,s){
 const heights=new Float64Array(211)
 for(const m of meshes){
  if(!/^(裁片|双片袖)/.test(m.name))continue
  const {index,attributes:{position:p}}=m.geometry
  for(let j=0;j<index.count;j++){
   const a=index.getX(j),b=index.getX(j%3===2?j-2:j+1)
   const x=p.getX(a)*1000*s,y=960+p.getY(a)*1000
   const X=p.getX(b)*1000*s,Y=960+p.getY(b)*1000
   if(x===X||Math.max(y,Y)<1400)continue
   const first=Math.max(105,Math.ceil(Math.min(x,X)))
   const end=Math.min(200,Math.max(x,X))
   for(let k=first;k<=end;k++){
    heights[k]=Math.max(heights[k],y+(Y-y)*(k-x)/(X-x))
   }
  }
 }
 let step=0
 for(let k=105;k<=190;k++){
  assert(heights[k]>1400,'missing shoulder section')
  step=Math.max(step,Math.abs(heights[k]-heights[k+10]))
 }
 return step
}

for(const detail of ['preview','full'])for(let id=0;id<8;id++){
 const c={...design(id),detail}
 const r=makeRig(c)
 const initial=new Set()
 r.root.traverse(o=>initial.add(o))
 addTops(c,r)
 r.root.updateMatrixWorld(true)
 const tops=[]
 r.root.traverse(m=>{if(m.isMesh&&!initial.has(m))tops.push(m)})
 const name=c.name+' / '+detail
 let maxError=0,triangles=0
 for(const m of tops){
  const {index,attributes:a}=m.geometry
  assert.equal(index.count%3,0)
  assert(!index.array.some(v=>v>=a.position.count),name+' index')
  for(const attr of Object.values(a)){
   assert.equal(attr.count,a.position.count,name+' attribute count')
   assert(attr.array.every(Number.isFinite),name+' non-finite attribute')
  }
  triangles+=index.count/3
  if(!m.isSkinnedMesh)continue
  const w=a.skinWeight
  assert(a.skinIndex.array.every(k=>k<m.skeleton.bones.length),name+' bone index')
  assert(w.array.every(x=>x>=0&&x<=1),name+' weight range')
  for(let k=0;k<w.count;k++){
   maxError=Math.max(maxError,Math.abs(w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k)-1))
   if(k%8===0){
    m.getVertexPosition(k,vec)
    assert(vec.distanceTo(rest.fromBufferAttribute(a.position,k))<1e-5,name+' bind')
   }
  }
 }
 assert(maxError<1e-6,name+' weight normalization')
 assert(tops.some(m=>m.isSkinnedMesh&&m.skeleton.bones.includes(r.head)),name+' neck')
 if(id===1||id===3){
  assert(tops.filter(m=>m.name.startsWith('裁片')).every(m=>r.legs.every(l=>
   m.skeleton?.bones.includes(l.upper))),name+' hem missing leg weights')
 }
 const drop10mm=id===1?null:Math.max(...[-1,1].map(s=>shoulder(tops,s)))
 if(drop10mm!==null)assert(drop10mm<10,name+' abrupt shoulder step '+drop10mm)
 for(const action of ['walk','watch','point','idle','grip'])for(let j=0;j<=8;j++){
  r.pose(j*.128,action)
  r.root.updateMatrixWorld(true)
  r.deform()
  for(const m of tops)if(m.isSkinnedMesh){
   for(let k=0;k<m.geometry.attributes.position.count;k+=11){
    m.getVertexPosition(k,vec).applyMatrix4(m.matrixWorld)
    assert(Number.isFinite(vec.length())&&vec.y>.3&&vec.y<2&&
     Math.abs(vec.x)<.9&&Math.abs(vec.z)<1,name+' pose bounds')
   }
  }
 }
 console.log(name,{triangles,maxError,drop10mm})
}
