'use strict';
// A display update may render a reflection, a shadow map, the scene and
// a full-screen resolve. Keep Three's counters open across the entire draw.
const telemetry08={
 intervals:new Float64Array(180),cache:null
};
function resetSamples08(){
 Object.assign(telemetry08,{
  start:null,end:null,frames:0,samples:0,cursor:0,gaps:0,gapMs:0,
  frameMs:null,submitMs:null,calls:null,triangles:null,cache:null
 })
}
resetSamples08();
function sampleStart08(){
 const info=renderer.info;
 if(info){
  info.autoReset=false;
  info.reset()
 }
 telemetry08.start=performance.now()
}
function sampleEnd08(){
 const t=telemetry08,now=performance.now();
 if(t.start===null)return;
 // Only time OUTSIDE draw can be idle. If draw itself blocks for 2 seconds
 // its cost remains in the distribution, even on a software renderer.
 if(t.end!==null){
  const idle=t.start-t.end,delta=now-t.end;
  if(idle>1500){
   t.gaps++;t.gapMs+=idle;t.frameMs=null
  }else if(delta>0){
   t.frameMs=delta;
   t.intervals[t.cursor]=delta;
   t.cursor=(t.cursor+1)%t.intervals.length;
   t.samples=Math.min(t.samples+1,t.intervals.length)
  }
 }
 const r=renderer.info?.render;
 t.frames++;t.end=now;t.submitMs=now-t.start;t.start=null;
 t.calls=r?.calls??null;t.triangles=r?.triangles??null
}

// Inventory retained scene data only on inspection. It includes the source
// meshes retained by batching. Shared buffers and texture images count once.
// This is a size estimate, independent of driver residency. It excludes JS
// object headers, browser buffers, renderbuffers and internal PMREM/post targets.
function resourceSizes08(){
 const mem=renderer.info?.memory;
 const key=[world?.id,canvas.width,canvas.height,mem?.geometries,mem?.textures,surfaces08.size,sun?.shadow?.map?.width].join('/');
 if(telemetry08.cache?.key===key)return telemetry08.cache.sizes;
 const buffers=new Set(),images=new Set(),mats=new Set();
 let geometry=0,texels=0;
 function attribute(a){
  const array=a?.data?.array??a?.array;
  if(!ArrayBuffer.isView(array)||buffers.has(array.buffer))return;
  buffers.add(array.buffer);geometry+=array.buffer.byteLength
 }
 function texture(t){
  if(!t?.isTexture)return;
  const faces=Array.isArray(t.image)?t.image:[t.image];
  for(const face of faces){
   const image=face?.isTexture?face.image:face;
   if(!image)continue;
   const data=image.data,identity=ArrayBuffer.isView(data)?data.buffer:image;
   if(images.has(identity))continue;
   let w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
   if(!w||!h)continue;
   images.add(identity);
   // The project uses unsigned byte images, packed data tiles, half-float
   // radiance maps and depth textures. Prefer the actual typed array size.
   const channels=t.format===THREE.RedFormat||t.format===THREE.DepthFormat?1:
    t.format===THREE.RGFormat?2:t.format===THREE.RGBFormat?3:4;
   const channelBytes=t.type===THREE.HalfFloatType||t.type===THREE.UnsignedShortType?2:
    t.type===THREE.FloatType||t.type===THREE.UnsignedIntType?4:1;
   const stride=ArrayBuffer.isView(data)?data.byteLength/(w*h):channels*channelBytes*(image.depth||1);
   texels+=w*h*stride;
   if(t.generateMipmaps)while(w>1||h>1){
    w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2));
    texels+=w*h*stride
   }
  }
 }
 function material(m){
  if(!m||mats.has(m))return;
  mats.add(m);
  for(const value of Object.values(m))if(value?.isTexture)texture(value);
  if(m.uniforms)for(const uniform of Object.values(m.uniforms))texture(uniform?.value)
 }
 function inventory(v){
  if(v?.isTexture)texture(v);
  else if(v?.isMaterial)material(v);
  else if(v instanceof Map)for(const item of v.values())inventory(item);
  else if(Array.isArray(v))v.forEach(inventory);
  else if(v?.constructor===Object)Object.values(v).forEach(inventory)
 }
 for(const cache of [textures,surfaces08,fields08,backgrounds,probes08,materials])inventory(cache);
 texture(scene.background);texture(scene.environment);
 world.traverse(o=>{
  const g=o.geometry;
  if(g){
   attribute(g.index);
   for(const a of Object.values(g.attributes))attribute(a);
   for(const group of Object.values(g.morphAttributes||{}))group.forEach(attribute);
   attribute(o.instanceMatrix);attribute(o.instanceColor)
  }
  if(Array.isArray(o.material))o.material.forEach(material);else material(o.material);
  if(o.shadow){texture(o.shadow.map?.texture);texture(o.shadow.map?.depthTexture)}
 });
 const mib=bytes=>+(bytes/1048576).toFixed(2);
 const sizes={geometryMiB:mib(geometry),textureMiB:mib(texels),estimatedMiB:mib(geometry+texels),
  geometryBuffers:buffers.size,textureImages:images.size,vramMiB:null};
 telemetry08.cache={key,sizes};return sizes
}
function inspection08(){
 const t=telemetry08,n=t.samples,intervals=t.intervals.slice(0,n).sort();
 const mean=n?intervals.reduce((sum,d)=>sum+d,0)/n:null;
 const ms=v=>v===null?null:+v.toFixed(2);
 // A browser can allocate a smaller drawing buffer than the canvas requested.
 const gl=renderer.getContext?.(),mem=renderer.info?.memory;
 const width=gl?.drawingBufferWidth??canvas.width,height=gl?.drawingBufferHeight??canvas.height;
 return {
  backend:renderer.cpu?'CPU':'WebGL2',width,height,
  dpr:+(width/Math.max(1,innerWidth)).toFixed(3),
  frames:t.frames,samples:n,fps:mean?ms(1000/mean):null,
  p95Ms:n?ms(intervals[Math.ceil(n*.95)-1]):null,frameMs:ms(t.frameMs),
  submitMs:ms(t.submitMs),gaps:t.gaps,gapMs:ms(t.gapMs),
  idle:t.end!==null&&performance.now()-t.end>1500,
  calls:t.calls,triangles:t.triangles,geometries:mem?.geometries??null,textures:mem?.textures??null,
  ...resourceSizes08()
 }
}
