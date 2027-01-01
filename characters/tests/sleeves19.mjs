// Check the two finished sleeve assemblies in the same WASM buffers as the viewer.
// Distances are in millimetres. This checks closure, not cloth simulation.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const file = new URL('../r19/runtime/avatar.wasm', import.meta.url)
const {instance:{exports:core}} = await WebAssembly.instantiate(readFileSync(file))
core.avatar_init()
const floats = k => new Float32Array(core.memory.buffer, core.avatar_buffer(k), core.avatar_buffer_len(k)/4)
floats(6).set([600,800,0,-.11,.366,0,0,0,0,1])
core.avatar_update(0)
const xyz = floats(1)
const data = floats(2)
const cols = 121
const groups = []
for(let i=0; i<data.length/4; i++){
  const u=data[i*4], v=data[i*4+1], material=data[i*4+3]
  const part = material===0 && v>2050 ? 'sleeve' :
    u>1100 && material===1 ? 'cuff' : u>1100 && material===2 ? 'returns' : ''
  if(!part)continue
  const prev = groups.at(-1)
  if(prev?.part===part && prev.end===i)prev.end++
  else groups.push({part,first:i,end:i+1})
}
assert.deepEqual(groups.map(g=>[g.part,(g.end-g.first)/cols]),
  Array(2).fill([['sleeve',107],['cuff',13],['returns',8]]).flat())
let largest = 0
function joined(a,b){
  const gap = Math.hypot(...[0,1,2].map(k=>xyz[6*a+k]-xyz[6*b+k]))
  assert(gap<.01, 'open seam at '+a+' and '+b+', gap '+gap+' mm')
  largest=Math.max(largest,gap)
}
for(const group of groups){
  for(let i=group.first;i<group.end;i+=cols)joined(i,i+cols-1)
}
for(const first of [0,3]){
  const [sleeve,cuff,returns] = groups.slice(first,first+3)
  for(let i=0;i<cols;i++){
    joined(cuff.first+i,returns.first+i)
    joined(cuff.end-cols+i,returns.first+4*cols+i)
    joined(sleeve.end-cols+i,returns.end-cols+i)
  }
}
console.log('Both cuffs and sleeve seams closed, maximum gap',largest,'mm')
