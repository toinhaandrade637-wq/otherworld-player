/* CPU-only policy and dimensions, not actual browser GPU benchmark. */
const path=require('path'),T=require(path.join(__dirname,'src/three.min.js')),assert=require('assert'),fs=require('fs'),vm=require('vm');
global.window=global;vm.runInThisContext(fs.readFileSync(path.join(__dirname,'src/water.js'),'utf8'));
let rTarget=null,calls=0;
const R={domElement:{clientWidth:1120,clientHeight:720},getDrawingBufferSize:v=>v.set(728,468),getRenderTarget:()=>rTarget,setRenderTarget:x=>{rTarget=x},getViewport:v=>v.set(0,0,728,468),getScissor:v=>v.set(0,0,728,468),setViewport:()=>{},setScissor:()=>{},getScissorTest:()=>false,setScissorTest:()=>{},render:()=>{calls++},getContext:()=>({RENDERER:1,getExtension:()=>null,getParameter:()=> 'SwiftShader'}),capabilities:{isWebGL2:true},shadowMap:{autoUpdate:false}};
const S=new T.Scene(),ctx={THREE:T,renderer:R,scene:S,waterOptions:{reflection:false,reflectionScale:.65,maxReflection:960},fastReflectionPermitted:false,fastReflectionToken:'station1'};
const main=fs.readFileSync(path.join(__dirname,'src/main.js'),'utf8');
assert(main.includes('ctx.fastReflectionPermitted=!!(calmOutdoor&&ctx.sharpReflectionRequest)'));assert(!main.includes('performance.now()-lastInput>=3800'));
const water=buildWater(ctx);S.add(water.group);const c=new T.PerspectiveCamera(52,728/468,.08,2600);c.position.set(0,10,15);c.lookAt(0,0,20);c.updateMatrixWorld(true);
const has=()=>water.sea.material.uniforms.uHasReflection.value;
water.update(0,c,'upper');assert.equal(calls,0);assert.equal(has(),0);
ctx.fastReflectionPermitted=true;water.update(1,c,'upper');assert.equal(calls,1);assert.equal(has(),1);assert.equal(water.target.width,384);
water.update(2,c,'upper');assert.equal(calls,1);assert.equal(has(),1);
ctx.fastReflectionPermitted=false;water.update(3,c,'upper');assert.equal(calls,1);assert.equal(has(),0);
ctx.fastReflectionPermitted=true;water.update(4,c,'transit');assert.equal(calls,1);assert.equal(has(),0);
water.update(5,c,'section');assert.equal(calls,1);assert.equal(has(),0);
water.setCaptureMode(true);water.update(6,c,'upper');assert.equal(calls,2);assert.equal(has(),1);assert.equal(water.target.width,384);
water.dispose();console.log('PASS explicitly permitted stationary reflection; unchanged view no repeats; navigation/section/transit disable; initial/idle main gate requires sharp capture; 384 target.');
