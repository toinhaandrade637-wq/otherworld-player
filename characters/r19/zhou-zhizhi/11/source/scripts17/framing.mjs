// Offline projection test of actual packed vertex buffers with no screenshots.
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
const {instance:{exports:c}}=await WebAssembly.instantiate(fs.readFileSync('native17/avatar.wasm'))
c.avatar_init()
const buf=i=>new Float32Array(c.memory.buffer,c.avatar_buffer(i),c.avatar_buffer_len(i)/4)
const rig=JSON.parse(fs.readFileSync('data18/registration.json'))
const u=buf(6),xyzn=buf(1),m=buf(0)
const log=[]
for(const [name,crop] of [['full',.218],['half',.366],['face',1.152]]){
 for(const [yaw,pitch] of [[0,-.11],[-.64,-.11],[-1.53,-.16],[3.03,-.09],[1.57,-.16]]){
  u.set([600,800,yaw,pitch,crop]);u[9]=1
  c.avatar_update(0)
  let minX=1,minY=1,maxX=0,maxY=0
  function project(x,y,z){
   const mult=i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]
   const w=mult(3),xp=.5+.5*mult(0)/w,yp=.5-.5*mult(1)/w
   assert(w>0 && mult(2)/w<1 && mult(2)/w>0)
   minX=Math.min(minX,xp);maxX=Math.max(maxX,xp)
   minY=Math.min(minY,yp);maxY=Math.max(maxY,yp)
  }
  for(let i=0;i<xyzn.length;i+=6)project(xyzn[i],xyzn[i+1],xyzn[i+2])
  project(0,rig.studio.topY,-74)
  const bounds=[minX,minY,maxX,maxY].map(x=>+x.toFixed(4))
  log.push({name,yaw,pitch,crop,bounds})
  console.log(name,yaw,...bounds)
  if(name=='full')assert(minY>.02&&maxY<.98&&minX>.06&&maxX<.94)
  assert(minY>0)
 }
}
fs.writeFileSync('data18/framing.json',JSON.stringify(log,null,2))
