// Check R19 digital cropping and wrist focus against posed WASM vertices.
// The lens model is shared by the local renderer and the Pages runtime.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {focusTarget, inspectionFocus, optics} from '../r19/runtime/lens.js'

const file = new URL('../r19/runtime/avatar.wasm', import.meta.url)
const {instance:{exports:core}} = await WebAssembly.instantiate(readFileSync(file))
core.avatar_init()
const view = i => new Float32Array(core.memory.buffer,core.avatar_buffer(i),core.avatar_buffer_len(i)/4)
const poses = [[0,-.11,-.201,.354],[0,-.11,.201,.354],[-1.53,-.16,-.002,.382],
               [1.57,-.16,.002,.382],[-.64,-.11,.173,.379],[3.03,-.09,-.198,.348]]
let worst = 0
for(const [yaw,pitch,cx,cy] of poses){
  const crop=4, zoom=.366
  view(6).set([869,837,yaw,pitch,zoom,0,0,0,0,1])
  core.avatar_update(0)
  const m=view(0).slice(), mesh=view(1), uv=view(2)
  const face=focusTarget(m,view(8))
  assert.equal(inspectionFocus(m,mesh,face,1,zoom),face)
  optics(m,face,11,zoom)
  const base=m[114]
  for(let i=0;i<16;i+=4){
    m[i]=crop*(m[i]-2*cx*m[45]/m[44]*m[i+3])
    m[i+1]=crop*(m[i+1]+2*cy*m[i+3])
  }
  optics(m,face,11,zoom,crop)
  assert(Math.abs(m[114]/base-crop)<.001,'Digital crop multiplied focal length twice')
  assert.equal(inspectionFocus(m,mesh,face,crop,1.152),face)
  const plane=inspectionFocus(m,mesh,face,crop,zoom)
  optics(m,plane,11,zoom,crop)
  // Use all skin vertices near the crop centre as an independent
  // reference. In profile the nearer hand should obscure the other.
  let closest=Infinity, count=0
  for(let i=0;i<mesh.length/6;i++){
    if(uv[4*i+3]!==3 || mesh[6*i+1]>-717)continue
    const x=mesh[6*i],y=mesh[6*i+1],z=mesh[6*i+2]
    const clip=j=>m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12]
    const depth=clip(3)
    if(Math.hypot(clip(0),clip(1))>.72*depth)continue
    count++
    closest=Math.min(closest,depth)
  }
  assert(count>20,'Missing hand in R19 half-length camera')
  assert(m[112]<closest,'Skin depth gate excluded the nearest hand at yaw '+yaw)
  const radius=m[114]*Math.abs(1-plane/closest)
  assert(radius<.7,'Hand defocus exceeded 0.7 pixels for yaw '+yaw)
  worst=Math.max(worst,radius)
}
console.log('Wrist autofocus passed, largest near-surface radius',worst.toFixed(3),'px')
