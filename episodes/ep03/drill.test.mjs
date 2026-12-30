// node drill.test.mjs. Independent of renderer, input devices and frame rate.
import assert from 'node:assert/strict'
import {createDrill} from './drill.js'
import {height,waterBase,rx,smooth} from './layout.js'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
// Independently intersect the actual indexed 320 m terrain lattice beneath
// each boot. Use the triangle plane, not the discontinuous nearest road grade.
const grid=new T.PlaneGeometry(320,320,400,400).rotateX(-Math.PI/2)
const sampleY=new Map(),P=new T.Vector3(),plane=new T.Plane()
function corner(index){
 const i=grid.index.getX(index)
 if(!sampleY.has(i)){
  const v=new T.Vector3().fromBufferAttribute(grid.attributes.position,i)
  v.y=Math.fround(height(v.x,v.z))
  sampleY.set(i,v)
 }
 return sampleY.get(i)
}
function meshHeight(x,z){
 const a=(x+160)/.8,b=(z+160)/.8,u=Math.floor(a),v=Math.floor(b)
 const q=(v*400+u)*6+(a-u+b-v>1?3:0)
 plane.setFromCoplanarPoints(corner(q),corner(q+1),corner(q+2))
 return -plane.distanceToPoint(P.set(x,0,z))/plane.normal.y
}
const clearance={actors:99,altar:99,flood:99,reach:0}
function ground(a){
 const st=a.state
 for(let i=0;i<6;i++){
  const {x,z,y}=a.actors[i]
  const {target,reach}=a.actors[i]
  if(target&&reach>.01){
   const distance=Math.hypot(x-target[0],z-target[2])
   clearance.reach=Math.max(clearance.reach,distance)
   assert.ok(distance<.70,'actor '+i+' outside reach at '+a.time)
  }
  let h=meshHeight(x,z)
  const platform=st.floating&&!st.drop&&x>=14&&x<=32&&Math.abs(z-51)<=1.04
  if(platform)h=2.45
  if(st.fallen&&z<21.75&&z> -1.68&&Math.abs(x-50)<1.1)h=3+(.066-.12*st.sag)*smooth(.14,-.1,z)*smooth(-1,-.74,z)
  if(st.season===3&&z>=59&&z<=68&&x>=13&&x<=32)h=Math.max(.27,h)
  for(let j=0;j<i;j++){
   const q=a.actors[j]
   clearance.actors=Math.min(clearance.actors,Math.hypot(x-q.x,z-q.z))
  }
  for(const [x0,z0,f,s] of [[-55,-35,8,0],[44,56,1,1],[57,-30,5,2]]){
   if(s>st.season)continue
   const r=Math.hypot(x-x0,z-z0)
   clearance.altar=Math.min(clearance.altar,r)
   if(r<2.74)h=f+.082*smooth(2.69,2.49,r)+.117*smooth(2.32,2.12,r)+.117*smooth(1.96,1.76,r)
  }
  assert.ok(Math.abs(h-y)<.002,'unsupported '+[st.time,i,x,y,z,h])
  const right=z< -29?7.8:13.8+16*smooth(18,7,Math.abs(z-56))
  if(x<rx(z)+right&&x>rx(z)-(z< -29?7.8:13.8)){
   const w=waterBase(z)+[.73+st.lift*.25,2.2-st.drop*2.05,.15,.27][st.season]*(.3+.7*smooth(-35,-13,z))
   assert.ok(y>=w-1e-6,'water '+a.time)
   if(st.season===1&&!st.drop&&x>=14)clearance.flood=Math.min(clearance.flood,y-w)
  }
 }
}

