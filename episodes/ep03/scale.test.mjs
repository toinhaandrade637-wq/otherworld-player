// Project the posed meshes, not just a 1.72 m stick. Same preset as the
// 840 x 390 inspection frame. Returns fractions of the whole viewport.
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import assert from 'node:assert/strict'
import {structures} from './structures.js'
import {height,sheltered} from './layout.js'
import {crew} from './costume.js'
import {state,teams,actor} from './score.js'
import {atmosphere} from './atmosphere.js'
import {bootPositions} from './grounding.js'
import {cameras} from './scout.js'
const V=(...xyz)=>new T.Vector3(...xyz)
const [eye,target,fov]=cameras[1]
const camera=new T.PerspectiveCamera(fov,840/390,.05,500)
camera.position.set(...eye)
camera.lookAt(...target)
camera.updateMatrixWorld()
const scene=new T.Scene(),get=name=>scene.getObjectByName(name)
const stage=structures(scene,{height,season:1}),pose=crew(scene)
stage(0,state(0))
pose(0,true,null,state(0))
scene.updateMatrixWorld(true)
assert.equal(bootPositions(scene,camera,true).length,12)
assert.equal(bootPositions(scene,camera,false).length,0)
const frame=[]
for(const name of teams){
 const box=new T.Box3(),person=get(name),v=V()
 person.traverse(mesh=>{
  if(!mesh.isMesh)return
  const p=mesh.geometry.attributes.position
  for(let k=0;k<p.count;k++)box.expandByPoint(v.fromBufferAttribute(p,k).applyMatrix4(mesh.matrixWorld).project(camera))
 })
 const h=box.getSize(v).y*.5
 assert.ok(h>.105&&h<.232&&box.min.y> -1&&box.max.y<1,name+' '+h)
 frame.push(+(h*100).toFixed(1))
}
const ring=.5*(V(-83,4,101).project(camera).x-V(-93,4,101).project(camera).x)
assert.ok(ring>.39&&ring<.47,'ring framing '+ring)
pose(0,false,null,state(0))
assert.equal(bootPositions(scene,camera,true).length,0)
const camp=get('F02 • camp'),hut=get('F02 • cedar shelter')
const hearth=camp.localToWorld(camp.userData.hearth.clone())
const eaves=hut.userData.eaves.map(p=>hut.localToWorld(p.clone()))
assert.equal(eaves.length,75)
assert.ok(sheltered(...hut.localToWorld(V(1,1.71,1.3)).toArray()))
assert.ok(!sheltered(...hut.localToWorld(V(0,3.2,1.3)).toArray()))
assert.ok(!sheltered(...hut.localToWorld(V(0,.42,2.72)).toArray()))
const smoke=atmosphere(scene,0),rain=atmosphere(scene,1)
let wet=0
for(const t of [.14,1.4,5.9]){
 smoke(t,camera,state(0))
 rain(t,camera,state(360))
 const g=get('火塘 · 余烟').geometry
 let base=Infinity
 for(let k=0;k<g.attributes.position.count;k+=4)base=Math.min(base,V().fromBufferAttribute(g.attributes.position,k).distanceTo(hearth))
 assert.ok(base<.13,'hearth drift '+base)
 const drips=get('棚檐 · 滴雨').geometry
 for(let k=0;k<drips.drawRange.count;k++){
  const v=V().fromBufferAttribute(drips.attributes.position,k)
  assert.ok(eaves.some(p=>Math.hypot(v.x-p.x,v.z-p.z)<.26&&v.y<p.y+.001),'eave drift '+v.toArray())
  wet++
 }
}
assert.ok(wet>100)
let tracked=0
for(const [i,t] of [[0,139],[1,164],[3,525],[2,884],[0,1369],[0,1410],[0,1410.8],[1,1410.8]]){
 pose(t,true,null,state(t))
 scene.updateMatrixWorld(true)
 const neck=get(teams[i]).getObjectByName('neck')
 const aim=V(...actor(t,i).target).sub(neck.getWorldPosition(V())).normalize()
 const forward=V(0,0,1).applyQuaternion(neck.getWorldQuaternion(new T.Quaternion()))
 assert.ok(forward.dot(aim)>.56,'attention '+t+' '+teams[i]+' '+forward.dot(aim))
 tracked++
}
// Chen's block, the two braces and the late catch all use the same scene.
// Random seeks must leave Lin with just one unused forewarning at the stop.
for(const t of [1431,506,408.7,1431,1369,1410,1410.8,1431]){
 pose(t,true,null,state(t))
 scene.updateMatrixWorld(true)
 const lin=get(teams[0]),neck=lin.getObjectByName('neck')
 assert.ok(neck.matrixWorld.elements.every(Number.isFinite))
 if(t===1431){
  assert.equal(state(t).skills[0],1)
  const wrist=lin.getObjectByName('arm+ hand').getWorldPosition(V())
  const view=V(0,0,1).applyQuaternion(neck.getWorldQuaternion(new T.Quaternion()))
  assert.ok(view.dot(wrist.sub(neck.getWorldPosition(V())).normalize())>.8)
 }
}
console.log(JSON.stringify({standingHeightPercent:frame,ringWidthPercent:+(100*ring).toFixed(1),soles:12,gazeSamples:tracked,eaves:eaves.length,rainVertices:wet}))
