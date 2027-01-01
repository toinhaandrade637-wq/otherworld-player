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
 // Horizontal sections through the outer deltoid, independent of the
 // crown's inner 10 mm step test below. A planar cut across a cylinder
 // turns most of the silhouette within one section instead of two.
 const roll=new Float64Array(3)
 for(const m of meshes){
  if(!/^(裁片|双片袖)/.test(m.name))continue
  const {index,attributes:{position:p}}=m.geometry
  for(let j=0;j<index.count;j++){
   const a=index.getX(j),b=index.getX(j%3===2?j-2:j+1)
   const x=p.getX(a)*1000*s,y=960+p.getY(a)*1000
   const X=p.getX(b)*1000*s,Y=960+p.getY(b)*1000
   if(Math.max(y,Y)<1400)continue
   for(let k=0;k<3;k++){
    const h=1460-20*k
    if(y!==Y&&Math.min(y,Y)<=h&&Math.max(y,Y)>=h){
     roll[k]=Math.max(roll[k],x+(X-x)*(h-y)/(Y-y))
    }
   }
   if(x===X)continue
   const first=Math.max(105,Math.ceil(Math.min(x,X)))
   const end=Math.min(200,Math.max(x,X))
   for(let k=first;k<=end;k++){
    heights[k]=Math.max(heights[k],y+(Y-y)*(k-x)/(X-x))
   }
  }
 }
 const inner=roll[1]-roll[0],outer=roll[2]-roll[1]
 assert(outer>10&&inner>outer&&inner-outer<22,'abrupt sleeve cap turn '+roll)
 let step=0
 for(let k=105;k<=190;k++){
  assert(heights[k]>1400,'missing shoulder section')
  step=Math.max(step,Math.abs(heights[k]-heights[k+10]))
 }
 return step
}

// Cast lines through the posed upper arm in its own lateral direction.
// Check through the triceps as well as the cap. On the cropped plaid
// sleeves the 98 mm deltoid section ends just above the exposed arm.
function sleeveClearance(arm,sleeve,cropped){
 const inv=arm.upper.matrixWorld.clone().invert()
 const pose=m=>inv.clone().multiply(m.matrixWorld)
 const mat=pose(sleeve),{index,attributes:{position:p}}=sleeve.geometry
 const P=Array.from({length:p.count},(_,j)=>sleeve.getVertexPosition(j,new T.Vector3()).applyMatrix4(mat))
 const rows=new Map()
 for(let k=0;k<index.count;k+=3){
  const a=P[index.getX(k)],b=P[index.getX(k+1)],c=P[index.getX(k+2)]
  const end=Math.floor(100*Math.max(a.y,b.y,c.y))
  if(end< (cropped?-10:-28))continue
  const tri=[a,b,c]
  for(let j=Math.floor(100*Math.min(a.y,b.y,c.y));j<=end;j++){
   if(!rows.has(j))rows.set(j,[])
   rows.get(j).push(tri)
  }
 }
 const m=arm.mesh,skin=pose(m),q=m.geometry.attributes.position
 let gap=Infinity
 for(let j=0;j<q.count;j++){
  if(q.getY(j)<(cropped?1.34:1.186))continue
  const pt=m.getVertexPosition(j,vec).applyMatrix4(skin)
  let left=Infinity,right=-Infinity
  for(const [a,b,c] of rows.get(Math.floor(pt.y*100))||[]){
   const d=(b.y-a.y)*(c.z-a.z)-(b.z-a.z)*(c.y-a.y)
   if(Math.abs(d)<1e-14)continue
   const u=((pt.y-a.y)*(c.z-a.z)-(pt.z-a.z)*(c.y-a.y))/d
   if(u<0||u>1)continue
   const v=((b.y-a.y)*(pt.z-a.z)-(b.z-a.z)*(pt.y-a.y))/d
   if(v<0||u+v>1)continue
   const x=a.x+u*(b.x-a.x)+v*(c.x-a.x)
   left=Math.min(left,x)
   right=Math.max(right,x)
  }
  gap=Math.min(gap,pt.x-left,right-pt.x)
 }
 return 1000*gap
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
 let gap=Infinity
 for(const action of ['walk','watch','point','idle','grip'])for(let j=0;j<=8;j++){
  r.pose(j*.128,action)
  r.root.updateMatrixWorld(true)
  r.deform()
  if(id!==1)for(const arm of r.arms){
   const m=tops.find(o=>o.name==='双片袖 · '+arm.side)
   gap=Math.min(gap,sleeveClearance(arm,m,id===2))
  }
  for(const m of tops)if(m.isSkinnedMesh){
   for(let k=0;k<m.geometry.attributes.position.count;k+=11){
    m.getVertexPosition(k,vec).applyMatrix4(m.matrixWorld)
    assert(Number.isFinite(vec.length())&&vec.y>.3&&vec.y<2&&
     Math.abs(vec.x)<.9&&Math.abs(vec.z)<1,name+' pose bounds')
   }
  }
 }
 if(id!==1)assert(Number.isFinite(gap)&&gap>1,name+' upper arm outside sleeve '+gap)
 console.log(name,{triangles,maxError,drop10mm,upperArmClearanceXmm:id===1?null:gap})
}
