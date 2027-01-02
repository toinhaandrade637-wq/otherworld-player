import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {hairPacket, BOB6, BOB7} from '../lin17/studio/packets.js';
import {sampleGroom, bakeVolume, ribbonIndex} from '../lin17/studio/groom.js';
import {bobDynamics} from '../lin17/studio/hair-dynamics.js';
let previous;
for(const [file,magic,controls,samples] of [['groom.bin',BOB6,[19,41],[55,81]],['groom-mobile.bin',BOB7,[13,29],[15,23]]]){
 const raw=await readFile(new URL('../lin17/studio/'+file,import.meta.url));
 const blob=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 const [header,count,wisps,clip]=new Uint32Array(blob,0,4);
 assert.equal(magic,header);assert.equal(clip,0);
 assert.equal(count+wisps,79000);
 assert(Buffer.from(hairPacket(hairPacket(blob,false),true)).equals(raw));
 const hair=bobDynamics(blob,...controls);
 const ribbons=new ArrayBuffer((count*samples[0]+wisps*samples[1])*12);
 sampleGroom(blob,ribbons,controls,samples,hair.slots);
 bakeVolume(blob,ribbons,controls);
 const pool=Math.ceil(count*.76);
 const order=ribbonIndex(ribbons,hair.slots,clip,count,samples,pool);
 const pose=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,1/30]);
 const idx=order(pose,pose,pool);
 assert.equal(new Set(idx).size,pool);
 assert.equal(hair.slots.filter(x=>x&768).length,0);
 let lag=0;
 for(let i=0;i<35;i++){
    pose[12]=5*Math.sin(i*.2);
    lag=Math.max(lag,hair.advance(pose,null));
    assert(hair.values.every(Number.isFinite));
 }
 assert(lag<.0081);
 const ends=Buffer.alloc((count+wisps)*12);
 for(let i=0,k=16;i<count+wisps;i++){
   raw.copy(ends,i*12,k,k+6);k+=8*controls[+(i>=count)];
   raw.copy(ends,i*12+6,k-8,k-2)
 }
 if(previous)assert(previous.equals(ends));previous=ends;
 console.log(file,count,wisps,ribbons.byteLength,lag);
}