const steps=[
 ['gate','turn','spring'],
 ['split','vent','copy','raft','cross','close','drain','summer'],
 ['ford','fall','ahead','tie','clear','autumn'],
 ['ice','crack','wedge','bridge','press','pull','enter']
]
let checks=0
function check(d){
 const a=d.snapshot();checks++;ground(a)
 assert.equal(a.state.time,a.time)
 assert.ok(a.actors.length===6&&a.actors.every(v=>[v.x,v.z,v.y,v.theta,v.d,v.reach].every(Number.isFinite)))
 assert.ok(a.state.lights>=0&&a.state.lights<=3)
 assert.equal(a.state.open,a.season===3&&a.state.lights===3)
 assert.ok(!a.won||a.actors.every(v=>v.inside&&Math.abs(v.x-44)<=1.6&&v.z<=-60.379999))
 return a
}
function act(d,id,rate=.2){
 assert.equal(d.act(id),true,id+' '+d.snapshot().message)
 let a=check(d),n=0
 const seen=new Set()
 while(a.busy){
  if(rate<=.06){
   const {actors:p,state:v}=a
   if(v.preview){
    assert.ok(!v.gate&&!v.roots&&v.lift===0&&p[0].pose==='preview')
    seen.add('preview')
   }
   if(id==='split'&&p[2].pose==='signal'){
    assert.ok(p.every(q=>Math.hypot(q.x+92,q.z-24)<4))
    seen.add('warning')
   }
   if(id==='copy'&&p[2].pose==='crouch'){
    assert.ok(!v.floating&&!v.registered&&p[1].pose==='hold')
    assert.deepEqual(p[2].target,p[3].target)
    assert.deepEqual(p[2].target,[11.67,3.05,51.08])
    seen.add('witness')
   }
   if(id==='close'&&p[4].pose==='tie'){
    assert.ok(p[0].x<0&&p[4].x>32&&v.drop===0)
    seen.add('east')
   }
   if(id==='drain'&&p[0].pose==='signal'){
    assert.ok(p[4].pose==='signal'&&p[0].x<14&&p[4].x>32&&v.low)
    seen.add('signal')
   }
   if(id==='tie'&&p[0].pose==='tie'){
    assert.deepEqual(p[0].target,[51.08,3.055,19.581])
    assert.ok(p.slice(1).every(q=>q.z< -1)&&v.handed&&v.lashing)
    seen.add('wrap')
   }
   if(id==='wedge'&&p[3].pose==='crouch'){
    assert.deepEqual(p[3].target,[50.975,3.224,20.37])
    assert.ok(v.registered&&v.tied&&!v.wedge)
    seen.add('key')
   }
   if(id==='bridge'&&p[0].pose==='tie'&&p[0].reach>.98){
    assert.ok(v.wedge&&v.tied&&!v.sag&&!p[0].moving)
    assert.deepEqual(p[0].target,[51.08,3.055,19.581])
    seen.add('south')
   }
   if(id==='bridge'&&p[5].pose==='pull'){
    assert.ok(seen.has('south')&&v.sag>.98)
    assert.ok(p[4].pose==='pull'&&v.wedge)
    assert.deepEqual(p[4].target,p[5].target)
    seen.add('catch')
   }
   if(id==='pull'&&p[1].pose==='pull'){
    assert.deepEqual(p[0].target,p[1].target)
    seen.add('return')
   }
   if(id==='enter'&&p[0].inside)assert.ok(p.every(q=>q.inside))
  }
  const before=a
  d.tick(rate);a=check(d)
  assert.ok(++n<5000,id+' did not settle')
  for(let j=0;j<6;j++){
   const x=before.actors[j],y=a.actors[j]
   assert.ok(Math.hypot(y.x-x.x,y.z-x.z)<3.47*rate+1e-5,id+' exceeded route speed')
  }
 }
 const required={turn:'preview',split:'warning',copy:'witness',close:'east',drain:'signal',tie:'wrap',wedge:'key',bridge:'catch',pull:'return'}
 if(rate<=.06&&required[id])assert.ok(seen.has(required[id]),'missing '+required[id])
 assert.ok(!a.done||a.won,a.message)
 return a
}
function start(){
 const d=createDrill()
 assert.equal(d.act('turn'),false);assert.equal(d.act('start'),true)
 d.tick(9);assert.equal(d.snapshot().time,0);assert.equal(d.act('gate'),false)
 d.tick(1);assert.equal(d.snapshot().time,0);return d
}
function reject(d,id){
 const before=d.snapshot()
 assert.equal(d.act(id),false)
 const after=d.snapshot()
 assert.deepEqual(before.state,after.state)
 assert.deepEqual(before.actors,after.actors)
 assert.ok(after.message.length)
}
function campaign(rate,exercise=false){
 const d=start()
 for(let s=0;s<4;s++){
  const before=d.snapshot()
  assert.equal(before.time,s*360)
  assert.equal(before.season,s)
  assert.equal(before.state.lights,s)
  assert.ok(before.actors.every(a=>Math.hypot(a.x+88,a.z-101)<2))
  if(s===1)assert.ok(before.state.gate&&before.state.roots)
  if(s>=2)assert.ok(before.state.low&&!before.state.gate&&before.state.floating&&before.state.registered)
  if(s===3)assert.ok(before.state.tied&&before.state.fallen&&before.state.open)
  for(const id of steps[s]){
   const opts=check(d).actions
   assert.equal(opts[0].id,id)
   if(opts[1]&&opts[1].id!=='bell')reject(d,opts[1].id)
   if(id==='wedge'&&exercise){
    if(exercise==='auto'){
     const left=(1-d.snapshot().state.iceProgress)*20
     d.tick(left-.01);assert.equal(d.snapshot().state.out,-1)
     d.tick(.011);assert.equal(d.snapshot().state.iceProgress,1)
    }else assert.ok(d.act('risk'))
    reject(d,'wedge')
    assert.equal(d.snapshot().state.out,5)
    d.act('rescue');d.tick(43);assert.ok(d.snapshot().state.rescue>40)
    d.act('release');assert.equal(d.snapshot().state.rescue,0)
    d.act('rescue');d.tick(8);d.act('replace')
    assert.equal(d.snapshot().state.rescue,0)
    d.tick(44.99);assert.equal(d.snapshot().state.out,5)
    d.tick(4);assert.equal(d.snapshot().state.out,-1)
    assert.equal(d.snapshot().busy,false)
   }
   const a=act(d,id,rate)
   if(id==='turn')assert.equal(a.state.lift,1)
   if(id==='vent')assert.equal(a.state.impact,1)
   if(id==='bridge')assert.equal(a.state.sag,1)
   if(id==='close')assert.equal(a.state.lift,0)
   if(id==='cross')assert.ok(a.actors[0].x<0&&a.actors.slice(1).every(p=>p.x>32))
   if(id==='ahead')assert.ok(a.actors[0].z>=21&&a.actors.slice(1).every(p=>p.z< -1))
   if(id==='autumn'){assert.equal(a.state.lights,3);assert.equal(a.state.open,false);reject(d,'enter')}
   if(id==='wedge')assert.deepEqual(a.state.skills,[1,2,1,1,2,2])
  }
  if(s<3)act(d,'bell',rate)
 }
 const f=d.snapshot()
 assert.ok(f.done&&f.won&&f.state.pass===6&&f.time<1440)
 d.tick(500);assert.deepEqual(d.snapshot(),f)
 d.act('reset');assert.deepEqual(d.snapshot(),createDrill().snapshot())
 return f.time
}
const finishTimes=[campaign(.06),campaign(1.3),campaign(.27,true),campaign(.21,'auto')]
for(let target=0;target<4;target++){
 const d=start()
 for(let s=0;s<target;s++){
  for(const id of steps[s])act(d,id,2)
  d.act('bell')
 }
 if(target===0){d.tick(359);d.act('gate');d.tick(10)}
 else if(target===1)d.act('bell')
 else d.tick(502)
 const a=d.snapshot()
 assert.ok(a.done&&!a.won&&!a.busy)
 assert.equal(a.time,(target+1)*360)
}
// Replacing the rescuer en route must not leave Lin across Aye's approach.
for(const lead of ['rescue','replace']){
 const d=start()
 for(let s=0;s<3;s++){
  for(const id of steps[s])act(d,id,2)
  d.act('bell')
 }
 act(d,'ice',2);act(d,'crack',2);d.act('risk')
 d.act(lead);d.tick(1)
 act(d,lead==='rescue'?'replace':'rescue',.12)
 act(d,'wedge',.12);act(d,'bridge',.06)
}
const d=start();for(const id of steps[0])act(d,id,1)
d.tick(360-d.snapshot().time+3);assert.equal(d.snapshot().time,363);assert.equal(d.snapshot().season,1)
assert.ok(clearance.actors>.70&&clearance.altar>.92&&clearance.flood>.10,JSON.stringify(clearance))
console.log(JSON.stringify({checks,clearance,finishTimes,missedSeasons:4,successRuns:finishTimes.length,tests:'preparation, route speed, wrong order, persistence, ice catch-up, rescue release and change, deadlines, door, all six, reset'}))
