// Film output stage for Cycles installations without OIDN. Resolve outlying
// volume samples first, then guide two edge-aware passes by local luminance.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import path from 'node:path'
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const [folder,...shots]=process.argv.slice(2)
if(!folder||!shots.length)throw Error('node resolve.mjs frames hero [forge detail]')
mkdirSync(path.join(folder,'resolved'),{recursive:true})
for(const shot of shots){
 const im=await loadImage(path.join(folder,shot+'.png')),w=im.width,h=im.height,n=w*h
 const c=createCanvas(w,h),ctx=c.getContext('2d')
 ctx.drawImage(im,0,0)
 const pixels=ctx.getImageData(0,0,w,h),dst=pixels.data,data=new Float32Array(dst)
 const y=new Float32Array(n),guide=new Float32Array(n),weight=new Float32Array(n)
 const gray=(a,i)=>a[i*4]*.248+a[i*4+1]*.665+a[i*4+2]*.087
 const clamp=t=>Math.min(1,Math.max(0,t))
 const offsets=[-w-1,-w,-w+1,-1,0,1,w-1,w,w+1]
 const band=new Float32Array(9)
 for(let i=0;i<n;i++)y[i]=gray(dst,i)
 for(let j=1;j<h-1;j++)for(let i=j*w+1,end=i+w-2;i<end;i++){
  for(let a=0;a<9;a++)band[a]=y[i+offsets[a]]
  band.sort()
  // A real wire or specular edge persists in its neighbours, unlike fireflies.
  const lo=band[1],hi=band[7],mid=band[4],clipped=clamp((Math.max(y[i]-hi,lo-y[i])-11)/29)
  if(clipped>0){
   let sum=0,r=0,g=0,b=0
   for(const off of offsets){
    const v=i+off
    if(v===i)continue
    const delta=(y[v]-mid)/33,t=1/(1+delta*delta)
    sum+=t;r+=t*dst[v*4];g+=t*dst[v*4+1];b+=t*dst[v*4+2]
   }
   data[4*i]+=(r/sum-data[4*i])*clipped;data[4*i+1]+=(g/sum-data[4*i+1])*clipped;data[4*i+2]+=(b/sum-data[4*i+2])*clipped
  }
  weight[i]=clamp((hi-lo)/106)
 }
 const out=new Float32Array(data)
 for(const pass of [0,1]){
  for(let i=0;i<n;i++)y[i]=gray(data,i)
  for(let i=w+1;i<n-w-1;i++)guide[i]=(y[i]*4+2*(y[i-1]+y[i+1]+y[i-w]+y[i+w])+y[i-w-1]+y[i-w+1]+y[i+w-1]+y[i+w+1])/16
  const win=pass?3:2,rad=pass?6.4:3.7,dev=pass?11:18
  let taps=[]
  for(let x=-win;x<=win;x++)for(let yy=-win;yy<=win;yy++)taps.push([x+w*yy,Math.exp(-(x*x+yy*yy)/rad)])
  for(let j=win;j<h-win;j++)for(let i=j*w+win,end=(j+1)*w-win;i<end;i++){
   let sum=0,r=0,g=0,b=0
   for(let t=0;t<taps.length;t++){
    const v=i+taps[t][0],diff=(guide[v]-guide[i])/dev,c=(y[i]-y[v])/(pass?54:105)
    const k=taps[t][1]/(1+diff*diff+c*c)
    sum+=k;r+=k*data[4*v];g+=k*data[4*v+1];b+=k*data[4*v+2]
   }
   const blend=(pass?.49:.92)*(1-weight[i]*.65)
   out[4*i]=data[4*i]+(r/sum-data[4*i])*blend
   out[4*i+1]=data[4*i+1]+(g/sum-data[4*i+1])*blend
   out[4*i+2]=data[4*i+2]+(b/sum-data[4*i+2])*blend
  }
  data.set(out)
 }
 dst.set(data);ctx.putImageData(pixels,0,0)
 for(const [suffix,quality] of [['png',100],['webp',90]]){
  const bytes=c.toBuffer('image/'+suffix,quality)
  writeFileSync(path.join(folder,'resolved',shot+'.'+suffix),bytes)
 }
 console.log(shot,w,h)
}
