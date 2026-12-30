// Run with Node 22+. These are measurements of the posed meshes, not just the
// target marks. No browser, WebGL context or screenshot is required.
import assert from 'node:assert/strict'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {actor,teams,state,footing} from './score.js'
import {crew} from './costume.js'
import {createDrill} from './drill.js'

const scene=new T.Scene(),update=crew(scene),stats={}
const V=(...n)=>new T.Vector3(...n)
const people=teams.map(name=>scene.getObjectByName(name))
const joint=(i,part)=>people[i].getObjectByName(part)
const hand=(i,side)=>joint(i,'arm'+side+' hand')
const boot=(i,side)=>joint(i,'leg'+side+' boot')
const sole=(i,side)=>V(0,-.066,.009).applyMatrix4(boot(i,side).matrixWorld)
function pose(t){
 update(t,true,null,state(t))
 scene.updateMatrixWorld(true)
 for(let i=0;i<6;i++)for(const s of ['+','-']){
  assert.ok(boot(i,s).userData.sole)
  for(const [name,length] of [['leg'+s+' upper',.433],['leg'+s+' lower',.438],['arm'+s+' upper',.332],['arm'+s+' lower',.294]]){
   const link=joint(i,name)
   assert.ok(link.matrixWorld.elements.every(Number.isFinite))
   assert.ok(Math.abs(link.scale.y-length)<1e-6,'bone scaled at '+t+' '+name)
  }
 }
}
const probe=new T.Triangle(),closest=V()
function clearance(mesh,goal){
 const p=mesh.worldToLocal(V(...goal)),{index,attributes:{position}}=mesh.geometry
 let d=Infinity
 for(let k=0;k<index.count;k+=3){
  probe.a.fromBufferAttribute(position,index.getX(k))
  probe.b.fromBufferAttribute(position,index.getX(k+1))
  probe.c.fromBufferAttribute(position,index.getX(k+2))
  d=Math.min(d,probe.closestPointToPoint(p,closest).distanceTo(p))
 }
 return d
}
function measure(key,gap,budget){
 stats[key]=Math.max(stats[key]||0,gap)
 assert.ok(gap<budget,key+' clearance '+gap)
}
for(const [i,t] of [[1,164],[1,653],[0,1025]]){
 pose(t)
 measure('button',clearance(hand(i,'+'),actor(t,i).target),.013)
}
// For a moving wheel, evaluate each palm separately against the two contact
// marks on the rim, not the midpoint between the hands.
for(const t of [135,137.2,138.9,142.2,145.7,573,576,579]){
 pose(t)
 const [x,y,z]=actor(t,0).target
 for(const s of [-1,1]){
  const angle=Math.atan2(y-9.05,x+51)+.143*s
  measure('rim',clearance(hand(0,s<0?'-':'+'),[-51+.642*Math.cos(angle),9.05+.642*Math.sin(angle),z+.018]),.025)
 }
}
for(const [t,i] of [[525,1],[525,2],[576,4],[940,0],[1350,3],[1369,0],[1410,0]]){
 pose(t)
 const goal=actor(t,i).target.slice()
 // Measure the surface above the jig or split, not the locator under the solid key.
 if(i===2&&t===525||i===3&&t===1350){
  const block=scene.getObjectByName('F08 • carried key')
  goal[1]=block.position.y+.0385
  for(const s of ['+','-']){
   const pad=block.worldToLocal(V(.022,.052,0).applyMatrix4(hand(i,s).matrixWorld))
   assert.ok(pad.y>=.0385&&pad.y<.054&&Math.abs(pad.x)<.16&&Math.abs(pad.z)<.08)
  }
 }
 for(const s of ['+','-'])measure('bothHands',clearance(hand(i,s),goal),.04)
}
pose(884)
const key=scene.getObjectByName('F08 • carried key')
assert.ok(key.visible)
for(const i of [0,2]){
 const palm=V(.022,.052,0).applyMatrix4(hand(i,'+').matrixWorld)
 const p=key.worldToLocal(palm)
 measure('handoff',Math.hypot(Math.max(Math.abs(p.x)-.16,0),Math.abs(Math.abs(p.y)-.0385),Math.max(Math.abs(p.z)-.08,0)),.02)
}
for(const [i,s] of [[4,'+'],[5,'-']]){
 pose(1393);measure('catch',clearance(hand(i,s),actor(1393,i).target),.024)
}
// Both people must reach the same contact, not just Zhou reaching into air.
for(const t of [1410.68,1410.8,1410.9,1410.95]){
 pose(t)
 const mark=actor(t,1).target
 assert.deepEqual(mark,actor(t,0).target)
 for(const [i,side] of [[1,'-'],[0,'+']])measure('returnGrip',clearance(hand(i,side),mark),.015)
}
// Formation is monotone even as the hand opens. Verify ownership on both
// sides of the cut, then scrub backwards through the same events.
let maxForm=0
for(const t of [520,523,525,527,527.9,528,528.5]){
 pose(t);assert.ok(key.visible)
 const form=key.children[1].scale.y
 assert.ok(form>=maxForm);maxForm=form
}
assert.equal(maxForm,1)
pose(529);assert.ok(!key.visible)
for(const [t,i] of [[880,2],[887.4,0],[924,0],[1344,3],[887.4,0],[880,2]]){
 pose(t);assert.ok(key.visible)
 const atPalm=V(.0605,.052,0).applyMatrix4(hand(i,'+').matrixWorld)
 assert.ok(key.position.distanceTo(atPalm)<.003)
}
pose(1351.9);assert.ok(key.visible)
assert.ok(key.position.distanceTo(V(50.975,3.224,20.37))<.001)
pose(1352);assert.ok(!key.visible)
// The alternate rescuer approaches at a different angle. Test the hands
// against the world-space bar cylinder, including the ends of its span.
const rehearsal=createDrill()
for(const cmd of 'start gate turn spring bell split vent copy raft cross close drain summer bell ford fall ahead tie clear autumn bell ice crack risk'.split(' ')){
 assert.ok(rehearsal.act(cmd),cmd)
 for(let i=0;rehearsal.snapshot().busy;i++){assert.ok(i<1200);rehearsal.tick(.25)}
}
for(const cmd of ['rescue','replace']){
 assert.ok(rehearsal.act(cmd));rehearsal.tick(8)
 const s=rehearsal.snapshot()
 assert.ok(s.state.rescue>1&&s.state.holder===(cmd==='rescue'?0:4))
 update(s.time,true,s.actors,s.state);scene.updateMatrixWorld(true)
 const bar=scene.getObjectByName('F08 • rescue grip').getWorldPosition(V())
 for(const side of ['+','-']){
  const contact=V(.022,.052,0).applyMatrix4(hand(s.state.holder,side).matrixWorld)
  assert.ok(Math.abs(contact.x-bar.x)<.22)
  measure('bar',Math.abs(Math.hypot(contact.y-bar.y,contact.z-bar.z)-.052),.008)
 }
}
pose(502)
measure('pedal',clearance(boot(0,'-'),actor(502,0).footTarget),.05)
const grip=hand(0,'+'),before=grip.geometry.attributes.position.array.slice()
pose(139)
assert.notDeepEqual(grip.geometry.attributes.position.array,before)
pose(502)
assert.deepEqual(grip.geometry.attributes.position.array,before)
let planted=0,lift=0,last={}
for(let n=0;n<=30;n++){
 const t=1427+n/30
 pose(t)
 for(const s of ['-','+']){
  const p=sole(0,s),h=p.y-footing(p.x,p.z,3,false,true,1)
  lift=Math.max(lift,h)
  if(Math.abs(h)>.008){last[s]=null;continue}
  if(last[s]){
   measure('stanceDrift',p.distanceTo(last[s]),.018)
   planted++
  }
  last[s]=p
 }
}
assert.ok(planted>=12&&lift>.18)
console.log(JSON.stringify({rig:'hand and boot geometry',metres:stats,planted,peakSwingHeight:lift}))

