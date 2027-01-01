import fs from 'node:fs'
const {instance:{exports:core}}=await WebAssembly.instantiate(fs.readFileSync('native17/avatar.wasm'))
core.avatar_init()
const floats=i=>new Float32Array(core.memory.buffer,core.avatar_buffer(i),core.avatar_buffer_len(i)/4)
const input=floats(6)
const count=core.avatar_buffer_len(1)/24
const indices=new Uint32Array(core.memory.buffer,core.avatar_buffer(3),core.avatar_buffer_len(3)/4)
const draws=new Uint32Array(core.memory.buffer,core.avatar_buffer(4),core.avatar_buffer_len(4)/4)
const stats={vertices:count,triangles:indices.length/3,facial:core.avatar_buffer_len(5)/128,draws:{}}
for(let i=0;i<draws.length;i+=4)stats.draws[draws[i]]=draws[i+2]/3
if(indices.some(k=>k>=count)||!stats.draws[1]||!stats.draws[2]||!stats.draws[5])throw Error(JSON.stringify(stats))
const base=new Uint8Array(core.memory.buffer,core.avatar_buffer(6),64)
let close=0
for(const v of [0,.5,1,0]){
 input[9]=2;input[16+12]=input[16+13]=v
 core.avatar_update(0)
 for(const k of [0,1,2,5])if(!floats(k).every(Number.isFinite))throw Error('nonfinite '+k)
 if(v===0)close=floats(1)[1034*6+1]
 if(v===1&&Math.abs(close-floats(1)[1034*6+1])<1)throw Error('blink not animated')
}
console.log(stats)
