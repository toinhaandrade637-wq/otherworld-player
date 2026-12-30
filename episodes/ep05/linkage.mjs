import fs from 'node:fs'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const document={createElement:()=>createCanvas(1,1)}
const {cars,combo,core}=Function('THREE','document',fs.readFileSync('episodes/ep05/vehicles.js','utf8')+';return makeVehicles()')(T,document)
const [tub,chair,doors]=cars
const V=(...a)=>new T.Vector3(...a)
let err=0,err2=0,n=0,trials=0,lo=1,hi=-1,pinGap=0
for(let i=0;i<=80;i++){
 let p=i/80;chair.userData.fit(p);doors.userData.fit(p)
 for(let j=0;j<=120;j++){
   const q=j/120
   doors.userData.spin(q*4)
   for(const link of doors.userData.links){
     const a=link.pin.localToWorld(V(link.s*.044,0,0)),b=link.bar.localToWorld(V())
     err=Math.max(err,a.distanceTo(b))
     const c=link.crank.localToWorld(V(link.s*.044,.038,0)),d=link.bar.localToWorld(V(0,0,link.length))
     err2=Math.max(err2,c.distanceTo(d))
     n++
   }
   for(const c of [chair,combo]){
     c.userData.brake(q)
     for(const b of c.userData.brakes){
       const dist=b.piston.position.distanceTo(b.cylinder.position)
       const dir=V(0,dist,0).applyQuaternion(b.piston.quaternion).add(b.piston.position)
       pinGap=Math.max(pinGap,dir.distanceTo(b.cylinder.position));lo=Math.min(lo,dist);hi=Math.max(hi,dist)
       trials++
     }
   }
 }
}
console.log({err,err2,n,trials,lo,hi,pinGap})
assert(err<1e-6&&err2<1e-6&&lo>.076&&hi<.076+.086&&pinGap<1e-6)
for(let sign of [-1,1]){
 assert(chair.userData.load.userData.handle(sign).distanceTo(V(sign*.293,1.072,-.573))<1e-7)
}
for(const car of [tub,combo])for(const t of [0,.1,.2,.5,.9,1]){
 for(const h of car.userData.chalk)h.rotation.x=-.85*t
 car.userData.spin(t*3)
 for(const w of car.userData.loose){
   const bolt=w.userData.pin
   assert(Math.abs(bolt.position.x-bolt.userData.seated-bolt.userData.sign*.021*t)<1e-7)
 }
}
console.log('linkage OK')
