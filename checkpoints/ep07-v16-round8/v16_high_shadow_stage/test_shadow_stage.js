'use strict';
const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),src=fs.readFileSync('main.js','utf8');
const source=src.slice(src.indexOf('// A resized drawing buffer'),src.indexOf('renderer.setClearColor(0x78919b)'));
function make(overrides={}){
const code=`
let now=0,appStart=0,viewportRevision=2,resizeRedrawPending=false,initialFrameWaiting=false;
let bootStatus={phase:'interactive',device:'software-confirmed',resizePending:true},frames=[],fences=[],marks=[],renders=[],disposals=0,clock=8;
let quality='high',sessionKind='director',playing=false,drag=null,pinchPrev=null,dive=null,equipmentRun=null,inspectionDirector=null,paperDirector=null,cabinPhonePreview=null,stage2Preview=false,stage3Preview=null,stage5Preview=null,photoDrainBusy=false,photoFaceQueue=new Set();
let selected=1,mode='upper',camKey='hero',lastInput=0,state={elapsed:8},cam={position:{x:1,y:2,z:3},quaternion:{x:0,y:0,z:0,w:1},fov:45,aspect:1.6,projectionMatrix:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
let scene={overrideMaterial:null,environment:{uuid:'sky'}},window={ep07:{ready:true,pauseRender:true,photoState:'complete'}},performance={now:()=>now},target=null,viewport=[0,0,1600,1000],scissor=viewport.slice(),sct=false;
const T={Vector4:class{constructor(){this.v=[]}},WebGLRenderTarget:class{constructor(w,h){this.width=w;this.height=h;this.disposed=false;}dispose(){this.disposed=true;disposals++;}},MeshBasicMaterial:class{constructor(opts){this.opts=opts;this.disposed=false;}dispose(){this.disposed=true;disposals++;}}};
const gl={NO_ERROR:0,drawingBufferWidth:1600,drawingBufferHeight:1000,isContextLost:()=>false,getError:()=>0};
const renderer={getContext:()=>gl,info:{render:{calls:100,triangles:12}},shadowMap:{enabled:true,needsUpdate:true,autoUpdate:false},getRenderTarget:()=>target,setRenderTarget(v){target=v},getViewport(v){v.v=viewport.slice()},setViewport(v){viewport=v.v.slice()},getScissor(v){v.v=scissor.slice()},setScissor(v){scissor=v.v.slice()},getScissorTest(){return sct},setScissorTest(v){sct=v;},
 render(sc,cm){renders.push({kind:target?'offscreen':'native',target:[target?.width,target?.height],canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],override:sc.overrideMaterial!==null,shadowRebuild:this.shadowMap.needsUpdate,pose:cm.position.x});this.shadowMap.needsUpdate=false;}};
function requestAnimationFrame(cb){frames.push(cb);return frames.length}
function cancelAnimationFrame(){};function markBoot(n){marks.push(n)}
function markPhotoFrame(){};function bootFrameWait(){return new Promise((res,rej)=>fences.push({res,rej}))}
${source}
globalThis.a={redrawAfterResize,markResizeFrame,bootStatus,marks,fences,frames,renders,scene,renderer,gl,window,cam,state,
 get disposals(){return disposals},get clock(){return clock},get target(){return target},rev(w,h){viewportRevision++;bootStatus.resizePending=true;gl.drawingBufferWidth=w;gl.drawingBufferHeight=h;},
 change(k,v){if(k==='quality')quality=v;if(k==='sessionKind')sessionKind=v;if(k==='playing')playing=v;if(k==='lastInput')lastInput=v;if(k==='photoDrainBusy')photoDrainBusy=v;},raf(){now+=16;frames.shift()?.()}};
`;
const c=vm.createContext({setTimeout,clearTimeout});vm.runInContext(code,c);return c.a;
}
const turn=()=>new Promise(r=>setImmediate(r));const j=x=>JSON.stringify(x);
(async()=>{
 let a=make();a.redrawAfterResize();a.raf();A.equal(a.renders.length,1);A.equal(a.renders[0].kind,'offscreen');A.equal(j(a.renders[0].target),j([64,40]));A.equal(j(a.renders[0].canvas),j([1600,1000]));A(a.renders[0].shadowRebuild&&a.renders[0].override);A.equal(a.scene.overrideMaterial,null);A.equal(a.target,null);A(a.bootStatus.resizePending);A.equal(a.marks.length,0);
 a.redrawAfterResize();A.equal(a.frames.length,0);a.fences.shift().res();await turn();A.equal(a.bootStatus.resizeShadowWarm.phase,'complete');A(a.bootStatus.resizeShadowWarm.cachedShadowValid);A.equal(a.disposals,2);A(a.bootStatus.resizePending);A.equal(a.frames.length,1);
 a.raf();A.equal(a.renders.length,2);A.equal(a.renders[1].kind,'native');A.equal(j(a.renders[1].canvas),j([1600,1000]));A(!a.renders[1].override&&!a.renders[1].shadowRebuild);A(a.bootStatus.resizePending);A.equal(a.marks.length,0);a.fences.shift().res();await turn();a.raf();A(a.bootStatus.resizePending);a.raf();await turn();A(!a.bootStatus.resizePending);A.equal(j(a.bootStatus.resizeFrame),j({revision:2,width:1600,height:1000}));A.equal(a.clock,8);console.log('PASS warm target disposable not Ready, full shadow unchanged/cached, final native 1600 real fence+2RAF owns presentation, no rule mutation');
 a=make();a.redrawAfterResize();a.raf();a.cam.position.x+=1;a.change('lastInput',12);a.fences.shift().res();await turn();A(!a.bootStatus.resizeShadowWarm.cachedShadowValid);A(a.renderer.shadowMap.needsUpdate);a.raf();A(a.renders[1].shadowRebuild);A.equal(a.renders[1].kind,'native');a.fences.shift().res();await turn();a.raf();a.raf();await turn();A(!a.bootStatus.resizePending);console.log('PASS different pose/input invalidates shadow reuse and normal final rebuild, no repeated warm');
 a=make();a.redrawAfterResize();a.raf();a.rev(1280,800);a.redrawAfterResize();A.equal(a.frames.length,0);a.fences.shift().res();await turn();A.equal(a.frames.length,1);a.raf();A.equal(a.renders[1].kind,'native');A.equal(j(a.renders[1].canvas),j([1280,800]));A(a.bootStatus.resizePending);a.fences.shift().res();await turn();a.raf();a.raf();await turn();A.equal(j(a.bootStatus.resizeFrame),j({revision:3,width:1280,height:800}));console.log('PASS old stage canceled by actual new revision, latest size coalesces');
 a=make();a.redrawAfterResize();a.raf();a.fences.shift().rej(Error('GPU fence timeout'));await turn();A(a.bootStatus.resizePending);A.equal(a.bootStatus.resizeError,'GPU fence timeout');A.equal(a.bootStatus.resizeShadowWarm.phase,'error');A.equal(a.renders.length,1);A.equal(a.marks.length,0);A.equal(a.scene.overrideMaterial,null);A.equal(a.target,null);A.equal(a.disposals,2);a.redrawAfterResize();A.equal(a.frames.length,0);console.log('PASS real warm GPU failure not rebranded as ready or retried indefinitely');
 for(const [name,change] of [['hardware',a=>a.bootStatus.device='nonsoftware-reported'],['1280 normal',a=>{a.gl.drawingBufferWidth=1280;a.gl.drawingBufferHeight=800}],['auto',a=>a.change('quality','auto')],['formal',a=>a.change('sessionKind','formal')],['playing',a=>a.change('playing',true)],['photo busy',a=>a.change('photoDrainBusy',true)],['cached',a=>a.renderer.shadowMap.needsUpdate=false]]){
  a=make();change(a);a.redrawAfterResize();a.raf();A.equal(a.renders.length,1);A.equal(a.renders[0].kind,'native');A.equal(a.bootStatus.resizeShadowWarm,undefined);console.log('PASS guard:',name,'normal native path unchanged');
  a.fences.shift().res();await turn();a.raf();a.raf();await turn();A(!a.bootStatus.resizePending);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