// The shared target alone does not tell us whether the hand disappears
// inside the coiled rope. Probe from above against the rendered triangles.
const {height}=await import('./layout.js')
const {structures}=await import('./structures.js')
const set=new T.Scene(),apply=structures(set,{height,season:3})
const ropes=['F08 • first wraps','F08 • lashings','F08 • north knot'].map(n=>set.getObjectByName(n))
const beam=new T.Raycaster()
function checkRope(t,st){
 apply(t,st);set.updateMatrixWorld(true)
 for(const side of ['-','+']){
  const p=V(.022,.052,0).applyMatrix4(hand(0,side).matrixWorld)
  beam.set(V(p.x,4,p.z),V(0,-1,0))
  const hit=beam.intersectObjects(ropes.filter(r=>r.visible),true)[0]
  assert.ok(hit,'no support for '+side+' at '+t)
  measure('ropeSurface',Math.abs(p.y-hit.point.y),.017)
 }
}
for(const t of [940,1368.6,1369,1409.8,1410,1410.1,1410.2,1410.23,1369]){
 pose(t);checkRope(t,state(t))
}
const live=createDrill()
let liveHands=0
for(const cmd of 'start gate turn spring bell split vent copy raft cross close drain summer bell ford fall ahead tie clear autumn bell ice crack wedge bridge press'.split(' ')){
 assert.ok(live.act(cmd),cmd)
 let counter=0
 while(live.snapshot().busy){
  assert.ok(++counter<1800)
  live.tick(.2)
  const q=live.snapshot(),a=q.actors[0]
  if(a.pose!=='tie'||a.reach<1)continue
  update(q.time,true,q.actors,q.state);scene.updateMatrixWorld(true)
  checkRope(q.time,q.state);liveHands+=2
 }
}
assert.ok(liveHands>42)
console.log(JSON.stringify({ropeSurfaceMaxMetres:stats.ropeSurface,liveHands}))
