// Deterministic island fields and hull pixels, never gameplay, timing or camera state.
// The worker reads the same evaluator as the synchronous offline fallback.
(function(){
'use strict';
const version='ep07-schema-49-1';
const columns=['pos','basePos','colors','uv','idx'];
function valid(key,g){
 if(!g||g.version!==version||g.key!==key)return false;
 if(key==='pbr')return ['steel','iron','brass','paint','rust','wood','concrete','rock','grass','deck','rubber','fabric','paper'].every(k=>
  ['col','norm','rough'].every(c=>g.maps?.[k]?.[c]?.length===262144))&&['paint','steel','iron','brass'].every(k=>g.maps[k].metal?.length===262144);
 if(key==='coast')return ['roof','flat','horizontal','vertical','post'].every(k=>g.tiles?.[k]?.length===1048576);
 if(key==='hull')return g.w===2048&&g.h===512&&g.c?.length===4194304&&g.arm?.length===4194304;
 const n=g.pos?.length||0;
 return g.seg===(key[0]==='1'?216:180)&&g.rings===(key[0]==='1'?76:48)&&g.v41Refined instanceof Map
  &&n>=3*g.seg*g.rings&&n<2000000&&n%3===0&&g.idx?.length>0&&g.idx.length%3===0&&g.idx.length<6000000
  &&g.basePos?.length===n&&g.colors?.length===n&&g.uv?.length===n/3*2;
}
if(typeof document==='undefined'){
 self.window=self;
 let database=null;
 function openDB(){
  if(!self.indexedDB)return Promise.resolve(null);
  return database||=(new Promise(resolve=>{
   const timer=setTimeout(()=>resolve(null),400);
   try{
    const q=indexedDB.open('otherworld-ep07-fields',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('fields');
    q.onblocked=q.onerror=()=>{clearTimeout(timer);resolve(null)};
    q.onsuccess=()=>{clearTimeout(timer);q.result.onversionchange=()=>q.result.close();resolve(q.result)};
   }catch{clearTimeout(timer);resolve(null)}
  }));
 }
 function get(db,key){
  return new Promise(resolve=>{
   if(!db)return resolve(null);
   try{const r=db.transaction('fields').objectStore('fields').get(key);
    const timer=setTimeout(()=>resolve(null),500);
    r.onsuccess=()=>{clearTimeout(timer);resolve(r.result)};
    r.onerror=()=>{clearTimeout(timer);resolve(null)};
   }catch{resolve(null)}
  });
 }
 function evaluate(key){
  if(key==='hull'){
   if(!self.EP07HullPixels48)importScripts('ship.js?v=51');
   return self.EP07HullPixels48();
  }
  if(!self.THREE)importScripts('three.min.js');
  if(key==='pbr'){
   if(!self.EP07RawMaps48)importScripts('materials.js?v=49.2-616e7e6');
   return {maps:self.EP07RawMaps48()};
  }
  if(!self.EP07Terrain48)importScripts('coast-material-data.js?v=47.0-wip','islands.js?v=51');
  if(key==='coast'){
   const {paint}=self.EP07Terrain48(self.THREE,1,false);
   return {tiles:Object.fromEntries(['roof','flat','horizontal','vertical','post'].map(k=>[k,paint(k,new Uint8ClampedArray(1048576))]))};
  }
  const g=self.EP07Terrain48(self.THREE,+key[0],key[1]==='B').compute();
  // Height queries use doubles even though the final GPU attributes are floats.
  for(const c of columns)g[c]=c==='idx'?new Uint32Array(g[c]):new Float64Array(g[c]);
  return g;
 }
 // Use a short-lived worker for the automatic choice. Opening a context
 // on a blocked software driver can stall the UI before a timeout can fire.
 // Only a boolean leaves the worker, never the GPU name or pixels.
 function previewGPU(){
  let gl;
  try{
   gl=new OffscreenCanvas(32,32).getContext('webgl2',{antialias:true,failIfMajorPerformanceCaveat:true,powerPreference:'high-performance'});
   if(!gl)return false;
   const info=gl.getExtension('WEBGL_debug_renderer_info');
   const name=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
   if(!name||/swiftshader|llvmpipe|softpipe|virtualbox|vmware|virgl|virtual gpu|software|microsoft basic|warp rasterizer/i.test(name))return false;
   if(!/nvidia|geforce|quadro|intel|radeon|amd|apple|adreno|mali|powervr|xclipse|tegra|qualcomm|videocore|arm |snapdragon/i.test(name))return false;
   const pixel=new Uint8Array(4);
   gl.clearColor(0,1,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   return pixel[1]===255&&gl.getError()===gl.NO_ERROR&&!gl.isContextLost();
  }catch{return false}
  finally{try{gl?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
 }
 self.onmessage=async({data:{key}})=>{
  if(key==='previewGPU'){self.postMessage({key,ok:previewGPU()});return}
  try{
   const db=await openDB();
   let data=await get(db,key),cached=valid(key,data);
   if(!cached){
    data=Object.assign(evaluate(key),{version,key});
    if(!valid(key,data))throw Error('geometry dimensions');
    // IndexedDB clones on put. The live arrays can be transferred straight away.
    if(db)try{db.transaction('fields','readwrite').objectStore('fields').put(data,key)}catch{}
   }
   const transfer=key==='pbr'?Object.values(data.maps).flatMap(m=>Object.values(m).filter(Boolean).map(a=>a.buffer)):
    key==='coast'?Object.values(data.tiles).map(a=>a.buffer):(key==='hull'?['c','arm']:columns).map(c=>data[c].buffer);
   self.postMessage({key,data,cached},transfer);
  }catch(error){self.postMessage({key,error:String(error.message)})}
 };
 return;
}
// The same studio URL can explicitly request CPU preview. After a graphics
// loss, remember only a retry time. No camera or game state goes to storage.
const recoveryKey='ep07.graphics.retryAfter.v48';
let option=new URLSearchParams(location.search).get('quality');
try{if(!option&&parent!==window&&parent.location.origin===location.origin)option=new URLSearchParams(parent.location.search).get('quality')}catch{}
if(!['cpu','auto','high','fast'].includes(option))option=null;
if(!option){
 try{if(Number(localStorage.getItem(recoveryKey))>Date.now())option='cpu'}catch{}
 if(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2)option='cpu';
}
function graphicsLoss(){try{localStorage.setItem(recoveryKey,String(Date.now()+86400000))}catch{}}
const script=document.currentScript?.src,slots=[],jobs=new Map(),queue=[],held=new Map(),consumed=new Set();
const stats={cacheHits:0,workerBuilds:0,local:0,failed:0};
let disabled=!script||!window.Worker||location.protocol==='file:',paused=false,idleTimer=0;
const limit=(navigator.hardwareConcurrency||2)>=4&&(navigator.deviceMemory||8)>2?2:1;
function drain(){
 if(paused)return;
 clearTimeout(idleTimer);
 if(disabled){while(queue.length)finish(queue.shift(),null);return}
 for(let slot of slots)if(!slot.key&&queue.length)launch(slot,queue.shift());
 while(queue.length&&slots.length<limit){
  let w;
  try{w=new Worker(script,{name:'EP07 terrain'})}catch{disabled=true;drain();return}
  const slot={w,key:null};slots.push(slot);
  w.onmessage=({data})=>{
   if(data.key!==slot.key)return;
   const key=slot.key;slot.key=null;clearTimeout(slot.timeout);
   finish(key,data);drain();
  };
  w.onerror=()=>fail(slot);w.onmessageerror=()=>fail(slot);
  launch(slot,queue.shift());
 }
 if(!queue.length&&slots.every(s=>!s.key))idleTimer=setTimeout(release,18000);
}
function release(){for(let i=slots.length-1;i>=0;i--)if(!slots[i].key)slots.splice(i,1)[0].w.terminate()}
function launch(slot,key){
 slot.key=key;slot.timeout=setTimeout(()=>fail(slot),25000);
 slot.w.postMessage({key});
}
function fail(slot){
 if(!slots.includes(slot))return;
 clearTimeout(slot.timeout);slot.w.terminate();slots.splice(slots.indexOf(slot),1);
 disabled=true;if(slot.key)finish(slot.key,null);drain();
}
function finish(key,msg){
 const ok=valid(key,msg?.data);
 if(!ok)stats.failed++;else{
  stats[msg.cached?'cacheHits':'workerBuilds']++;
  if(!consumed.has(key))held.set(key,msg.data);
 }
 const job=jobs.get(key);jobs.delete(key);job?.resolve(ok);
}
function prepare(key){
 if(consumed.has(key)||held.has(key))return Promise.resolve(true);
 if(disabled)return Promise.resolve(false);
 if(jobs.has(key))return jobs.get(key).promise;
 let resolve;const promise=new Promise(r=>resolve=r);jobs.set(key,{promise,resolve});
 queue.push(key);drain();return promise;
}
function take(key){
 const data=held.get(key);held.delete(key);consumed.add(key);
 if(!data)stats.local++;
 return data;
}
function warm(id){return Promise.all([prepare(id+'A'),prepare(id+'B')])}
function pause(value){paused=value;if(paused)release();else drain()}
function discardTextures(){
 for(const key of ['hull','pbr','coast']){
  consumed.add(key);held.delete(key);
  const i=queue.indexOf(key);
  if(i>=0){queue.splice(i,1);jobs.get(key)?.resolve(false);jobs.delete(key)}
 }
}
function chooseGraphics(){
 // Explicit quality and remembered recovery already resolve the choice.
 if(option)return Promise.resolve(option);
 if(disabled||!window.OffscreenCanvas||!window.WebGL2RenderingContext)return Promise.resolve('cpu');
 return new Promise(resolve=>{
  let worker,settled=false;
  const timer=setTimeout(()=>finish(false),1250);
  function finish(ok){
   if(settled)return;settled=true;clearTimeout(timer);
   worker?.terminate();resolve(ok?null:'cpu');
  }
  try{
   worker=new Worker(script,{name:'EP07 graphics'});
   worker.onerror=worker.onmessageerror=()=>finish(false);
   worker.onmessage=({data})=>finish(data?.key==='previewGPU'&&data.ok===true);
   worker.postMessage({key:'previewGPU'});
  }catch{finish(false)}
 });
}
// Overlap the probe with the script downloads and first island. In particular
// don't allocate the full PBR maps, hull and coast tiles on the CPU path.
const graphicsReady=chooseGraphics().then(choice=>{
 option=choice;
 if(choice!=='cpu'&&(window.WebGLRenderingContext||window.WebGL2RenderingContext)){
  prepare('pbr');prepare('hull');
 }
 return choice;
});
window.EP07Stream48={stats,prepare,take,warm,pause,discardTextures,get option(){return option},graphicsReady,graphicsLoss};
warm(1);
})();
