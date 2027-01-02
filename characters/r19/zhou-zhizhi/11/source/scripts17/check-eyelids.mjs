// Read the actual fold curve from the shader shipped with the build.
// Distances below are vertical offsets in millimetres, not skin thickness.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2] || 'native17'
const shader=readFileSync(join(dir,'shaders/skin.wgsl'),'utf8')
const read=re=>{
  const m=shader.match(re)
  assert(m, 'Missing R19 fold definition')
  const values=m.slice(1).map(Number)
  assert(values.every(Number.isFinite))
  return values
}
const [origin]=read(/let eyeX = socket.x-([.\d]+);/)
const [drop]=read(/let restDrop = select\(0\.,([.\d]+),eyeX>0\.\);/)
assert(shader.includes(' - restDrop - tailDrop - 2.5*blink'))
const [leftFall,rightFall]=read(/let fall = select\(([.\d]+),([.\d]+),eyeX>0\.\);/)
const [start,span]=read(/let sweep = saturate\(\(q\+([.\d]+)\)\/([.\d]+)\);/)
const [den]=read(/let tailSlope = 6\.\*fall\*sweep\*\(1\.-sweep\)\/([.\d]+);/)
assert.equal(span,den)
assert(shader.includes('let tailDrop = fall*sweep*sweep*(3.-2.*sweep);'))
const [center,radius]=read(/let q = \(localX-([.\d]+)\)\/([.\d]+);/)
const [a,b,c,d]=read(/let foldArc = ([.\d]+) \+ q\*\(([.\d]+) - q\*\(([.\d]+)-([.\d]+)\*q\)\)/)
const [g,h,j]=read(/sign\(eyeX\)\*\(q\*\(([.\d]+)-([.\d]+)\*q\)-([.\d]+)\+tailSlope\)/)
assert(Math.abs(g-2*c)+Math.abs(h-3*d)+Math.abs(j-b)<1e-6,'Fold normal differs from height profile')
assert(shader.includes('(1.-blink)*(1.-.56*blink)'))
const {instance:{exports:wasm}}=await WebAssembly.instantiate(readFileSync(join(dir,'avatar.wasm')))
wasm.avatar_init()
const get=i=>new Float32Array(wasm.memory.buffer,wasm.avatar_buffer(i),wasm.avatar_buffer_len(i)/4)
get(6).set([600,800,0,-.11,2.15,0,0,0,0,1])
wasm.avatar_update(0)
const v=get(1)
const r=x=>Number(x.toFixed(4))
const measurements=[1038,1037,1036,1035,1034,1033,1032,1031,1030].map(idx=>{
  const pair=[idx+6128,idx].map(i=>{
    const frame=get(0)
    const [x0,y0]=v.subarray(i*6,i*6+2)
    const u=x0-.5*(frame[48]+frame[52]),h=y0-.5*(frame[49]+frame[53])
    const angle=Math.atan2(frame[53]-frame[49],frame[52]-frame[48])+.002826
    const x=u*Math.cos(angle)+h*Math.sin(angle),y=h*Math.cos(angle)-u*Math.sin(angle)
    const q=(Math.abs(x-origin)-center)/radius
    const uFall=Math.min(1,Math.max(0,(q+start)/span))
    const tail=(x>origin?rightFall:leftFall)*uFall*uFall*(3-2*uFall)
    const arc=a+q*(b-q*(c-d*q))-(x>origin?drop:0)-tail
    assert(arc-y>1.5 && arc-y<4.4,'Fold intersects eyelash line or extends beyond lid')
    return {id:i, x:r(x),upperRim:r(y),fold:r(arc),separation:r(arc-y)}
  })
  const asymmetry=r(Math.abs(pair[0].separation-pair[1].separation))
  assert(asymmetry<.35, 'Unbalanced fold widths')
  return {pair,asymmetry}
})
const peak=measurements.find(m=>m.pair[1].id===1034)
console.log(JSON.stringify({units:'mm, model space',centralOffsets:peak.pair.map(p=>p.separation), maxPairDifference:Math.max(...measurements.map(m=>m.asymmetry)),measurements},null,2))
