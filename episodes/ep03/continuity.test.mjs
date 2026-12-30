// Geometry checks for cinematic blocking. This is not a six-body physics simulation.
// Run in the module directory with node continuity.test.mjs
import {strict as assert} from 'node:assert'
import {actor,state,allowed,teams,mainLines,solo,acts,beats} from './score.js'
import {length,height} from './layout.js'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {structures} from './structures.js'
const hz=20, start=[0,360,720,1080]
const all=t=>teams.map((_,i)=>actor(t,i))
const close=(a,b,eps=.00001)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const entered=t=>all(t).filter(a=>a.inside).length
assert.equal(acts.length,12)
for(let s=0;s<4;s++){
 const q=start[s]
 assert.ok(all(q).every(p=>Math.hypot(p.x+60,p.z-65)<5))
 assert.equal(state(q).season,s)
 assert.equal(state(q).lights,s)
 assert.ok(beats[s].every(([t,key,id])=>state(t).season===s&&key.length&&id<9))
}
assert.equal(state(360).gate,true)
assert.equal(state(360).roots,true)
assert.equal(state(720).gate,false)
assert.equal(state(720).low,true)
assert.equal(state(1080).tied,true)
assert.equal(state(1079.999).open,false)
assert.equal(state(1080).open,true)
for(let [t,i,n,[x,y,z]] of [[164,1,1,[-55,8,-35]],[653,1,2,[44,1,56]],[1025,0,3,[57,5,-30]]]){
 const a=actor(t,i)
 assert.equal(a.pose,'touch');close(a.reach,1)
 assert.equal(state(t-.001).lights,n-1);assert.equal(state(t).lights,n)
 close(a.x,x);close(a.y,y+.316);close(a.z,z+.98)
 close(a.target[0],x);close(a.target[1],y+1.19);close(a.target[2],z+.428)
}
assert.equal(actor(500,0).pose,'pedal')
assert.deepEqual(actor(500,0).footTarget,[-51.74,8.16,-33.49])
for(const t of [499,499.5,500,502,561,561.5,562]){
 close(actor(t,0).footTarget[1],8.238-.078*state(t).pedal)
}
assert.equal(state(562).pedal,0)
assert.ok(state(562).bypass)
assert.equal(actor(576,0).pose,'wheel')
assert.ok(state(576).bypass)
assert.equal(state(527.99).registered,false)
assert.equal(state(528).registered,true)
assert.deepEqual(actor(525,2).target,actor(525,3).target)
assert.equal(actor(630,0).pose,'signal')
assert.ok(actor(515,0).z<0 && actor(515,1).z>49)
assert.ok(!allowed('pontoon',state(528.99))&&allowed('pontoon',state(529)))
assert.ok(!allowed('pontoon',state(580.001))&&!allowed('ford',state(619.999)))
assert.ok(allowed('ford',state(620)))
assert.ok(all(580).slice(1).every(a=>a.x>32.25&&a.y>2.2))
assert.deepEqual(actor(884,0).target,actor(884,2).target)
close(state(875).fallT,0);close(state(878).fallT,.5);close(state(881).fallT,1)
assert.ok(!allowed('log',state(880.999))&&allowed('log',state(881)))
assert.equal(state(884).fallen,true)
assert.deepEqual(beats[2].filter(b=>b[1]==='风倒巨木'||b[1]==='桥前交楔').map(b=>b[0]),[878,884])
assert.ok(all(881).every(a=>a.z>23))
assert.equal(actor(881,0).reach,0)
assert.equal(state(933.999).lashing,false)
assert.ok(state(934).lashing&&!state(934).tied)
assert.deepEqual(actor(940,0).target,[51.21,3.09,19.66])
assert.ok(state(944).tied&&!state(944).lashing)
assert.ok(all(934).slice(1).every(p=>p.z< -1))
assert.ok(actor(944,0).z>19&&actor(944,0).pose==='tie')
assert.ok(!allowed('log',state(1332))&&allowed('log',state(1352)))
assert.ok(actor(1352,3).target[2]>20 && actor(1410,0).target[2]<0)
assert.deepEqual(actor(1393,4).target,actor(1393,5).target)
close(actor(1411,1).z-actor(1410,1).z,.65)
assert.ok(actor(1411,1).pose==='pull')
assert.equal(entered(1430.9999),5);assert.equal(entered(1431),6)
assert.equal(state(1430.9999).won,false);assert.equal(state(1431).won,true)
close(actor(1431,0).z,-60.38)
assert.deepEqual(all(1431.5).map(p=>p.inside),all(1431).map(p=>p.inside))
// Probe the actual moving meshes without a browser. Distances are in metres.
function nearestSurface(group,point){
 group.updateMatrixWorld(true)
 let distance=Infinity
 const P=new T.Vector3(...point),Q=new T.Vector3(),tri=new T.Triangle()
 group.traverse(mesh=>{
  if(!mesh.isMesh)return
  const pos=mesh.geometry.attributes.position,I=mesh.geometry.index.array
  for(let i=0;i<I.length;i+=3){
   tri.a.fromBufferAttribute(pos,I[i]).applyMatrix4(mesh.matrixWorld)
   tri.b.fromBufferAttribute(pos,I[i+1]).applyMatrix4(mesh.matrixWorld)
   tri.c.fromBufferAttribute(pos,I[i+2]).applyMatrix4(mesh.matrixWorld)
   distance=Math.min(distance,tri.closestPointToPoint(P,Q).distanceTo(P))
  }
 })
 return distance
}
const contacts={}
for(const season of [0,1,2,3]){
 const scene=new T.Scene(),update=structures(scene,{height,season})
 const object=name=>scene.getObjectByName(name)
 const rotor=t=>{update(1000,state(t));return object('F05 • waterwheel').rotation.z}
 if(season===0){
  close(rotor(0),rotor(135));assert.ok(rotor(145)<rotor(138))
 }else if(season===1){
  const speed=t=>Math.abs(rotor(t+.01)-rotor(t))/.01
  assert.ok(speed(572)>speed(578)&&speed(578)>speed(582))
  close(speed(584),0);close(rotor(584),rotor(719))
  const before=rotor(579);rotor(601);close(before,rotor(579))
  const foot=actor(502,0).footTarget
  update(502,state(502))
  const plate=object('F05 • pressure pedal')
  close(plate.position.y,7.922)
  // Foot centre = raised sole + avatar floor bias, with toe offset to the north.
  contacts.foot=nearestSurface(plate,[foot[0],foot[1]+.072,foot[2]-.043])
  assert.ok(contacts.foot<.068)
  update(562,state(562));close(plate.position.y,8)
 }else if(season===2){
  const turns=object('F08 • first wraps'),rope=object('F08 • lashings')
  update(933.9,state(933.9));assert.ok(!turns.visible&&!rope.visible)
  update(940,state(940));assert.ok(turns.visible&&!rope.visible)
  contacts.tie=nearestSurface(turns,actor(940,0).target)
  assert.ok(contacts.tie<.055)
  update(944,state(944));assert.ok(turns.visible&&rope.visible)
  update(939,state(939));assert.ok(turns.visible&&!rope.visible)
  close(rotor(720),rotor(1079))
 }else{
  close(rotor(1080),rotor(1431))
  assert.ok(object('F08 • first wraps').visible&&object('F08 • lashings').visible)
 }
}
const peak=[0,0,0,0],nearest=[99,99,99,99],crossings=new Set(), ford=new Set()
const altars=[[-55,-35],[44,56],[57,-30]]
let prev=null,maxReach=0
// At each frame check the six centres, all fifteen pairs, bridge bounds and active targets.
for(let frame=0;frame<1440*hz;frame++){
 const t=frame/hz,st=state(t),s=st.season,P=all(t)
 for(let i=0;i<6;i++){
  const a=P[i]
  assert.ok([a.x,a.y,a.z,a.d,a.theta].every(Number.isFinite))
  if(frame%(360*hz)!==0){
   const b=prev[i],v=hz*Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)
   peak[s]=Math.max(peak[s],v)
   assert.ok(v<4.4,'discontinuous move '+t+' '+i+' '+v)
   assert.ok(a.d+.0001>=b.d,'reversed route '+t+' '+i)
  }
  for(let k=0;k<i;k++)nearest[s]=Math.min(nearest[s],distance(a,P[k]))
  for(let j=0;j<=Math.min(s,2);j++){
   const [x,z]=altars[j]
   assert.ok(Math.hypot(x-a.x,z-a.z)>.92,'entered pillar '+t+' '+i)
  }
  if(a.reach>.99&&a.target)maxReach=Math.max(maxReach,Math.hypot(a.target[0]-a.x,a.target[2]-a.z))
  if(s===1&&a.x>14&&a.x<32&&Math.abs(a.z-51)<1.1){
   assert.ok(i>0&&st.floating&&st.drop===0)
   close(a.y,2.45);crossings.add(i)
  }
  if(a.x>20&&a.x<26&&a.z>62) {
   assert.ok(st.low);ford.add(s+'-'+i)
  }
  if(a.x>30&&a.z<21&&a.z> -1){
   assert.ok(st.fallen&&Math.abs(a.x-50)<=.9)
   if(st.crack&&!st.wedge)assert.ok(i===3&&a.z>=20.3)
   close(a.y,3)
  }
  if(a.inside)assert.ok(st.open&&Math.abs(a.x-44)<1.65)
 }
 prev=P
}
assert.ok(nearest.every(d=>d>.70))
assert.ok(maxReach<.64)
assert.deepEqual([...crossings].sort(),[1,2,3,4,5])
assert.equal(ford.size,13)
console.log(JSON.stringify({hz,contacts,frames:1440*hz,routeMetres:mainLines.map(length),soloMetres:length(solo),nearest,peak,maxReach,raftCrossers:crossings.size,fordCrossings:ford.size,entry:[entered(1430.9999),entered(1431)]},null,2))
