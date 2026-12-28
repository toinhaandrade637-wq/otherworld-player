const fs=require('fs'),assert=require('assert'),T=require('../v17_structure_integrated/three.min.js');
const listeners=new Map(),canvas={width:1280,height:800,toDataURL(){return 'data:image/png;base64,CPU-MOCK';},addEventListener(k,v){listeners.set(k,v)},removeEventListener(k,v){if(listeners.get(k)===v)listeners.delete(k)}};
const gl={SYNC_GPU_COMMANDS_COMPLETE:1,ALREADY_SIGNALED:2,CONDITION_SATISFIED:3,WAIT_FAILED:4,fenceSync:()=>({}),clientWaitSync:()=>2,flush(){},deleteSync(){},isContextLost:()=>false};
const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1.6,.1,500),ship=new T.Group();
cam.position.set(0,3,5);cam.lookAt(0,0,0);
let target=null,baseRender=0,wtime=0,now=0,tour=null;
const uniforms={uTime:{value:0},uReflectionWeight:{value:1},uMembranePresence:{value:1},uCross:{value:0},uEyeSide:{value:1},uHasReflection:{value:1},uTex:{value:new T.Matrix4()}};
const water={sea:{material:{uniforms},visible:true},target:{},stats:()=>({errors:0,passes:1,side:1}),update:t=>{wtime=t;uniforms.uTime.value=t}};
const renderer={domElement:canvas,getContext:()=>gl,getRenderTarget:()=>target,getPixelRatio:()=>1,render(){baseRender++}};
const ep07={renderer,cam,scene,ship,water,pauseRender:true,getBootStatus:()=>({viewportRevision:0}),getState:()=>({elapsed:8,station:1,variant:'text',keys:[],solved:[]}),mirrorTourState:()=>({active:!!tour,time:tour?.time??0})};
global.window={ep07};global.requestAnimationFrame=fn=>setImmediate(fn);
global.EP07MirrorTour={create:()=>({ok:true,approach:2,total:14,reverse:false,sample(t){return {position:new T.Vector3(0,8-t,5)}}}),advance:t=>{t.time+=1/12;return t.plan.sample(t.time);}};
const install=eval('('+fs.readFileSync(__dirname+'/observer.js','utf8')+')');install();const qa=window.motionQA;
const settle=async()=>{for(let i=0;i<50&&qa.result===null&&qa.error===null;i++)await new Promise(r=>setTimeout(r,2));assert(!qa.error,qa.error);assert(qa.result!==null);return qa.result;};
(async()=>{
 qa.sample('fixed',{waterTime:131.25});assert(!ep07.pauseRender);
 water.update(99);assert.equal(wtime,131.25);
 target=water.target;renderer.render(scene,cam);assert(!ep07.pauseRender);
 target=null;renderer.render(scene,cam);assert(ep07.pauseRender);
 let a=await settle();assert(a.mainCount===1&&a.reflectCount===1&&a.gpuComplete>=a.submitted&&a.doubleRAF>=a.gpuComplete&&a.waterTime===131.25);
 qa.live(3);for(let i=0;i<3;i++){water.update(i);renderer.render(scene,cam);if(i<2)assert(!ep07.pauseRender);}
 let b=await settle();assert(b.length===3&&b.every((f,i)=>f.mainCount===2+i&&f.gpuComplete>=f.submitted));assert(ep07.pauseRender);
 tour={plan:EP07MirrorTour.create(),time:0};let q=qa.crossing();assert(Math.abs(q.crossTime-8)<1e-10);
 qa.sample('sample-cross',{tourTime:7.99});let v=EP07MirrorTour.advance(tour,100);assert(Math.abs(v.position.y-.01)<1e-9);renderer.render(scene,cam);await settle();
 qa.input('pointermove');assert(ep07.pauseRender);listeners.get('pointermove')({buttons:0});assert(ep07.pauseRender);listeners.get('pointermove')({buttons:1,isTrusted:true,type:'pointermove',timeStamp:performance.now()});assert(!ep07.pauseRender);renderer.render(scene,cam);let c=await settle();assert(c.event.trusted&&c.img===null);assert(!listeners.has('pointermove'));
 qa.restore();assert(renderer.render!==undefined&&ep07.pauseRender);
 console.log('PASS CPU mock, actual observer code: native target filtering, fixed water override, one render capture, 3 adjacent real observer events+each fence, actual sampled plan, trusted-event path/no readback, restore. NOT browser/GPU proof.');
})().catch(e=>{console.error(e);process.exit(1)});
