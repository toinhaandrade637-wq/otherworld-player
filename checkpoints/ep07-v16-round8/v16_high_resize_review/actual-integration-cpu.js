'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),src=fs.readFileSync('../v16_next_review_source/main.js','utf8');
const resizeBlock=src.slice(src.indexOf('// A resized drawing buffer'),src.indexOf('renderer.setClearColor(0x78919b)'));
const resize=src.slice(src.indexOf('function resize(){'),src.indexOf("window.addEventListener('resize',resize)"));
const qualityHandler=src.slice(src.indexOf("$('quality').onchange=e=>{"),src.indexOf("$('collapse').onclick"));
const adaptive=src.slice(src.indexOf('// Resolution adaptation uses actual motion'),src.indexOf('function frame(now){'));
const code=`
let viewportRevision=1,resizeRedrawPending=false,initialFrameWaiting=false,now=0,clock=8,rafs=[],fences=[],marks=[],renders=0,ratios=0,sizes=0;
let bootStatus={resizePending:false,phase:'interactive',marks:{}},size={x:1280,y:800},dpr=.72,view={clientWidth:1280,clientHeight:800};
const gl={NO_ERROR:0,drawingBufferWidth:921,drawingBufferHeight:576,isContextLost:()=>false,getError:()=>0};
const renderer={getContext:()=>gl,info:{render:{calls:12,triangles:1337}},getSize(){return {...size}},getPixelRatio(){return dpr},setPixelRatio(v){dpr=v;ratios++;gl.drawingBufferWidth=Math.floor(size.x*dpr);gl.drawingBufferHeight=Math.floor(size.y*dpr);},setSize(w,h){size={x:w,y:h};sizes++;gl.drawingBufferWidth=Math.floor(w*dpr);gl.drawingBufferHeight=Math.floor(h*dpr)},render(){renders++},shadowMap:{enabled:true}};
const T={Vector2:class{}},scene={},cam={position:{x:0,y:1,z:0},quaternion:{x:0,y:0,z:0,w:1},fov:52,updateProjectionMatrix(){}},window={ep07:{ready:true,pauseRender:true}},performance={now:()=>now};
let adaptiveScale=.72,quality='auto',devicePixelRatio=1,camKey='hero',version='text',viewFree=true,lastInput=0,drag=null,pinchPrev=null,dive=null,playing=false,sessionKind='director',state={docked:true},equipmentRun=null,inspectionDirector=null,paperDirector=null,cabinPhonePreview=null,stage3Preview=null;
const el={};function $(id){return el;}const ctx={waterOptions:{}},water={setReflection(){}};
function requestAnimationFrame(cb){rafs.push(cb);return rafs.length}function cancelAnimationFrame(){}function markBoot(n){marks.push(n)}function markPhotoFrame(){}function bootFrameWait(){return new Promise((res,rej)=>fences.push({res,rej}))}
${resizeBlock}
${resize}
${qualityHandler}
${adaptive}
globalThis.a={window,el,frames:rafs,fences,marks,bootStatus,stats:()=>({revision:viewportRevision,scale:adaptiveScale,quality,ratios,sizes,renders,dpr,size,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],clock}),selectHigh(){el.onchange({target:{value:'high'}})},view(w,h){view.clientWidth=w;view.clientHeight=h;resize()},raf(){rafs.shift()?.()},tick(t){now=t;const moving=adaptiveMotion(t);recoverStoppedResolution(t,moving);}};
`;
const c=vm.createContext({setTimeout,clearTimeout});vm.runInContext(code,c);const a=c.a;const turn=()=>new Promise(r=>setImmediate(r));
(async()=>{
 a.selectHigh();assert.equal(a.stats().quality,'high');assert.equal(a.stats().scale,1);assert.equal(JSON.stringify(a.stats().buffer),JSON.stringify([1280,800]));assert.equal(a.frames.length,1);
 // Start actual pending 1280 frame before requesting high viewport.
 a.raf();assert.equal(a.fences.length,1);assert.equal(a.stats().renders,1);assert(a.bootStatus.resizePending);
 a.view(1600,1000);assert.equal(JSON.stringify(a.stats().buffer),JSON.stringify([1600,1000]));assert.equal(a.frames.length,0);assert.equal(a.stats().revision,3);
 // Paused ticks while old real fence is pending do not adapt high quality.
 a.tick(0);a.tick(400);assert.equal(a.stats().scale,1);assert.equal(a.stats().ratios,1);assert.equal(a.stats().sizes,1);
 a.fences.shift().res();await turn();assert.equal(a.frames.length,1);assert.equal(a.bootStatus.resizePending,true);
 a.raf();assert.equal(a.stats().renders,2);assert.equal(a.fences.length,1);a.fences.shift().res();await turn();a.raf();assert.equal(a.bootStatus.resizePending,true);a.raf();await turn();
 assert.equal(a.bootStatus.resizePending,false);assert.equal(a.bootStatus.presentedViewportRevision,3);assert.equal(JSON.stringify(a.bootStatus.resizeFrame),JSON.stringify({revision:3,width:1600,height:1000}));assert.equal(a.stats().clock,8);
 a.view(1280,800);a.raf();a.fences.shift().res();await turn();a.raf();a.raf();await turn();assert.equal(a.bootStatus.resizePending,false);assert.equal(JSON.stringify(a.bootStatus.resizeFrame),JSON.stringify({revision:4,width:1280,height:800}));assert.equal(a.stats().clock,8);
 console.log('PASS latest source actual selected-high handler + resize() + paused coalesced render/fence + adaptive helpers: 0.72 to high, high1600 then high1280 actual nominal buffers, no duplicate ratio or clock change. Mock WebGL, not actual render.');
})().catch(e=>{console.error(e);process.exitCode=1})
