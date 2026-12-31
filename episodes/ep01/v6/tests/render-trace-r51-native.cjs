'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.EP01_ROOT||path.resolve(__dirname,'..');
const T=require(path.join(root,'src/three.min.js')),D=require(path.join(root,'src/render-diagnostic.js'));
// A deterministic driver fixture tests the diagnostics plumbing only.
// Pixel values below are injected fixtures, not actual GPU evidence.
const calls=[],listeners={},errors=[];
let target=null,face=2,mip=3,lost=false;
const gl={NO_ERROR:0,RGBA:6408,RGB:6407,UNSIGNED_BYTE:5121,FLOAT:5126,HALF_FLOAT:5131,FRAMEBUFFER:36160,
 FRAMEBUFFER_BINDING:36006,FRAMEBUFFER_COMPLETE:36053,IMPLEMENTATION_COLOR_READ_FORMAT:35739,IMPLEMENTATION_COLOR_READ_TYPE:35738,
 isContextLost:()=>lost, getError:()=>errors.shift()||0, checkFramebufferStatus:()=>36053,
 getParameter(p){return p===36006?(target||null):p===35739?6408:target?5131:5121;},
 readPixels(x,y,w,h,fmt,type,data){calls.push({x,y,w,h,fmt,type});for(let i=0;i<data.length;i+=4){const v=type===5131?0x3c00:128;data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=v;}}
};
const renderer={getContext:()=>gl,getRenderTarget:()=>target,getActiveCubeFace:()=>face,getActiveMipmapLevel:()=>mip,setRenderTarget:(t,f=0,m=0)=>{target=t;face=f;mip=m;},
 capabilities:{isWebGL2:true,maxTextures:16,maxTextureSize:8192},domElement:{width:80,height:60,addEventListener:(n,fn)=>{listeners[n]=fn;}},
 info:{memory:{geometries:24,textures:17},programs:[]},toneMappingExposure:.96,shadowMap:{enabled:true,autoUpdate:true}};
const off=D.telemetry({renderer:{getContext:()=>{throw Error('disabled queried GL');}},enabled:false});
assert.equal(off.enabled,false);assert.equal(off.mark,undefined);assert.equal(off.begin,undefined);assert.equal(Object.keys(listeners).length,0);
const trace=D.telemetry({renderer,enabled:true,now:()=>123});assert.equal(trace.enabled,true);
const env={width:768,height:1024};const pm=trace.sampleTarget('pmrem',env,[[1/6,.125],[.5,.125],[5/6,.125],[1/6,.375],[.5,.375],[5/6,.375]]);
assert.equal(target,null);assert.equal(face,2);assert.equal(mip,3);assert.equal(pm.finitePixels,6);assert.equal(pm.readback,'ok');
assert(pm.samples.every(x=>x.rgb.every(v=>v===1)));assert.deepEqual(pm.luminance,{min:1,median:1,max:1});assert.equal(calls.length,2);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1.5,.045,80),light=new T.HemisphereLight(0xffffff,0x333333,.27);scene.add(light);
assert(trace.begin(scene,camera,{depth:true},'baseline'));
target=env;trace.pixels('linear-hdr',768,1024);target=null;trace.pixels('lens-display',80,60);trace.finish();
let r=trace.report();assert.equal(r.frames.length,1);assert.equal(r.frames[0].passes.length,2);
assert.equal(r.frames[0].passes[0].kind,'float16');assert.equal(r.frames[0].passes[1].kind,'uint8');
assert.equal(r.frames[0].scene.lights[0].intensity,.27);
assert.equal(trace.begin(scene,camera,{depth:true},'baseline'),false);const n=calls.length;trace.pixels('ignored',80,60);assert.equal(calls.length,n);
trace.request('mode:direct');assert(trace.begin(scene,camera,{depth:true},'direct'));errors.push(1282);
trace.pixels('direct-display',80,60);trace.finish();r=trace.report();assert.equal(r.frames.length,2);assert.deepEqual(r.frames[1].passes[0].errors,[1282]);
listeners.webglcontextlost();lost=true;trace.request('lost');trace.begin(scene,camera,{depth:true},'baseline');trace.pixels('linear-hdr',768,1024);trace.finish();
assert.equal(trace.report().frames.at(-1).passes[0].readback,'context-lost');assert.equal(trace.report().contextEvents.at(-1).type,'contextlost');lost=false;
listeners.webglcontextrestored();assert.equal(trace.report().contextEvents.at(-1).type,'contextrestored');
console.log('PASS native diagnostic plumbing (mock framebuffer, no real GL/pixel claim): disabled no GL; exact target restoration; sparse half/byte samples; explicit frames only; driver flag and context events');
