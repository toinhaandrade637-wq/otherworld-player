/* Original bytes stay untouched. The verified HTML receives a small capture-only
   adapter in its transient viewing Blob, never in its archived bytes or checksums. */
(function(){'use strict';
const enc=new TextEncoder();
const ADAPTERS={
 b483a89cca3033:{sha:'540be712559180e05ab815d67b66f98814bfbb85d3e08d0de2a24d68fbe4925c',kind:'ep02',needle:'G.EP02={get mode(){',code:'G.__OWCapture={kind:"ep02",ready:()=>!!G.EP02&&G.EP02.snapshot().perf.firstDrawMs!=null,capture:()=>{draw();return canvas.toDataURL("image/png")}};'},
 '7c3bfb938075c5':{sha:'cb02d7343be4293540e258a08b019fbf7b531dbfdfe173af646416470972fa79',kind:'props',needle:'window.PROP_QA={ready:true',code:'window.__OWCapture={kind:"props",ready:()=>!!ready,capture:()=>{r.render(scene,camera);return r.domElement.toDataURL("image/png")}};'},
 '068d70ff9a8275':{sha:'7d84ab22584907609020f95c8516a636a609047c04818e01af2f0d6c44a9dc74',kind:'d8',needle:'window.STUDIO_QA={ready:true',code:'window.__OWCapture={kind:"d8",ready:()=>!!window.STUDIO_QA?.ready,capture:()=>{r.render(scene,camera);return r.domElement.toDataURL("image/png")}};'},
 b542f43f7bf560:{sha:'c39c22c72c869bc35cb65ec9c1aecf9d2f7f0027ff8d887317d0786f6e448409',kind:'d8',needle:'window.STUDIO_QA={ready:true',code:'window.__OWCapture={kind:"d8",ready:()=>!!window.STUDIO_QA?.ready,capture:()=>{r.render(scene,camera);return r.domElement.toDataURL("image/png")}};'}
};
function findBytes(a,needle,from=0){let n=enc.encode(needle),p=from;while((p=a.indexOf(n[0],p))>=0){if(p+n.length>a.length)return-1;let j=1;while(j<n.length&&a[p+j]===n[j])j++;if(j===n.length)return p;p++;}return-1;}
function originFor(){return (location.protocol==='http:'||location.protocol==='https:')?location.origin:'*';}
function allowedOrigin(origin){return originFor()==='*'?origin==='null'||origin===location.origin:origin===location.origin;}
/* This script runs inside the child. Capture is synchronous at the render call;
   message forwarding is used only for nested or opaque file origins. */
const bridge=`<script>(function(){'use strict';
 const target=location.origin==='null'?'*':location.origin;
 const allowed=e=>e.source===parent&&(target==='*'?e.origin==='null'||e.origin===location.origin:e.origin===target);
 const api=()=>{
  if(window.__OWCapture)return window.__OWCapture;
  const p=window.ep07;if(p&&p.ready){
   return {kind:'ep07',ready:()=>!!p.ready&&p.photoReady!==false,capture:()=>{if(typeof p.capture==='function')return p.capture();if(typeof p.draw==='function'&&p.renderer?.domElement){p.draw();return p.renderer.domElement.toDataURL('image/png')}throw Error('当前场景没有实时截图接口')}};
  }
  return null;
 };
 const background=()=>{let c=document.querySelector('canvas#view')||document.querySelector('canvas'),image=null,color=null;for(let el=c;el&&el.nodeType===1;el=el.parentElement){let css=getComputedStyle(el);if(!image&&css.backgroundImage!=='none')image=css.backgroundImage;if(!color&&css.backgroundColor!=='transparent'&&!/^rgba\\([^)]*,\\s*0(?:\\.0+)?\\s*\\)$/.test(css.backgroundColor))color=css.backgroundColor;if(image&&color)break;}return image||color?{image,color}:null;};
 function suppressDuplicateCapture(){if(window.parent!==window){const el=document.getElementById('capture');if(el&&window.ep07)el.hidden=true;}}
 document.addEventListener('DOMContentLoaded',suppressDuplicateCapture,{once:true});
 addEventListener('message',async e=>{
  if(!allowed(e)||!e.data||!['ow:capture-probe','ow:capture'].includes(e.data.type)||typeof e.data.requestId!=='string')return;
  const id=e.data.requestId,a=api(),ready=!!a&&(!a.ready||a.ready());
  if(e.data.type==='ow:capture-probe'){e.source.postMessage({type:'ow:capture-probe-result',requestId:id,ready},target);return;}
  try{if(!ready)throw Error('场景尚未完成实时渲染');const data=await a.capture();e.source.postMessage({type:'ow:capture-result',requestId:id,ok:true,data,kind:a.kind||null,background:background()},target);}
  catch(err){e.source.postMessage({type:'ow:capture-result',requestId:id,ok:false,error:String(err?.message||err)},target);}
 });
})();<\/script>`;
function viewBlob(raw,info){
 const a=new Uint8Array(raw),patch=ADAPTERS[info?.key],edits=[];
 if(patch&&patch.sha===info.sha256){let p=findBytes(a,patch.needle);if(p>=0&&findBytes(a,patch.needle,p+1)<0)edits.push({at:p,content:enc.encode(patch.code)});else console.warn('截图适配版本不匹配，保留原场景而不注入截图钩子');}
 // The native V3 capture API is used as-is. Insert only an event bridge at the
 // end of the runtime HTML; no renderer override, no preserveDrawingBuffer.
 let end=-1,from=0;while((from=findBytes(a,'</body>',from))>=0){end=from;from+=7;}if(end<0)end=a.length;
 const embedded=window.OWEmbeddedUI?.markup?.(info)||'';edits.push({at:end,content:enc.encode(bridge+embedded)});edits.sort((a,b)=>a.at-b.at);
 let chunks=[],cursor=0;for(let e of edits){chunks.push(a.subarray(cursor,e.at),e.content);cursor=e.at;}chunks.push(a.subarray(cursor));
 return new Blob(chunks,{type:'text/html;charset=utf-8'});
}
function forwardCapture(frame){
 const pending=new Map();
 const handler=e=>{
  const m=e.data;if(!m||typeof m.requestId!=='string'||!allowedOrigin(e.origin))return;
  if(e.source===window.parent&&['ow:capture-probe','ow:capture'].includes(m.type)&&frame.contentWindow){
   pending.set(m.requestId,{source:e.source,origin:e.origin});frame.contentWindow.postMessage(m,originFor());
   setTimeout(()=>pending.delete(m.requestId),180000);
  } else if(e.source===frame.contentWindow&&['ow:capture-probe-result','ow:capture-result'].includes(m.type)){
   const q=pending.get(m.requestId);if(!q)return;pending.delete(m.requestId);q.source.postMessage(m,q.origin==='null'?'*':q.origin);
  }
 };
 addEventListener('message',handler);return()=>{removeEventListener('message',handler);pending.clear();};
}
window.OWUnpack={
 async load(i){
  // Start compressed chunks in parallel; they store by absolute index, so download
  // completion order cannot alter the original byte order. The static scene preview
  // stays outside this wrapper and is never held behind decompression.
  const started=performance.now();window.OW_PACKS=window.OW_PACKS||{};this.activeLoads=this.activeLoads||new Map();
  if(this.activeLoads.has(i.key))return this.activeLoads.get(i.key);
  const job=(async()=>{
   let loaded=0;const stages={key:i.key,parts:i.parts.length,networkMs:0,decodeMs:0,decompressMs:0,verifyMs:0,totalMs:0};
   const report=(phase,count,total)=>{try{window.parent!==window&&window.parent.postMessage({type:'ow:pack-progress',phase,count,total,key:i.key},originFor())}catch(_){}};
   const progress=()=>report('chunks',++loaded,i.parts.length);
   const scripts=i.parts.map((src,n)=>window.OW_PACKS[i.key]?.[n]?Promise.resolve().then(progress):new Promise((resolve,reject)=>{
     const tag=document.createElement('script');tag.src=src;tag.async=true;
     tag.onload=()=>{tag.remove();progress();resolve();};tag.onerror=()=>{tag.remove();reject(Error('无法读取 '+src));};document.head.append(tag);
   }));
   await Promise.all(scripts);stages.networkMs=performance.now()-started;
   report('decode',0,1);
   let t=performance.now(),packed=window.OW_PACKS[i.key];
   if(!packed||packed.length!==i.parts.length||i.parts.some((_,n)=>typeof packed[n]!=='string'))throw Error('分卷数量或内容不匹配');
   // Native decoder where available; the fallback avoids Array.from callback costs
   // and releases each large base64 string immediately after decoding.
   const pieces=packed.map((encoded,n)=>{let out;if(typeof Uint8Array.fromBase64==='function')out=Uint8Array.fromBase64(encoded);else{const str=atob(encoded);out=new Uint8Array(str.length);for(let j=0;j<str.length;j++)out[j]=str.charCodeAt(j);}packed[n]=null;return out;});
   delete window.OW_PACKS[i.key];stages.decodeMs=performance.now()-t;
   t=performance.now();report('decompress',0,1);const compressed=new Blob(pieces);pieces.length=0;
   const raw=await new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();stages.decompressMs=performance.now()-t;
   t=performance.now();report('verify',0,1);if(raw.byteLength!==i.size)throw Error('字节数不匹配');
   if(window.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==i.sha256)throw Error('SHA-256 不匹配');}
   stages.verifyMs=performance.now()-t;stages.totalMs=performance.now()-started;this.lastMetrics=stages;report('verified',1,1);return raw;
  })();
  this.activeLoads.set(i.key,job);
  try{return await job;}finally{this.activeLoads.delete(i.key);}
 },
 viewBlob,forwardCapture,
 async mount(info,opt={}){
   const frame=opt.frame||document.querySelector('iframe#view'),status=opt.status||document.getElementById('status');if(!frame)throw Error('缺少场景画面容器');
   try{const raw=await this.load(info),blob=this.viewBlob(raw,info),url=URL.createObjectURL(blob);
    const stop=this.forwardCapture(frame);frame.addEventListener('load',()=>{if(frame.getAttribute('src')!==url)return;document.body.classList.add('ok');if(status)status.hidden=true;},{once:true});
    frame.src=url;window.addEventListener('pagehide',()=>{stop();URL.revokeObjectURL(url)},{once:true});
    return {ok:true,verifiedBytes:raw.byteLength};
   }catch(e){if(status){status.hidden=false;status.textContent='解包失败：'+e.message+'。请使用完整仓库文件重试。';}throw e;}
 },
 download(bytes,name,type){let u=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}
};
})();
