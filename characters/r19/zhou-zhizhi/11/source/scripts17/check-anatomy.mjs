// Paired surface landmarks on the refined R19 topology. Evaluate real studio
// vertex output in its original camera, without moving either mesh. The
// 80-pixel pupil span refers only to the scale in p00face, not to likeness.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const pairs = {
  innerCanthus:[6683,555], upperLid:[7162,1034], outerCanthus:[7170,1042],
  lowerLid:[7150,1022], alarRim:[10153,4025], alarBase:[9760,3632],
  upperLip:[39625,22877], lipContact:[39731,22786], lipCorners:[39697,22853],
}
const center = {bridge:47023,upperLip:12285,chin:46833}
const round=x=>+x.toFixed(4)
async function measure(dir){
 const {instance:{exports:c}}=await WebAssembly.instantiate(readFileSync(join(dir,'avatar.wasm')))
 c.avatar_init()
 const get=i=>new Float32Array(c.memory.buffer,c.avatar_buffer(i),c.avatar_buffer_len(i)/4)
 get(6).set([600,800,0,-.11,1.04,0,0,0,0,1])
 c.avatar_update(0)
 const f=get(0),v=get(1)
 const point=i=>Array.from(v.subarray(i*6,i*6+3))
 const project=([x,y,z])=>{
  const q=i=>x*f[i]+y*f[4+i]+z*f[8+i]+f[12+i]
  return [300+300*q(0)/q(3),400-400*q(1)/q(3)]
 }
 const eyes=[0,4].map(i=>project([0,1,2].map(k=>f[48+i+k]+13.25*f[56+i+k]-(k===1?.83:0))))
 const scale=(eyes[1][0]-eyes[0][0])/80
 assert(scale>1.56 && scale<1.62)
 const landmarks={}
 for(const [label,[a,b]] of Object.entries(pairs)){
  const l=point(a),r=point(b)
  assert(l[0]<0 && r[0]>0 && Math.abs(l[0]+r[0])<2)
  const [x1,y1]=project(l),[x2,y2]=project(r)
  landmarks[label]={verticalMm:round(Math.abs(l[1]-r[1])),verticalPx:round(Math.abs(y1-y2)),atCropScalePx:round(Math.abs(y1-y2)/scale),spanAtCropScalePx:round((x2-x1)/scale)}
 }
 const centerMm=Object.fromEntries(Object.entries(center).map(([label,k])=>[label,round(point(k)[0])]))
 return {matrix:Array.from(f.subarray(0,16)),landmarks,centerMm}
}
const [path='native17',base]=process.argv.slice(2)
const current=await measure(path)
const previous=base&&await measure(base)
if(previous) assert.deepEqual(previous.matrix,current.matrix)
console.log(JSON.stringify({frame:[600,800],cropEyeSpacingPx:80,current,previous},null,2))
for(const k of ['lipCorners','lipContact','upperLip','alarBase','alarRim'])assert(current.landmarks[k].verticalMm<.24,k)
for(const k of ['innerCanthus','upperLid','outerCanthus','lowerLid'])assert(current.landmarks[k].verticalMm<.55,k)
assert(Math.max(...Object.values(current.centerMm).map(Math.abs))<.4)
