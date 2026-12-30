// Run from any folder with Node 22+. Real geometry, skinning and rule gates,
// with only texture painting and DOM replaced. No screenshot claims.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as THREE from '../../assets/props/vendor/three-r170/three.module.min.js'
const root=new URL('./',import.meta.url),src=['kit','workshop','tower','route','city','vehicles','actors','sequence','rules'].map(x=>fs.readFileSync(new URL(x+'.js',root),'utf8')).join('\n')
const document={createElement:()=>{let ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,p)=>p in o?o[p]:()=>{}});return {getContext:()=>ctx}}}
const scene=new THREE.Scene()
let {stage,shots,acts,trial}=Function('THREE','document','window','scene',src.replace('ld=new T.TextureLoader()','ld={load:()=>new T.Texture()}')+';initMat05();return {stage:stage05(scene),shots:shots05,acts:acts05,trial:Trial05}')(THREE,document,{},scene)
// R2: failed pose, retry, low and high frame rate, linkage cycling.
const {cars,combo,core}=stage.vehicles
const cuts=[.08,.25,.5,.65,.8,.95,1]
const gradeCuts=Array.from({length:10},(_,i)=>[(10*i+4)/100,(10*i+9)/100]).flat().concat(1)
let report={accepted:[],rejected:[],largestRodError:0}
function run(t,k,frames,mutate,expected){
 assert(t.start())
 let valid=true
 for(const f of frames){
   stage.set(k,f,0,k===22)
   if(mutate)mutate(f)
   valid=t.inspect(stage)
   if(expected)assert(valid,k+' / '+f+' '+t.status().reason)
 }
 assert.equal(valid,expected,'stage '+k+' result')
 const s=t.status()
 assert.equal(s.completed,expected?k:k-1)
 assert(!s.running)
 if(!expected)report.rejected.push([k,s.reason])
}
const errors={
 4:f=>{if(f===.5)cars[0].userData.wheels[0][0].rotation.x=0},
 5:f=>{if(f===1)cars[1].userData.fit(0)},
 6:f=>{if(f===.95)cars[1].userData.brake(0)},
 7:f=>cars[2].position.x+=5,
 8:f=>cars[1].position.z+=5,
 9:f=>{if(f===.5)cars[0].position.y-=2},
 10:f=>stage.actors[1].position.x+=1,
 11:f=>cars[0].position.x+=6,
 12:f=>stage.baton.position.x+=1,
 13:f=>cars[1].userData.brake(0),
 14:f=>cars[2].position.z+=4,
 15:f=>cars[2].visible=false,
 16:f=>stage.actors[4].position.y+=2,
 17:f=>cars[1].position.x+=3,
 18:f=>core.position.y+=1,
 19:f=>stage.actors[5].position.x+=1,
 20:f=>combo.userData.brake(0),
 21:f=>stage.clip.scale.x=2,
 22:f=>stage.tower.lamp.material.emissive.setHex(0)
}
// R3. Mutate the object while retaining the sampled stage flags and times.
// Restore persistent geometry as well as per-frame state before retrying.
const adverse=[
 [1,'离开闸口撞向师傅',f=>{if(f===.25)stage.actors[5].position.copy(stage.actors[6].position)}],
 [5,'配重试装时左手松开侧把',f=>{if(f===.5)stage.actors[2].userData.grasp(-1,cars[1].localToWorld(new THREE.Vector3(-.2,.8,-.61)))}],
 [8,'同组队员中途离车',f=>{if(f===.5)stage.actors[1].position.x+=.34}],
 [8,'接力中途后退',f=>{if(f===.5)stage.state.routeD[0]=stage.state.routeD[0]*.24}],
 [15,'第三棒越出车道又回线',f=>{if(f===.5){cars[2].position.x+=3;stage.actors[4].position.x+=3;stage.actors[5].position.x+=3;stage.baton.position.x+=3}}],
 [18,'师傅越过黄线参与合体',f=>{if(f===1)stage.actors[6].position.x=20}],
 [20,'合体车偏离中央塔坡',f=>{if(f===.44){combo.position.x+=.51;core.position.x+=.51}}],
 [0,'准备时离位',()=>stage.actors[0].position.x+=1],
 [1,'未过仓门',()=>stage.actors[5].position.z-=8],
 [2,'料件错道',()=>stage.materials[2].position.x-=9],
 [2,'物料搬运中途松手',f=>{if(f===.5)stage.actors[1].position.x+=.4}],
 [3,'未装前轮',()=>cars[1].userData.wheels[2][0].visible=false],
 [4,'驾驶员松开划杆',()=>stage.actors[4].position.y+=.35],
 [5,'连杆脱销',()=>cars[2].userData.links[0].bar.position.x+=.2],
 [6,'刹瓦错开轮胎',()=>cars[1].userData.brakes[0].shoe.position.x+=.15],
 [7,'候场车遇开桥',()=>stage.road.update(0,1)],
 [9,'飞跃时桥面合拢',()=>stage.road.update(0,0)],
 [9,'桥轴未随动',()=>stage.road.trunnions[0][0].rotation.z=0],
 [12,'牌和双方同时离区',()=>{for(const o of [stage.actors[0],stage.actors[2],stage.baton])o.position.z+=4}],
 [12,'待发车在区内抢跑',f=>{if(f>=.25)cars[1].position.x-=.15}],
 [13,'车内传牌脱手',f=>{if(f===.5)stage.baton.position.y+=1}],
 [14,'交棒车辆重叠',()=>cars[2].position.x=cars[1].position.x],
 [15,'第三棒丢牌',()=>stage.baton.visible=false],
 [16,'推车时丢牌',()=>stage.baton.position.y+=.7],
 [20,'牵引少一人',f=>{if(f===.34)stage.actors[3].position.z+=.27}],
 [21,'伸缩推把脱手',()=>stage.press.visible=false],
 [21,'伸缩推把偏离双手',f=>{if(f===.65)stage.pressGrips[1].position.y+=.12}],
 [21,'入槽少一人',f=>{if(f===1)stage.actors[1].position.x+=.3}],
 [21,'卡榫离槽',()=>stage.clip.position.z+=.23],
 [21,'上限位块未就位',()=>stage.stops.scale.x=1.31],
 [22,'灯为红色',()=>stage.tower.lamp.material.emissive.setHex(0xff1100)],
 [22,'发光强度为零',()=>stage.tower.lamp.material.emissiveIntensity=0],
 [22,'主轴末帧跳转',f=>{if(f<1)stage.state.shaft=stage.tower.shaft.rotation.y=.52}],
 [22,'主轴倒转',()=>stage.state.shaft=stage.tower.shaft.rotation.y=-stage.state.shaft]
]
report.adverse=[]
for(const variant of [0,1,2]){
 const t=trial()
 for(let k=0;k<=22;k++){
   if(k===2)for(let i=0;i<3;i++)assert(t.take(i))
   if(!variant)for(const [stageId,name,mutate] of adverse)if(stageId===k){
     run(t,k,k===20?gradeCuts:cuts,mutate,false)
     report.adverse.push([k,name,t.status().reason])
     cars[1].userData.wheels[2][0].visible=true
     cars[1].userData.brakes[0].shoe.position.x=.579
   }
   if(k>=4&&variant===0){
     run(t,k,[1],null,false)
     run(t,k,k===20?gradeCuts:cuts,errors[k],false)
     if(k===20){
       run(t,k,gradeCuts,f=>{if(f===.49)stage.kneePad.visible=false},false)
       run(t,k,gradeCuts,f=>{if(f===.74)stage.shoulderBar.visible=false},false)
       run(t,k,gradeCuts,f=>{if(f===.59)combo.userData.brake(0)},false)
       run(t,k,gradeCuts,f=>{if(f===.24)combo.userData.brake(1)},false)
     }
     if(k===6){
       run(t,k,cuts,f=>{if(f===.25)cars[1].userData.load.visible=false},false)
       run(t,k,cuts,f=>{if(f===.5)cars[2].userData.fit(0)},false)
     }
   }
   let frames=(k===20?gradeCuts:cuts).slice()
   if(variant>0)for(let i=0;i<variant*30-1;i++)frames.push((i+1)/(variant*30))
   frames.sort((a,b)=>a-b)
   run(t,k,frames,null,true)
 }
 assert(t.status().result.includes('成功'))
 report.accepted.push(t.status().proof.length)
}
const doors=cars[2].userData
let driveError=0,driveSamples=0
for(const car of [cars[0],cars[2],combo]){
 const wheels=car.userData.pulleys
 assert(wheels.length===4)
 for(let j=0;j<121;j++){
   car.userData.spin(j*.051)
   for(let i=0;i<4;i+=2){
    const speeds=wheels.slice(i,i+2).map(({rotor,radius})=>rotor.rotation.x*radius)
    driveError=Math.max(driveError,Math.abs(speeds[0]-speeds[1]),Math.abs(speeds[0]+j*.051))
    driveSamples++
   }
 }
}
assert(driveError<1e-8)
report.transmission={driveSamples,maxPhaseErrorM:driveError}
for(const fit of [0,.2,.4,.6,.8,1])for(let j=0;j<=250;j++){
 doors.fit(fit);doors.drive(j*.021)
 for(const {arm,crank,bar,length,s} of doors.links){
  const pin=new THREE.Vector3(0,.038,0).applyQuaternion(crank.quaternion).add(crank.position)
  const end=new THREE.Vector3(0,0,length).applyQuaternion(bar.quaternion).add(bar.position)
  const near=new THREE.Vector3(0,.142-(s===1?0:.04*(1-fit)),0).applyQuaternion(arm.quaternion).add(arm.position)
  const e=Math.max(Math.hypot(pin.y-end.y,pin.z-end.z),Math.hypot(near.y-bar.position.y,near.z-bar.position.z))
  report.largestRodError=Math.max(report.largestRodError,e)
  assert(e<1e-6,'disconnected linkage')
 }
}
const {actors:A,vehicles:{cars:C,combo:B,core:D}}=stage,V=(...a)=>new THREE.Vector3(...a),hand=(i,s)=>A[i].userData.hand(s),round=v=>Math.round(v*1e6)/1e6
let rootGap=0,handGap=0;report.closest={};
let m={},extra={},near=Infinity
function max(k,d,n){if(!m[k]||m[k].d<d)m[k]={d:round(d),n}}
for(let k=0;k<=23;k++) {
 let all=[...A.slice(0,6),...C,B,D,stage.baton]
 if(k>0){
 let prev=all.map(o=>o.visible?o.position.clone():null)
 let old=A.slice(0,6).map(o=>[-1,1].map(e=>o.userData.hand(e)))
 stage.set(k,0)
 let jumps=all.map((o,i)=>o.visible&&prev[i]?round(o.position.distanceTo(prev[i])):'-')
 rootGap=Math.max(rootGap,...jumps.filter(Number.isFinite))
 let h=A.slice(0,6).map((o,i)=>Math.max(...[-1,1].map((e,j)=>round(old[i][j].distanceTo(o.userData.hand(e))))))
 if(k!==23) handGap=Math.max(handGap,...h)
 }
 let old
 for(let n=0;n<=40;n++){
  let f=n/40,s=stage.set(k,f)

  if(k>=8&&k<=17){
   if(old)max('batonStep',old.distanceTo(stage.baton.position),[k,n])
   max('batonGap',Math.min(...A.flatMap((o,i)=>[-1,1].map(side=>o.userData.hand(side).distanceTo(stage.baton.position)))),[k,n])
   old=stage.baton.position.clone()
  }
  if(k===17)for(let i=0;i<2;i++)near=Math.min(near,C[i].position.distanceTo(C[i+1].position))
  for(let i=0;i<6;i++)for(let side of [-1,1]){
    const p=hand(i,side),x=[k,n,i,side]
    if((k===5&&f>.5||k===6&&f>.66||k===13&&f>.68)&&i===2&&side===1)max("brake chair",p.distanceTo(C[1].userData.brakePad()),x)
    if(k===23)max("child",hand(7,1).distanceTo(C[1].userData.brakePad()),x)
    if(k===16&&f>=.28&&i>=4||k===17&&i>=4)max("door push",p.distanceTo(C[2].localToWorld(V((i===4?-1:1)*.39+side*.177,.902,1.14))),x)
    if(k===19&&f>.1&&f<.73){
     const ss=[0,1,4].includes(i)?-1:1,zz=[1,0,1,0,-1,-1][i];max("lift",p.distanceTo(stage.carry.localToWorld(V(ss*1.08,.295,zz*.85-ss*side*.17))),x)
    }
    if(k===20){
     if(i===0)max("push",p.distanceTo(B.localToWorld(V(side*.315,.819,1.753))),x)
     if(i===2&&side===-1)max("combo brake",p.distanceTo(B.userData.brakePad()),x)
     if(i!==0&&i!==2&&f<.88){let q=stage.bars[i>=4?1:0].position.clone();q.x=p.x;max('pull',p.distanceTo(q),x)}
    }
    if(k===22&&i<2){let q=p.clone().sub(D.position);max('push final',Math.abs(Math.hypot(q.x,q.z)-.426),x)}
    if((k===4||k===6||k===15)&&((i===4&&side===-1)||(i===5&&side===1)))max('drive',p.distanceTo(C[2].userData.grip(side)),x)
  }
 }
}
for(let k of [3,10,16,17,18,19,20,21]){
 let pair,min=Infinity,gap=0
 for(let n=0;n<=80;n++){
  stage.set(k,n/80)
  for(let i=0;i<6;i++){
   for(let j=0;j<i;j++){
    const d=A[i].position.distanceTo(A[j].position)
    if(d<min){min=d;pair=[i,j,n/80]}
   }
  }
  if(k===10&&n>=30&&n<=55)for(let s of [-1,1])gap=Math.max(gap,hand(1,s).distanceTo(stage.guard.localToWorld(V(-.055,.063,s*.145))))
 }
 report.closest[k]=[round(min),pair];assert(min>.54);if(k===10){report.guardGap=round(gap);assert(gap<.013)}
}
report.rootGap=rootGap;report.handGap=handGap;report.distances=m;report.minCarCentre=round(near)
let shoulder=0,knee=0,stops=0
for(let i=0;i<=800;i++){
 const s=stage.set(20,i/800)
 const e=A[0].userData.shoulder(-1).distanceTo(stage.shoulderBar.userData.contact())
 shoulder=Math.max(shoulder,Math.abs(e-.076))
 if(s.brake>.62){
   const d=A[2].userData.knee(-1).distanceTo(stage.kneePad.userData.contact())
   knee=Math.max(knee,Math.abs(d-.071))
 }
 if(i%80===72&&s.brake>.98)stops++
}
report.slope={stops,shoulderDeviation:round(shoulder),kneeDeviation:round(knee)}
assert(stops===10&&shoulder<.003&&knee<.011,JSON.stringify(report.slope))
assert.equal(report.rejected.length,44+adverse.length)
assert(rootGap<.001&&handGap<.015&&near>2.8)
for(const [what,limit] of Object.entries({
 drive:.033,'door push':.001,'brake chair':.001,lift:.001,pull:.004,push:.001,
 'combo brake':.020,child:.021,batonGap:.10,'push final':.001
}))assert(m[what].d<limit, what+' exceeds tolerance')
// Include the out-of-phase empty test. The physical grip is a 43 mm radius
// wooden ball. Measure both hands at 1,201 phases per run, independently
// of the coarse snapshots and the wider challenge input threshold.
let knobGap=0
for(const k of [4,6,15])for(let n=0;n<=1200;n++){
 stage.set(k,n/1200)
 for(const side of [-1,1])knobGap=Math.max(knobGap,hand(side<0?4:5,side).distanceTo(C[2].userData.grip(side)))
}
report.grip={samples:3*1201*2,radius:.043,maxCentreDistance:round(knobGap)}
assert(knobGap<.043,'palm lost wooden grip')
// Check actual transformed leaves, excluding the overlapping bearing journals.
// The abutment pocket is measured from the hinge to the end of the rigid beam.
const road=stage.road
let rear=0
for(let i=0;i<=80;i++){
 road.update(0,i/80)
 for(let [j,g] of road.gates.entries()){
  const side=j?1:-1, angle=g.rotation.x+Math.atan(.95/7)
  for(let [wheel,sign] of road.trunnions)if(sign===side)assert(Math.abs(angle-wheel.rotation.z)<1e-7)
  const bb=new THREE.Box3().setFromObject(g,true)
  rear=Math.max(rear,side>0?bb.max.z-g.position.z:g.position.z-bb.min.z)
  if(!i){
   const end=g.localToWorld(V(0,0,-side*Math.hypot(7,.95)/2))
   assert(end.distanceTo(road.point(road.air+3.5,false))<1e-6)
  }
 }
}
report.hinge={sweep:round(rear),pocket:road.pocket,clearance:round(road.pocket-rear)}
assert(road.pocket-rear>.085)
// Sample the external contour of kit.gear at all tooth-profile breakpoints.
// Both wheels have the same diameter. Intersect each linear edge at a fixed Y.
function contour(angle,sign,teeth){
 const points=[]
 for(let k=0;k<teeth;k++)for(let [t,r] of [[0,.9],[.15,.9],[.23,1],[.64,1],[.72,.9]]){
  const a=(k+t)*Math.PI*2/teeth+angle,x=r*Math.cos(a)
  if(x*sign>.7)points.push([x,r*Math.sin(a)])
 }
 return points
}
function extent(poly,y){
 let far=-1
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  if((a[1]<=y)!=(b[1]<=y))far=Math.max(far,Math.abs(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])))
 }
 return far
}
report.gearGaps=[]
for(let k=0;k<6;k+=2){
 const [left,rate,r,teeth]=road.pivots[k],[right,other,R,N]=road.pivots[k+1]
 assert(r===R&&teeth===N&&rate===-other)
 let gap=Infinity,dx=right.parent.position.x-left.parent.position.x
 for(let i=0;i<241;i++){
  road.update(i*Math.PI*2/(241*teeth*other),0)
  const a=contour(left.rotation.z,1,teeth),b=contour(right.rotation.z,-1,teeth)
  for(const [,y] of [...a,...b])if(Math.abs(y)<.34)gap=Math.min(gap,dx-r*(extent(a,y)+extent(b,y)))
 }
 assert(gap>.014)
 report.gearGaps.push(round(gap))
}
// R5. Check the lifting and set-down strokes, not just the walk. Sampling
// at a hand anchor does not establish clearance for the whole palm.
let nearestGate=Infinity,materialGrip=0,bagGrip=0,materialCount=0,bagCount=0
for(const k of [1,2,3,5,6])for(let n=0;n<=120;n++){
 const f=n/120
 if(k===3&&f>.12||k===2&&f<.052||k===5&&f<.2||k===6&&f>.88)continue
 stage.set(k,f)
 if(k===1)for(const a of A.slice(0,6))nearestGate=Math.min(nearestGate,a.position.distanceTo(A[6].position))
 if(k===2||k===3)for(let i=0;i<6;i++){
   const side=i%2?1:-1,j=i>>1
   const target=stage.materials[j].localToWorld(V(side*[.234,.258,.344][j],j===2?.015:0,0))
   materialGrip=Math.max(materialGrip,hand(i,side).distanceTo(target));materialCount++
 }
 if(k===5||k===6){
   const target=C[1].userData.load.userData.handle(-1)
   bagGrip=Math.max(bagGrip,hand(2,-1).distanceTo(target));bagCount++
 }
}
report.pickup={nearestTeacherOnEntry:round(nearestGate),materialCount,materialGrip:round(materialGrip),bagCount,bagGrip:round(bagGrip)}
assert(nearestGate>.58&&materialGrip<.02&&bagGrip<.021,JSON.stringify(report.pickup))
console.log(JSON.stringify(report,null,2))
