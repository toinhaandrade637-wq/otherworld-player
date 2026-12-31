// Node, from episodes/ep07/v38. Exercise the real worker handler with a
// controlled GL context, then the real scheduler with a stalled worker.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('src/stream48.js','utf8');
async function renderer(name,green=255,lost=false){
 let response,released=false;
 const gl={getExtension:k=>k==='WEBGL_debug_renderer_info'?{}:{loseContext(){released=true}},
  getParameter:()=>name,clearColor(){},clear(){},readPixels(...a){a.at(-1)[1]=green},
  isContextLost:()=>lost,getError:()=>0,NO_ERROR:0};
 const page={self:{postMessage:data=>{response=data}},OffscreenCanvas:class{getContext(){return gl}}};
 vm.runInNewContext(src,page);
 await page.self.onmessage({data:{key:'previewGPU'}});
 assert.ok(released);assert.deepEqual(Object.keys(response),['key','ok']);return response.ok;
}
async function check(result,expect,search='',memory=8){
 const jobs=[],timers=new Map();let terminated=0,probe;
 class Worker{
  constructor(src,{name}){if(name==='EP07 graphics')probe=this}
  postMessage({key}){jobs.push(key);if(key!=='previewGPU')return;
   if(result==='timeout')return;
   if(result==='failure')return this.onerror();
   if(result==='throw')throw Error('unavailable');
   this.onmessage({data:{key,ok:result}});
  }
  terminate(){if(this===probe)terminated++}
 }
 const page={document:{currentScript:{src:'stream48.js'}},location:{origin:'https://example.test',protocol:'https:',search:''},
  parent:{location:{origin:'https://example.test',search}},navigator:{hardwareConcurrency:8,deviceMemory:memory},
  URLSearchParams,Worker,OffscreenCanvas:class{},WebGL2RenderingContext:class{},
  setTimeout:(fn,ms)=>{timers.set(fn,ms);return fn},clearTimeout:fn=>timers.delete(fn)};
 page.window=page;vm.runInNewContext(src,page);
 assert.ok(jobs.includes('1A'));assert.equal(jobs.includes('1B'),memory>2);
 if(result==='timeout'){
  const timeout=[...timers.entries()].find(([,ms])=>ms<2000);
  assert.ok(timeout);timeout[0]();probe.onmessage({data:{key:'previewGPU',ok:true}});
 }
 const stream=page.EP07Stream48;
 assert.equal(await stream.graphicsReady,expect);assert.equal(stream.option,expect);
 assert.equal(terminated,search||memory<=2?0:1);
 assert.equal(jobs.includes('previewGPU'),!search&&memory>2);
 if(expect==='cpu')assert.deepEqual(jobs.filter(k=>k!=='previewGPU'),memory>2?['1A','1B']:['1A']);
}
(async()=>{
 assert.equal(await renderer('ANGLE (Intel, UHD)'),true);
 assert.equal(await renderer('ANGLE (Google, Vulkan SwiftShader Device)'),false);
 assert.equal(await renderer('llvmpipe'),false);
 assert.equal(await renderer(''),false);
 assert.equal(await renderer('Apple GPU',0),false);
 assert.equal(await renderer('Apple GPU',255,true),false);
 await check(true,null);for(const r of [false,'failure','throw','timeout'])await check(r,'cpu');
 await check(true,'cpu','',2);
 for(const mode of ['cpu','auto','fast','high'])await check(false,mode,'?quality='+mode);
 console.log('PASS accelerated, software, lost context, readback, blocked worker, timeout, low memory and four explicit choices');
})().catch(e=>{console.error(e);process.exitCode=1});
