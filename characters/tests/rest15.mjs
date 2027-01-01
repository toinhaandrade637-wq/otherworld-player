// CPU checks for the fitting stance in the 1760 mm master, with no camera.
// These sample key joint positions and pad distances, not the whole cloth simulation.
import assert from 'node:assert/strict'
import * as T from '../r8/three.js'
import {design} from '../r8/design.js'
import {makeRig} from '../r11/rig.js'
import {addBottoms} from '../r11/bottoms.js'
import {groom} from '../r11/groom.js'

const V=()=>new T.Vector3()
const degrees=x=>x*180/Math.PI
const armature=(r,j)=>r.torso.worldToLocal(j.getWorldPosition(V()))
const metric=(p,q)=>p.distanceTo(q)*1000

function brimDistances(r) {
 const mesh=r.arms[0].mesh,skin=mesh.geometry.attributes.skinIndex
 const triangles=[],point=V(),surface=V()
 const distance=new Map([[5,Infinity],[16,Infinity]])
 const headSpace=r.head.matrixWorld.clone().invert(),local=V()
 for(const name of ['帽檐','包边']){
  const hat=r.root.getObjectByName(name),geometry=hat.geometry
  const v=Array.from({length:geometry.attributes.position.count},(_,k)=>
   hat.getVertexPosition(k,V()).applyMatrix4(hat.matrixWorld))
  const indices=geometry.index.array
  for(let k=0;k<indices.length;k+=3){
   const tri=new T.Triangle(v[indices[k]],v[indices[k+1]],v[indices[k+2]])
   triangles.push([tri,new T.Box3().setFromPoints([tri.a,tri.b,tri.c]).expandByScalar(.001),name==='帽檐'?5:16])
  }
 }
 for(let i=0;i<skin.count;i++){
  const digit=skin.getX(i)
  if(digit<3||digit>16)continue
  mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
  local.copy(point).applyMatrix4(headSpace)
  assert(local.x<-.047,'finger over centre of brow')
  if(!distance.has(digit))continue
  // Opposed pads, not four straight fingers across the peak.
  assert(digit===5?local.y>.042:local.y<.042,'pinch on wrong side of visor')
  for(const [tri,box,id] of triangles)if(id===digit&&box.containsPoint(point)){
   distance.set(digit,Math.min(distance.get(digit),metric(point,tri.closestPointToPoint(point,surface))))
  }
 }
 return Array.from(distance.values())
}

for(const id of [0,1,2,3,4,5,6,7]){
 const c={...design(id,0),detail:'full'},r=makeRig(c)
 const dressing=id===0||id===4?addBottoms(c,r):null
 if(id===4){
  const mount=new T.Group()
  mount.scale.setScalar(.001)
  r.head.add(mount)
  groom(c,mount,()=>new T.Texture())
 }
 let closest=null,largestTwist=0,largestBend=0,largestCurl=0
 for(let k=0;k<=32;k++){
  r.pose(k/8,'idle')
  r.root.updateMatrixWorld(true)
  r.deform()
  dressing?.()
  if(id===4&&k%16===0){
   const distances=brimDistances(r)
   assert(distances.every(d=>d<.55),'detached fingers on cap '+distances)
   closest=distances.map(v=>+v.toFixed(3))
  }
  for(const arm of r.arms){
   const wrist=armature(r,arm.hand)
   if(id===0||(id===4&&arm.s>0)){
    const x=(id===0?173:186)*arm.s
    const y=id===0?-36:-29,z=id===0?56:68
    assert(metric(wrist,new T.Vector3(x,y,z).multiplyScalar(.001))<2,'pocket entry')
    const palm=armature(r,arm.joints[6])
    assert(palm.y<-.108&&palm.z>.065,'palm outside pocket')
    continue
   }
   if(id===4||id===6){
    if(id===6&&arm.s>0){
     const elbow=armature(r,arm.fore),palm=armature(r,arm.joints[6])
     assert(metric(wrist,new T.Vector3(.182,.028,.098))<1,'left wrist away from jacket hem')
     assert(elbow.x>wrist.x+.08&&palm.x<wrist.x-.03,'hand should rest across hip')
    }
    continue
   }
   const roll=degrees(arm.twist.quaternion.angleTo(new T.Quaternion()))
   const bend=degrees(arm.hand.quaternion.angleTo(arm.twist.quaternion))
   const curl=degrees(arm.joints.slice(12,15).reduce((v,bone)=>v+Math.abs(bone.rotation.z),0))
   largestTwist=Math.max(largestTwist,roll)
   largestBend=Math.max(largestBend,bend)
   largestCurl=Math.max(largestCurl,curl)
   assert(wrist.y<-.070&&wrist.y>-.092,'wrist height '+c.name)
   assert(roll<31&&bend<17&&curl<45,'excessive twist, flexion or curl '+c.name)
  }
 }
 if(id===5){
  assert(r.arms[0].twist.getObjectByName('手链'))
  assert(!r.arms[1].twist.getObjectByName('手链'))
  assert(largestTwist<24&&largestBend<9&&largestCurl<38)
 }
 console.log(c.name,closest?{brimMM:closest}:id===0?'pockets':id===6?'bag and hip':{
  relaxedRoll:Math.round(largestTwist),wrist:Math.round(largestBend),littleFlexion:Math.round(largestCurl)})
}
