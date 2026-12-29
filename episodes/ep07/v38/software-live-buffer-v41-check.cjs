const fs=require('fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/src/main.js','utf8');
const calc=s.slice(s.indexOf('function fastPreviewDPR38('),s.indexOf('function resize(){'));
const a=s.indexOf('function prepareCaptureBuffer38('),b=s.indexOf("\nif($('scanWrist'))",a);
const cap=s.slice(a,b);
const fn=new Function('api',calc+'\n'+
'let {window,T,renderer,bootStatus,ctx,water,performance,resize,resizeGLCheck,fastRenderBusy,draw38,queueFastFence,markResizeFrame,markPhotoFrame,resizeFailure,requestAnimationFrame,cam}=api;let quality="fast",captureBufferTemporary38=false,initialFrameWaiting=false,resizePresentFlight=null,viewportRevision=0,lastInput=0,lastFastCompleted=0;\n'+cap+
'\nreturn {fastPreviewDPR38,prepareCaptureBuffer38,restoreCaptureBuffer38,state:()=>({temp:captureBufferTemporary38,quality,lastFastCompleted}),setQuality:v=>quality=v};');
let w=1440,h=900,ratio=640/w,queued=[],events=[],failRead=false;
const gl={get drawingBufferWidth(){return Math.floor(w*ratio)},get drawingBufferHeight(){return Math.floor(h*ratio)}};
const renderer={getSize:v=>({x:w,y:h}),getPixelRatio:()=>ratio,setPixelRatio:r=>{ratio=r;events.push('ratio '+r)},getContext:()=>gl,domElement:{toDataURL(){if(failRead)throw Error('readback test');return gl.drawingBufferWidth+'x'+gl.drawingBufferHeight}}};
const bootStatus={device:'software-confirmed',resizePending:false},ctx={},water={sea:{material:{uniforms:{uHasReflection:{value:1}}}},setCaptureMode:v=>events.push('capture '+v)},window={ep07:{ready:true,draw(){events.push('draw '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight)}}},T={Vector2:class{}};
let now=0,api={window,T,renderer,bootStatus,ctx,water,performance:{now:()=>++now},resize(){ratio=m.fastPreviewDPR38(w,h,bootStatus.device);bootStatus.resizePending=true;events.push('resize '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight);},resizeGLCheck(){events.push('check')},fastRenderBusy(){events.push('clear-fence')},draw38(){events.push('restore draw '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight)},queueFastFence(){events.push('fence')},markResizeFrame(){events.push('mark resize');bootStatus.resizePending=false;},markPhotoFrame(){events.push('mark photo')},resizeFailure(){events.push('error')},requestAnimationFrame:cb=>queued.push(cb),cam:{}};
const m=fn(api);
assert.equal(m.fastPreviewDPR38(1440,900,'software-confirmed'),640/1440);assert.equal(m.fastPreviewDPR38(1440,900,'software-confirmed',true),810/1440);assert.equal(m.fastPreviewDPR38(1440,900,'nonsoftware-reported'),810/1440);assert.equal(m.fastPreviewDPR38(900,1440,'software-confirmed'),416/1440);
assert.equal(window.ep07.capture(false),'640x400');assert.equal(queued.length,0);assert.equal(m.state().temp,false);
assert.equal(window.ep07.capture(true),'810x506');assert.equal(window.ep07.lastCaptureBuffer.temporarySharp,true);assert.equal(window.ep07.lastCaptureBuffer.actualWidth,810);assert.equal(m.state().temp,true);assert.equal(bootStatus.captureBufferPending,true);assert.equal(gl.drawingBufferWidth,810);assert.equal(queued.length,1);
assert.equal(m.prepareCaptureBuffer38(true),null);queued.shift()();assert.equal(gl.drawingBufferWidth,640);assert.equal(m.state().temp,false);assert.equal(bootStatus.captureBufferPending,false);assert(events.includes('restore draw 640x400'));assert(events.includes('fence'));assert(events.includes('mark resize'));
failRead=true;assert.throws(()=>window.ep07.capture(true),/readback test/);assert.equal(m.state().temp,true);queued.shift()();assert.equal(gl.drawingBufferWidth,640);assert.equal(m.state().temp,false);failRead=false;
bootStatus.resizePending=true;assert.equal(window.ep07.capture(true),'640x400');assert(!window.ep07.lastCaptureBuffer.temporarySharp);assert.equal(queued.length,0);bootStatus.resizePending=false;
bootStatus.device='nonsoftware-reported';ratio=810/w;assert.equal(window.ep07.capture(true),'810x506');assert.equal(queued.length,0);assert.equal(m.state().temp,false);
assert(s.includes("quality==='fast'?fastPreviewDPR38(w,h,bootStatus.device)"));assert(s.includes("quality==='high'?Math.min(devicePixelRatio,1.7)"));assert(s.includes('if(captureBufferTemporary38)return;'));assert(s.includes('if(!captureBufferTemporary38){markResizeFrame();markPhotoFrame();refresh();}'));
console.log('PASS software-only 640x400 real preview; 810x506 real requested still, preserved until next RAF restores low actual frame; readback failure restores, pending resize/hardware unchanged, lifecycle guards.');
