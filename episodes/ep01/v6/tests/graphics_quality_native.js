'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const G=require('../src/graphics-quality.js');
const close=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function setup({deterministic=false,storage=null,dpr=1,w=800,h=450}={}){
  let vp={width:w,height:h},device=dpr,ratio=0,calls=[];
  const renderer={domElement:{width:0,height:0},getContext:()=>({getContextAttributes:()=>({antialias:true})}),getPixelRatio:()=>ratio,setPixelRatio:n=>{ratio=n;renderer.domElement.width=Math.floor(vp.width*n);renderer.domElement.height=Math.floor(vp.height*n);calls.push(n)}};
  const q=G.create({renderer,viewport:()=>vp,devicePixelRatio:()=>device,storage,deterministic});
  return {q,renderer,calls,viewport:(w,h)=>{vp={width:w,height:h}},dpr:n=>device=n};
}
const a=setup();
const {q}=a;
assert.equal(q.state().mode,'auto');
close(q.state().pixelRatio,1);
assert.deepEqual(q.group().items.map(x=>x.id),['ep01:quality:auto','ep01:quality:low','ep01:quality:standard','ep01:quality:high']);
assert.equal(q.group().items.filter(x=>x.active).length,1);
assert(q.set('low'));close(q.state().pixelRatio,.72);
assert.deepEqual(q.state().drawingBuffer,{width:576,height:324});assert.equal(q.state().antialias,true);
assert.equal(q.state().adaptive,false);
for(let i=0;i<40;i++){q.recordFrame(100);assert.equal(q.beforeFrame(true,100,100),false);}
close(q.state().pixelRatio,.72);
assert(q.set('standard'));close(q.state().pixelRatio,1);
assert(q.set('high'));close(q.state().pixelRatio,1.5);
assert.deepEqual(q.state().drawingBuffer,{width:1200,height:675});assert.equal(q.state().antialias,true);
assert.equal(q.state().mode,'high');
assert.equal(q.captureRatio(),1.5);
for(const bad of [null,undefined,'cpu','constructor','__proto__',{},99,'HIGH']){
  const n=a.calls.length,before=q.state();assert.equal(q.set(bad),false);assert.equal(a.calls.length,n);assert.deepEqual(q.state(),before);
}
assert(q.set('auto'));close(q.state().pixelRatio,1);
q.recordFrame(100);q.recordFrame(100);assert(q.beforeFrame(true,100,100));close(q.state().pixelRatio,.8);
const callsBefore=a.calls.length;assert(q.set('auto'));assert.equal(a.calls.length,callsBefore);
q.recordFrame(100);q.recordFrame(100);assert(q.beforeFrame(true,100,100));close(q.state().pixelRatio,.64);
q.recordFrame(100);q.recordFrame(100);assert(q.beforeFrame(true,100,100));close(q.state().pixelRatio,.6);
for(let i=0;i<12;i++)q.recordFrame(20);
assert(q.beforeFrame(true,20,20));close(q.state().pixelRatio,.672);
assert(q.beforeFrame(false,20,20));close(q.state().pixelRatio,1);
assert(q.set('low'));close(q.captureRatio(),1);
a.viewport(3840,2160);assert(q.resize());close(q.state().pixelRatio,Math.sqrt(1500000/(3840*2160)));
assert(q.set('standard'));close(q.state().pixelRatio,Math.sqrt(3300000/(3840*2160)));
assert(q.set('high'));close(q.state().pixelRatio,Math.sqrt(6000000/(3840*2160)));
a.viewport(800,450);a.dpr(2);assert(q.resize());close(q.state().pixelRatio,2);
assert(q.set('standard'));close(q.state().pixelRatio,1.25);
// Auto and evidence capture cannot accidentally request an unbounded 4K/HiDPI drawing buffer.
const budgets=[];
for(const [w,h,dpr] of [[800,450,1],[1280,720,1],[1920,1080,1],[1920,1080,2],[3840,2160,2],[7680,2160,2],[320,1600,2],[20000,1000,2]]){
  const x=setup({w,h,dpr}), before=x.q.state().targetPixelRatio;
  const old=Math.min(2,dpr), expected=Math.min(old,Math.sqrt(6000000/(w*h)),4096/Math.max(w,h));
  close(before,expected);close(x.q.captureRatio(),expected);
  assert(x.q.state().drawingBuffer.width*x.q.state().drawingBuffer.height<=6000000);
  assert(Math.max(x.q.state().drawingBuffer.width,x.q.state().drawingBuffer.height)<=4096);
  x.q.recordFrame(100);x.q.recordFrame(100);assert(x.q.beforeFrame(true,100,100));
  assert(x.q.state().pixelRatio<before);close(x.q.captureRatio(),expected);
  assert(x.q.beforeFrame(false,20,20));close(x.q.state().pixelRatio,expected);
  assert(x.q.set('high'));assert(x.q.captureRatio()<=Math.sqrt(6000000/(w*h))+1e-9);
  budgets.push({css:[w,h],dpr,oldPixels:w*h*old*old,autoBuffer:Math.floor(w*expected)*Math.floor(h*expected),autoRatio:expected});
}
const store=new Map([['another-scene:quality','high']]);
const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const b=setup({storage});b.q.set('high');
assert.equal(store.get(G.STORAGE_KEY),'high');
assert.equal(store.get('another-scene:quality'),'high');
const c=setup({storage});assert.equal(c.q.state().mode,'high');
const d=setup({storage,deterministic:true});
assert.equal(d.q.state().mode,'auto');
for(let i=0;i<20;i++){d.q.recordFrame(100);assert.equal(d.q.beforeFrame(true,100,100),false);}
close(d.q.state().pixelRatio,1);d.q.set('low');close(d.q.state().pixelRatio,.72);
assert.equal(store.get(G.STORAGE_KEY),'high');
const e=setup({storage:{getItem(){throw Error('blocked')},setItem(){throw Error('quota')}}});
assert.equal(e.q.state().mode,'auto');assert(e.q.set('high'));close(e.q.state().pixelRatio,1.5);
// The studio's actual invoke function can be evaluated with gameplay functions
// deliberately trapped. Every quality command (valid or invalid) returns before
// touching walk/door/live/story/route/game actions, even during active live mode.
const main=fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8');
const from=main.indexOf('  function invoke(id, value) {'),to=main.indexOf('  function captureFullQuality()',from);
assert.ok(from>0&&to>from);
const setCalls=[];
const context={setGraphicsQuality:v=>{setCalls.push(v);return typeof v==='string'&&Object.prototype.hasOwnProperty.call(G.MODES,v)},liveMode:true,
  walkCommand:()=>{throw Error('walk touched')},doorCommand:()=>{throw Error('door touched')},liveCommand:()=>{throw Error('live touched')},storyMode:true,storyPlaying:true,
  clearScout:()=>{throw Error('route touched')},refreshUI:()=>{throw Error('game touched')},game:new Proxy({},{get(){throw Error('game touched')}})};
