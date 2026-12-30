import * as T from './three.js'
// Two pigments and a fine oil mask, independent of the light. The sample spans
// 72 mm; mip levels suppress pore flicker beyond a close portrait. No noise in
// screen coordinates, no history accumulation and no repeated random seed.
export function dermis(id){
 let seed=19780189+id*113
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const n=384,values=new Float32Array(n*n*4)
 const spot=(x,y,r,s,c,scale)=>{
  const dx=Math.ceil(r*1.9),dy=Math.ceil(s*1.9)
  for(let j=-dy;j<=dy;j++)for(let i=-dx;i<=dx;i++){
    values[(((y+j+n)%n)*n+(x+i+n)%n)*4+c]+=scale*Math.exp((-i*i/(r*r)-j*j/(s*s)))
  }
 }
 for(let i=0;i<470;i++){
  const x=rnd()*n|0,y=rnd()*n|0,r=2.6+13*rnd()
  spot(x,y,r,r*(.5+.7*rnd()),0,2*rnd()-1)
 }
 for(let i=0;i<430;i++){
  const x=rnd()*n|0,y=rnd()*n|0,r=.46+1.45*rnd()
  spot(x,y,r,r*(.6+.55*rnd()),1,(.18+.8*rnd())*(id===2?1.16:.9))
 }
 for(let i=0;i<12800;i++){
  const x=rnd()*n|0,y=rnd()*n|0,r=.38+.51*rnd()
  spot(x,y,r,r*1.3,2,rnd()-.46)
 }
 let buf=new Uint8ClampedArray(n*n*4)
 for(let i=0;i<buf.length;i+=4){
  buf[i]=128+values[i]*84;buf[i+1]=values[i+1]*255;buf[i+2]=128+values[i+2]*242;buf[i+3]=255
 }
 const tex=new T.DataTexture(new Uint8Array(buf.buffer),n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
