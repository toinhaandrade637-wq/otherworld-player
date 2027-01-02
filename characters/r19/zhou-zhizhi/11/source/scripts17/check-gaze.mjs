// Exercise the actual WebAssembly frame block consumed by eye.wgsl.
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const bytes=readFileSync(process.argv[2]||new URL('../native17/avatar.wasm',import.meta.url))
const {instance:{exports:core}}=await WebAssembly.instantiate(bytes)
core.avatar_init()
const buf=(n,T=Float32Array)=>new T(core.memory.buffer,core.avatar_buffer(n),core.avatar_buffer_len(n)/4)
const frame=buf(0),vertices=buf(1),indices=buf(3,Uint32Array),draws=buf(4,Uint32Array),input=buf(6)
let lo=Infinity,hi=0
for(let d=0;d<draws.length;d+=4)if(draws[d]===1){
  for(const v of indices.subarray(draws[d+1],draws[d+1]+draws[d+2])){lo=Math.min(lo,v);hi=Math.max(hi,v)}
}
assert(Number.isFinite(lo)&&hi>lo)
const dot=(a,b)=>a.reduce((n,x,k)=>n+x*b[k],0)
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const point=(p,d,l)=>p.map((x,i)=>x+d[i]*l)
const deg=180/Math.PI
const yaw=[0,30,35,40,45,60,90,135,180,-135,-90,-60,-45,-40,-35,-30]
const summary={frames:0,angles:yaw.length,maxYawDeg:0,maxVerticalMismatchDeg:0,
    maxAxisErrorMm:0,maxRayMissMm:0,minFocusMm:Infinity,maxFocusMm:0,closedFrames:0}
for(const mode of [1,2,3,0])for(let j=0;j<yaw.length;j++){
  const count=mode===0?21:mode===2?5:1
  for(let k=0;k<count;k++){
    const blink=mode===2?k/4:0
    input.set([1920,758,yaw[j]/deg,[-.12,-.25,.07][j%3],[3.2,1,.204][j%3],.91,-.52,j%2,0,mode])
    input[28]=input[29]=blink
    core.avatar_update(mode===0?1/30:0)
    const vec=(a,i)=>Array.from(a.subarray(i,i+3))
    const centers=[vec(frame,48),vec(frame,52)],rays=[vec(frame,56),vec(frame,60)]
    const [p,q]=centers,[u,v]=rays,w=sub(p,q)
    const a=dot(u,u),b=dot(u,v),c=dot(v,v),det=a*c-b*b
    assert(det>0)
    const t=(b*dot(v,w)-c*dot(u,w))/det,s=(a*dot(v,w)-b*dot(u,w))/det
    const miss=Math.hypot(...sub(point(p,u,t),point(q,v,s)))
    summary.maxRayMissMm=Math.max(summary.maxRayMissMm,miss)
    summary.minFocusMm=Math.min(summary.minFocusMm,t,s)
    summary.maxFocusMm=Math.max(summary.maxFocusMm,t,s)
    summary.maxVerticalMismatchDeg=Math.max(summary.maxVerticalMismatchDeg,Math.abs(Math.asin(u[1])-Math.asin(v[1]))*deg)
    for(let side=0;side<2;side++){
      const g=rays[side]
      const apex=vec(vertices,6*(lo+side*(hi-lo+1)/2))
      const error=Math.hypot(...sub(apex,point(centers[side],g,16.22*1.015)))
      summary.maxAxisErrorMm=Math.max(summary.maxAxisErrorMm,error)
      summary.maxYawDeg=Math.max(summary.maxYawDeg,Math.abs(Math.atan2(g[0],g[2]))*deg)
      assert(Math.abs(dot(g,g)-1)<2e-5)
    }
    if(mode===0&&frame[75]>.97&&frame[79]>.97)summary.closedFrames++
    summary.frames++
  }
}
// Verify that a fully closed upper lid hides the pupil. Cast measured
// rays from points on the actual deformed cornea toward the actual camera.
const maskTriangles=[]
for(let i=draws[1];i<draws[1]+draws[2];i+=3){
 let j=indices[i]*6
 if(Math.abs(vertices[j])>10&&Math.abs(vertices[j])<56&&Math.abs(vertices[j+1])<21&&vertices[j+2]>-15)maskTriangles.push(indices.slice(i,i+3))
}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const getPoint=j=>Array.from(vertices.subarray(j*6,j*6+3))
let misses=0,total=0
const raysFrom=[]
for(const index of [lo,lo+(hi-lo+1)/2]){
 raysFrom.push(index)
 for(let r=0;r<6;r+=2)for(let i=0;i<96;i+=8)raysFrom.push(index+1+r*96+i)
}
for(const az of [0,30,35,40,45,-30,-35,-40,-45]){
 input.set([1920,758,az/deg,-.11,3.2,0,0,0,0,2])
 input[28]=input[29]=1
 core.avatar_update(0)
 const triangles=maskTriangles.map(([a,b,c])=>[getPoint(a),sub(getPoint(b),getPoint(a)),sub(getPoint(c),getPoint(a))])
 const view=Array.from(frame.subarray(32,35))
 for(const index of raysFrom){
  const p=getPoint(index)
  const d=sub(view,p)
  const blocked=triangles.some(([a,e,f])=>{
   if(Math.abs(p[0]-a[0])>11||Math.abs(p[1]-a[1])>10)return false
   const t=sub(p,a),q=cross(d,f),det=dot(e,q)
   if(Math.abs(det)<1e-8)return false
   const u=dot(t,q)/det
   if(u<0||u>1)return false
   const h=cross(t,e),w=dot(d,h)/det
   if(w<0||u+w>1)return false
   return dot(f,h)/det>0
  })
  total++
  if(!blocked)misses++
 }
}
summary.closedRays=total
summary.closedMisses=misses
console.log(JSON.stringify(summary,null,2))
assert(summary.maxAxisErrorMm<.001&&summary.maxRayMissMm<.01)
assert(summary.maxYawDeg<4&&summary.maxVerticalMismatchDeg<.1)
assert(summary.minFocusMm>2445&&summary.maxFocusMm<2455&&summary.closedFrames>0)
assert(summary.closedMisses===0)