vm.createContext(context);vm.runInContext(main.slice(from,to),context);
for(const mode of Object.keys(G.MODES))assert.equal(context.invoke('ep01:quality:'+mode),true);
assert.equal(context.invoke('ep01:quality','standard'),true);
assert.equal(context.invoke('ep01:quality:invalid'),false);
assert.equal(context.invoke('ep07:quality:high'),false);
assert.equal(context.storyMode,true);assert.equal(context.storyPlaying,true);assert.equal(context.liveMode,true);
assert.deepEqual(setCalls,['auto','low','standard','high','standard','invalid']);
// Capture restores the actual screen ratio even when encoding throws.
// The R27 bootstrap yields before publishing the API; isolate the capture
// helper itself, not the immediately following asynchronous bootstrap step.
const captureEnd=main.indexOf("  await bootStage('controls'",to);
const captureSource=main.slice(to,captureEnd>to?captureEnd:main.indexOf('  window.EP01 =',to));
let ratio=.72;
const cc={photo:{draw(){assert.equal(ratio,1)}},renderer:{getPixelRatio:()=>ratio,setPixelRatio:n=>ratio=n,render:()=>{},domElement:{toDataURL:()=>{throw Error('capture unavailable')}}},graphicsQuality:{captureRatio:()=>1},updateNativeContact:()=>{},scene:{},camera:{},dirty:false};
vm.createContext(cc);vm.runInContext(captureSource,cc);
assert.throws(()=>cc.captureFullQuality(),/capture unavailable/);close(ratio,.72);assert.equal(cc.dirty,true);
console.log(JSON.stringify({status:'PASS_NATIVE_CONTROLLER_AND_INVOKE_GUARDS',viewport:'800x450 CSS @ DPR1',ratios:{auto:1,low:.72,standard:1,high:1.5},budgets,notes:'No WebGL browser, memory use, or portal header asserted by this native controller test.'},null,2));
