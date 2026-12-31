/* Explicit post-first-draw static/director GPU context restore candidate.
 * Same authored environment/LTC inputs; no gameplay, geometry or light
 * change. Do not retry an interrupted interactive/QA observation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ContextRecovery=api;})(globalThis,function(){
'use strict';
const SIGMA=.065,LTC=['LTC_FLOAT_1','LTC_FLOAT_2','LTC_HALF_1','LTC_HALF_2'];
function selected(query){const q=new URLSearchParams(query),v=q.getAll('contextRestore');return v.length===1&&v[0]==='regen'&&!q.has('qa');}
const half=x=>{const s=x&32768?-1:1,e=(x>>10)&31,m=x&1023;return e===31?(m?NaN:s*Infinity):s*(e===0?2**-14*m/1024:2**(e-15)*(1+m/1024));};
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
function sourceMeta(t){return t?{uuid:t.uuid,width:t.image?.width??null,height:t.image?.height??null,type:t.type,format:t.format,mapping:t.mapping,colorSpace:t.colorSpace,version:t.version,sourceVersion:t.source?.version}:null;}
function sameTarget(a,b){return a?.width===b?.width&&a?.height===b?.height&&a?.texture?.isRenderTargetTexture&&b?.texture?.isRenderTargetTexture&&['type','format','mapping','colorSpace','minFilter','magFilter','generateMipmaps'].every(k=>a.texture[k]===b.texture[k]);}
// The exact bundled Three PMREM packing: cube 256, mip min16, six
// extra rough LODs; six face centres per actual populated viewport.
// No read of unused black atlas padding.
function faceCentres(width,height){
 assert(width===768&&height===1024,'unexpected original PMREM atlas dimensions');const rows=[];
 for(let lod=0;lod<11;lod++){const size=2**Math.max(4,8-lod),x=3*size*Math.max(0,lod-4),y=4*(256-size);for(let row=0;row<2;row++)rows.push({lod,row,y:y+size/2,x:[0,1,2].map(f=>x+(f+.5)*size)});}
 return rows;
}
function validateEnvironment(renderer,target){
 const gl=renderer.getContext(),prior=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0;
 assert(!gl.isContextLost()&&prior===null,'restored idle framebuffer required');
 const samples=[];
 try{
  renderer.setRenderTarget(target);assert(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'rebuilt PMREM framebuffer incomplete');
  const fmt=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE),channels=fmt===gl.RGBA?4:fmt===gl.RGB?3:0,kind=type===gl.FLOAT?'float32':type===gl.HALF_FLOAT||type===0x8d61?'float16':null;
  assert(channels&&kind,'restored HDR read format unavailable');assert(!gl.PIXEL_PACK_BUFFER_BINDING||gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)===null,'unexpected pixel pack binding');
  for(const k of ['PACK_ROW_LENGTH','PACK_SKIP_ROWS','PACK_SKIP_PIXELS'])if(gl[k]!==undefined)assert(gl.getParameter(gl[k])===0,'unexpected PMREM pack layout');
  for(const row of faceCentres(target.width,target.height)){
   const min=row.x[0],n=row.x[2]-min+1,data=kind==='float32'?new Float32Array(n*channels).fill(NaN):new Uint16Array(n*channels).fill(0x7e00);
   gl.readPixels(min,row.y,n,1,fmt,type,data);
   for(const x of row.x){const i=(x-min)*channels,rgb=[0,1,2].map(k=>kind==='float16'?half(data[i+k]):data[i+k]);assert(rgb.every(v=>Number.isFinite(v)&&v>=0),'regenerated PMREM sample nonfinite/unwritten');const l=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;assert(l>.01,'regenerated PMREM face unexpectedly black');samples.push({lod:row.lod,row:row.row,xy:[x,row.y],rgb,luminance:l});}
  }
  assert(!gl.isContextLost()&&samples.length===66&&Math.max(...samples.map(x=>x.luminance))>.1,'regenerated PMREM radiance not proven');
  return {kind,samples,min:Math.min(...samples.map(x=>x.luminance)),max:Math.max(...samples.map(x=>x.luminance))};
 }finally{renderer.setRenderTarget(prior,face,mip);}
}
function tableData(t){const a=t?.image?.data;return ArrayBuffer.isView(a)?new Uint8Array(a.buffer,a.byteOffset,a.byteLength):null;}
function tableSignature(t){const b=tableData(t);if(!b)return null;let hash=2166136261;for(const v of b)hash=Math.imul(hash^v,16777619);return{...sourceMeta(t),byteLength:b.length,byteFNV:(hash>>>0).toString(16),sampler:[t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.generateMipmaps,t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.internalFormat,t.anisotropy,t.mapping,t.type,t.format,t.colorSpace,t.repeat.toArray(),t.offset.toArray(),t.rotation,t.center.toArray()]};}
function refreshLTC(T,init){
 const old=LTC.map(k=>T.UniformsLib[k]),present=old.filter(Boolean).length;if(!present)return {changed:false,tables:[]};
 assert(present===4&&old.every(t=>tableData(t)),'existing LTC CPU tables unavailable');const before=old.map(tableSignature);
 let next=[];
 try{assert(init(T,{force:true})===true,'original LTC initializer unavailable');next=LTC.map(k=>T.UniformsLib[k]);const after=next.map(tableSignature);
  for(let i=0;i<4;i++){const a=tableData(old[i]),b=tableData(next[i]);assert(next[i]!==old[i]&&a&&b&&a.length===b.length&&a.every((v,j)=>v===b[j])&&JSON.stringify(before[i].sampler)===JSON.stringify(after[i].sampler),'LTC source bytes or sampler changed');}
  return {changed:true,tables:after.map((t,i)=>({before:before[i],after:t}))};
 }catch(e){for(let i=0;i<4;i++)T.UniformsLib[LTC[i]]=old[i];throw e;}
}
function catCPU(cat){
 let meshes=0,attrs=0,textures=0,missing=[],native=[];
 cat?.traverse(o=>{if(!o.isMesh)return;meshes++;const row={name:o.name,geometry:o.geometry?.uuid,attributes:{},index:o.geometry?.index?{count:o.geometry.index.count,bytes:o.geometry.index.array?.byteLength??0}:null,materials:[]};
  for(const [k,a] of Object.entries(o.geometry?.attributes||{})){attrs++;row.attributes[k]={count:a.count,bytes:a.array?.byteLength??0};if(!a.array?.length)missing.push(o.name+'/'+k);}if(o.geometry?.index&&!o.geometry.index.array?.length)missing.push(o.name+'/index');
  for(const m of Array.isArray(o.material)?o.material:[o.material]){const item={uuid:m?.uuid,textures:{}};for(const [k,t] of Object.entries(m||{})){if(!t?.isTexture)continue;textures++;item.textures[k]={...sourceMeta(t),source:t.source?.uuid??null};if(!t.image||!(t.image.width>0&&t.image.height>0)||!(t.version>0))missing.push(o.name+'/'+k);}row.materials.push(item);}native.push(row);
 });return {meshes,attrs,textures,missing,native};
}
function gpuAliases(scene,owned){
 const aliases=[],unknown=[];scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const [key,t] of Object.entries(m||{})){if(!t?.isRenderTargetTexture)continue;if(t===owned)aliases.push({mesh:o.name,key});else unknown.push({mesh:o.name,key,name:t.name,uuid:t.uuid});}});
 return {aliases,unknown};
}
function create({T,renderer,scene,lightEnv,initialTarget,photo,cat,ltcInit,eligible,interrupt,status=()=>{},now=()=>performance.now()}){
 assert(initialTarget?.texture,'original environment ownership required');
 let owned=initialTarget,state='idle',generation=0,attempts=0,receipt=null,events=[];const canvas=renderer.domElement;
 const report=()=>({scope:'opt-in static-view GPU resource restore; not live/QA continuity or actual appearance proof',state,generation,attempts,environment:sourceMeta(scene.environment),events:events.slice(),receipt});
 function event(type,extra={}){events.push({type,at:now(),generation,...extra});if(events.length>16)events.shift();}
 function set(next,reason=null){state=next;if(reason)event('status',{state,reason});status(state,reason);}
 function onLost(){
  generation++;event('contextlost');
  // Never resume a loss that interrupted a rebuild or another observed
  // frame. Bound the candidate to one automatic recovery per page.
  if(state!=='idle'||attempts>=1){set('failed','another graphics interruption; no automatic retry');interrupt();return;}
  const why=eligible();if(why){set('failed',why+'; this observation is interrupted, no automatic game resume');interrupt();return;}
  set('lost');interrupt();
 }
 function onRestored(){event('contextrestored');if(state==='lost')set('pending');}
 canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
 function blocking(){return ['lost','pending','building','awaiting-draw','failed'].includes(state);}
 function beforeFrame(){
  if(state==='awaiting-draw')return 'draw';if(state!=='pending')return blocking()?'blocked':'normal';
  set('building');attempts++;const began=now();let generated=null,pmrem=null;
  receipt={generation,attempt:attempts,began,priorEnvironment:sourceMeta(owned.texture),rendererReturned:false};
  try{
   const why=eligible();assert(!why,why||'unsupported mode');assert(scene.environment===owned.texture,'environment changed or diagnostic override active');
   const gl=renderer.getContext();assert(gl&&!gl.isContextLost()&&renderer.getRenderTarget()===null,'restored idle graphics context unavailable');
   assert(typeof photo.recreateGpuTargets==='function','actual photography resource reset unavailable');
   const deps=gpuAliases(scene,owned.texture);assert(!deps.unknown.length&&!deps.aliases.length,'unknown additional GPU-owned material environment; no partial recovery');
   receipt.catCPU=catCPU(cat);assert(receipt.catCPU.meshes>0&&!receipt.catCPU.missing.length,'native cat CPU upload resources not retained');
   pmrem=new T.PMREMGenerator(renderer);generated=pmrem.fromScene(lightEnv,SIGMA);assert(sameTarget(owned,generated),'regenerated PMREM format differs from original');
   receipt.pmrem=validateEnvironment(renderer,generated);
   pmrem.dispose();pmrem=null;
   assert(!gl.isContextLost()&&state==='building','context interrupted during PMREM rebuild');
   receipt.ltc=refreshLTC(T,ltcInit);
   receipt.photo=photo.recreateGpuTargets();
   // The old generation's GPU handles have already been lost. Drop
   // references rather than dispatching obsolete GL disposers in the new
   // context. Next ordinary shadow pass allocates exact original targets.
   const shadows=[];for(const o of scene.children)if(o.isLight&&o.castShadow&&o.shadow){const s=o.shadow;shadows.push({name:o.name,mapSize:s.mapSize.toArray(),autoUpdate:s.autoUpdate,hadMap:!!s.map});s.map=null;s.mapPass=null;s.needsUpdate=true;}
   renderer.shadowMap.needsUpdate=true;receipt.shadows=shadows;
   assert(!gl.isContextLost()&&state==='building','graphics interrupted before resource commit');
   scene.environment=generated.texture;owned=generated;generated=null;receipt.newEnvironment=sourceMeta(owned.texture);
   receipt.rebuiltAt=now();set('awaiting-draw');return 'draw';
  }catch(e){receipt.error=String(e?.message||e);set('failed',receipt.error);return 'blocked';}
  finally{if(pmrem)try{if(!renderer.getContext().isContextLost())pmrem.dispose();}catch(_){}if(generated)try{if(!renderer.getContext().isContextLost())generated.dispose();}catch(_){} }
 }
 function finishDraw(error=null){if(state!=='awaiting-draw')return false;const gl=renderer.getContext();
  if(error||!gl||gl.isContextLost()||!(renderer.info?.render?.calls>0)||!(gl.drawingBufferWidth>0&&gl.drawingBufferHeight>0)){receipt.error=String(error?.message||error||'restored draw did not return with a live nonempty renderer');set('failed',receipt.error);return false;}
  receipt.rendererReturned=true;receipt.drawReturnedAt=now();receipt.drawInfo={...(renderer.info?.render||{})};set('redrawn');return true;
 }
 function dispose(){canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);}
 return {blocking,beforeFrame,finishDraw,report,dispose};
}
return Object.freeze({selected,create,faceCentres,validateEnvironment,refreshLTC,catCPU});
});
