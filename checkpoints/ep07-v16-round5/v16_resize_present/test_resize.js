const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(__dirname+'/main.after.js','utf8').split('// A resized drawing buffer')[1].split('renderer.setClearColor')[0];
const mocks=`
let viewportRevision=1,resizeRedrawPending=false,initialFrameWaiting=false;
let bootStatus={resizePending:true},frames=[],fences=[],marks=[],renders=0,err=0,clock=8;let renderer={getContext:()=>gl,info:{render:{calls:1,triangles:12}},render:()=>renders++};
const gl={NO_ERROR:0,drawingBufferWidth:800,drawingBufferHeight:500,isContextLost:()=>false,getError:()=>{let e=err;err=0;return e;}};
const scene={},cam={},window={ep07:{ready:true,pauseRender:true}};
function requestAnimationFrame(cb){frames.push(cb);return frames.length}
function cancelAnimationFrame(){};function markBoot(n){marks.push(n)}
function markPhotoFrame(){};function bootFrameWait(){return new Promise((res,rej)=>fences.push({res,rej}))}
`;
const code=mocks+'// A resized drawing buffer'+source+`
globalThis.api={markResizeFrame,redrawAfterResize,bootStatus,marks,fences,frames,get renders(){return renders},get clock(){return clock}, setErr(e){err=e},rev(){viewportRevision++;bootStatus.resizePending=true;gl.drawingBufferWidth++},raf(){frames.shift()?.()},get failed(){return resizeFailedRevision}};
`;
const c=vm.createContext({setTimeout,clearTimeout});vm.runInContext(code,c);const a=c.api;const turn=()=>new Promise(r=>setImmediate(r));
(async()=>{
 a.redrawAfterResize();a.redrawAfterResize();assert.equal(a.frames.length,1);a.raf();assert.equal(a.renders,1);assert.equal(a.fences.length,1);
 a.markResizeFrame();assert.equal(a.fences.length,1);assert.equal(a.bootStatus.resizePending,true);
 a.rev();a.redrawAfterResize();assert.equal(a.frames.length,0);a.fences.shift().res();await turn();assert.equal(a.frames.length,1);assert.equal(a.marks.length,0);
 a.raf();assert.equal(a.renders,2);assert.equal(a.fences.length,1);a.fences.shift().res();await turn();assert.equal(a.frames.length,1);a.raf();assert.equal(a.marks.length,0);a.raf();await turn();assert.equal(a.bootStatus.resizePending,false);assert.equal(a.bootStatus.presentedViewportRevision,2);assert.equal(a.bootStatus.resizeFrame.width,801);assert.equal(a.clock,8);
 a.rev();a.setErr(1282);a.redrawAfterResize();a.raf();assert.equal(a.failed,3);assert.equal(a.bootStatus.resizePending,true);assert.match(a.bootStatus.resizeError,/0x502/);a.redrawAfterResize();assert.equal(a.frames.length,0);
 a.rev();a.redrawAfterResize();a.raf();a.fences.shift().rej(Error('fence failed'));await turn();assert.equal(a.failed,4);assert.equal(a.bootStatus.resizePending,true);assert.match(a.bootStatus.resizeError,/fence failed/);
 a.rev();a.redrawAfterResize();a.raf();a.fences.shift().res();await turn();a.raf();a.rev();a.raf();await turn();assert.equal(a.bootStatus.resizePending,true);assert.equal(a.bootStatus.presentedViewportRevision,2);assert.equal(a.frames.length,1);
 a.raf();a.fences.shift().res();await turn();a.raf();a.raf();await turn();assert.equal(a.bootStatus.resizePending,false);assert.equal(a.bootStatus.presentedViewportRevision,6);assert.equal(a.clock,8);console.log('PASS coalesce before fence, same-revision dedupe, double RAF, GL error, fence reject, resize during RAF, unchanged clock, final latest revision');
})().catch(e=>{console.error(e);process.exit(1)});
