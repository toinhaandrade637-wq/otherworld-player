// Measure the actual indexed buffers used by WebGL and the CPU renderer.
import assert from 'node:assert/strict'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {height,stations} from './layout.js'
import {structures} from './structures.js'
import {actor,state} from './score.js'

const scene=new T.Scene()
const update=structures(scene,{season:1,height})
const get=name=>scene.getObjectByName(name)
const bounds=o=>new T.Box3().setFromObject(o,true)
const step=t=>{update(t,state(t));scene.updateMatrixWorld(true)}
const near=(a,b,d=.001)=>assert.ok(Math.abs(a-b)<d,`${a} vs ${b}`)
for(const [name,station] of [['F02 • camp',1],['F04 • ivory magnolias',2],['F10 • clock masonry',8]]){
 const {x,z}=get(name).position
 assert.deepEqual([x,z],stations[station])
}
step(0)
const shelter=get('F02 • cedar shelter'),camp=get('F02 • camp')
near(camp.position.y,height(camp.position.x,camp.position.z))
const centre=camp.position.clone()
shelter.traverse(o=>{
 if(!o.isMesh)return
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
  assert.ok(Math.hypot(v.x-centre.x,v.z-centre.z)>5.39,'shelter intersects return ring')
 }
})
const doors=scene.children.filter(o=>o.name==='F10 • sliding doors')
assert.equal(doors.length,2)
const width=()=>bounds(doors[1]).min.x-bounds(doors[0]).max.x
assert.ok(width()<=0)
near(bounds(get('F10 • clock masonry')).max.y,69)
const gate=get('F05 • sluice leaf'),closed=bounds(gate).max.y
step(146)
near(bounds(gate).max.y-closed,3.65)
assert.ok(bounds(gate).max.y<15.78,'gate shoulder touches stop')
step(502)
const drift=get('F05 • driftwood'),splash=get('F05 • pier splash')
assert.ok(!drift.visible&&!splash.visible)
step(506)
assert.ok(drift.visible&&splash.visible)
const contact=drift.position.clone()
near(contact.z,-32.218)
step(509)
assert.ok(drift.visible&&!splash.visible&&drift.position.x>contact.x+1)
step(510)
assert.ok(!drift.visible)
step(506)
near(drift.position.distanceTo(contact),0)
step(525)
const bench=get('F07 • salvage benches'),raft=get('F07 • pontoon')
assert.ok(bench.visible&&!raft.visible)
for(const i of [1,2,3,4,5]){
 const [x,y,z]=actor(525,i).target
 const ray=new T.Raycaster(new T.Vector3(x,y+.15,z),new T.Vector3(0,-1,0))
 const hit=ray.intersectObject(bench,true)[0]
 assert.ok(hit,'missing salvage work surface')
 near(hit.point.y,y,.022)
}
step(529)
assert.ok(!bench.visible&&raft.visible)
near(raft.position.y,2.45)
// Trace the actual hinged tread in both directions through the drawdown.
const ramps=[0,1,7,8].map(i=>[get('F07 • panel '+i),i<2?-1:1])
const v=new T.Vector3()
for(let j=0;j<=80;j++){
 const t=580+(j<=40?j:80-j)
 step(t)
 for(const [panel,sign] of ramps){
  for(let k=0;k<=10;k++)for(const z of [-1.04,-.5,0,.5,1.04]){
   v.set(sign*.2*k,0,z).applyMatrix4(panel.matrixWorld)
   if(t===580)near(v.y,2.45)
   // The high-water bank soil varies by up to 23 mm at the edges.
   assert.ok(v.y>=height(v.x,v.z)-.025,'gangway under bank at '+t)
  }
 }
}
step(620)
near(raft.position.y,.4)
assert.ok(get('F07 • outer shoe 1').rotation.z>.12)
// Sweep each actual door bound through the entire translation. A visible
// 4 m gap at the endpoint alone cannot exclude collisions inside a jamb.
const swept=doors.map(bounds)
step(1080)
const tri=new T.Triangle()
for(let i=0;i<doors.length;i++){
 const envelope=swept[i].union(bounds(doors[i]))
 get('F10 • clock masonry').traverse(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld)
  const ix=o.geometry.index.array
  for(let j=0;j<ix.length;j+=3){
   tri.setFromAttributeAndIndices(p,ix[j],ix[j+1],ix[j+2])
   assert.ok(!envelope.intersectsTriangle(tri),'door slides through masonry, root or cornice')
  }
 })
}
assert.ok(width()>=4)
step(525)
assert.ok(bench.visible&&!raft.visible&&width()<=0)
const winter=new T.Scene(),move=structures(winter,{season:3,height})
const panel=winter.getObjectByName('F08 • settling boards')
const knot=winter.getObjectByName('F08 • north knot')
const sample=t=>{
 move(t,state(t));winter.updateMatrixWorld(true)
 const ray=new T.Raycaster(new T.Vector3(50,4,-.57),new T.Vector3(0,-1,0))
 return ray.intersectObject(panel,true)[0].point.y
}
near(sample(1391.25),3.066)
const anchor=knot.position.clone()
near(sample(1392.25),2.946)
near(knot.position.distanceTo(anchor),0)
near(sample(1391.75),3.006)
console.log('Measured camp clearance, lift, pier impact, five raft contacts, tide, portal pockets and north landing')
