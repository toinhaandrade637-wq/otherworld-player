// From episodes/ep07/v38. Mock DOM, real Three geometry, live routes and reduced canvas rasterizer.
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({putImageData:(image)=>{global.pixels=image.data},measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>['isContextLost','drawingBufferWidth','drawingBufferHeight','getExtension'].includes(k)?undefined:o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1&quality=cpu',protocol:'http:',origin:'https://local.invalid'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
global.LOG=(p)=>console.log("mark",p,Math.round(performance.now()), Math.round(process.memoryUsage().heapUsed/1e6));global.parent=global;global.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),0);
require('./worker48.cjs')();
if(process.env.NO_WORKER)delete global.Worker;

global.document.hidden=false;
global.requestAnimationFrame=(fn)=>fn.name==='frame'?1:setTimeout(()=>fn(performance.now()),1);
global.requestIdleCallback=()=>0;
let ticks=0,maxgap=0,prev=performance.now();setInterval(()=>{const now=performance.now();maxgap=Math.max(maxgap,now-prev);prev=now;ticks++},16);
global.fail=(msg)=>{console.error(msg);process.exit(1)};
let probeCount=0;
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');

vm.runInThisContext(code,{filename:name})
if(name==='ship.js'){
 const make=EP07HullProbe48;
 global.EP07HullProbe48=(T,root,recursive)=>{
  const fast=make(T,root,recursive);
  return ray=>{
   const hit=fast(ray),reference=ray.intersectObject(root,recursive)[0];
   assert.ok(reference&&hit);
   assert.equal(hit.object,reference.object);
   assert.equal(hit.faceIndex,reference.faceIndex);
   assert.ok(hit.point.distanceTo(reference.point)<1e-9);
   probeCount++;
   return hit;
  };
 };
}
}
const assert=require('node:assert/strict');
let poll=setInterval(async()=>{
 if(!global.ep07?.studio48){if(global.EP07BootStatus?.error||performance.now()>95000)fail(global.EP07BootStatus);return}
 clearInterval(poll);try{
 const A=ep07.studio48,P=ep07.track38,R=ep07.renderer;
 console.log('ready',Math.round(performance.now()),'maxgap',maxgap,'ticks',ticks,ep07.getBootStatus(),A.stats());
 assert.ok(ep07.ready&&window.EP07BootStatus.firstPresented);
 assert.ok(R.info.render.calls>0&&R.info.render.triangles>0);
 assert.equal(pixels.length,R.domElement.width*R.domElement.height*4);
 assert.deepEqual(A.stats().loaded,[1]);assert.equal(A.stats().failed,0);
 assert.equal(A.sleep(),true);assert.equal(A.wake(),true);console.log('wake',A.stats());
 assert.ok(P.list().length>=95);
 assert.equal(probeCount,4*19*5+4*7*7);console.log('PASS hull probes',probeCount);
 require('./cabin51.cjs')(ep07,THREE);
 const start=new Uint8ClampedArray(pixels);
 const render=R.render;
 let hiddenDraws=0;
 R.render=function(scene,...args){
  if(scene===ep07.scene&&!A.stats().figures){
   hiddenDraws++;
   scene.traverseVisible(o=>{
    assert.ok(!o.userData?.characterId&&!/^(orig|mirror):/.test(o.name)&&
     !o.userData?.castSource&&o.name!=='finite transparent film-free memory on physical pane',
     'visible performer '+o.name);
   });
  }
  return render.call(this,scene,...args)
 };

 assert.ok(start.some(x=>x>0));
 assert.equal(await A.prepare(2,()=>false),false);
 assert.deepEqual(A.stats().loaded,[1]);
 const page=fs.readFileSync('../../../index.html','utf8');
 const all=P.list();
 const core=page.slice(page.indexOf('const core=pathFilter?[]:'),page.indexOf('if(core.length)'));
 const menu=vm.runInNewContext('const pathFilter="",selected=paths;'+core+';core',{paths:all},{timeout:500});
 assert.deepEqual(Array.from(menu,([p])=>p.voyageKind||p.shot),['opening','keycustody','complete','white']);
 assert.equal(new Set(menu.map(([p])=>p.id)).size,4);
 for(const [p] of menu)console.log('STUDIO',p.id,p.title);
 if(process.env.SWEEP){
  // Match the deferred script path in browsers. No additional files are loaded
  // until a voyage is requested. A missing file must fail the sample.
  global.document.head={appendChild(sc){
   const file=sc.src.split('?')[0];
   assert.match(file,/^src\/voyage-[a-z0-9-]+\.js$/);
   setImmediate(()=>{
    try{vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});sc.onload()}
    catch(e){console.error(e);sc.onerror()}
   });
  }};
  const errors=[];ep07.setCharactersVisible(false);
  for(const p of all){
   try{
    assert.ok(await A.prepareRoute(p.id,()=>true));
    assert.ok(P.start(p.id),'start');
    const until=performance.now()+12000;
    while(P.state()?.voyageLoading&&performance.now()<until)await new Promise(r=>setTimeout(r,10));
    assert.ok(!P.state()?.voyageLoading,'loading timeout');
    assert.ok(!P.state()?.trackError,P.state()?.trackError);
    const t=P.state().duration*.48;
    assert.ok(Number.isFinite(t));
    P.seek(t);ep07.draw();
    if(p.id===80){
     const demo=ep07.ship.getObjectByName('ship.key_demo');
     assert.ok(demo?.userData.instructionOnly,'teaching key did not enter active rail');
     const keys=Array.from({length:6},(_,i)=>ep07.ship.getObjectByName('ship.key_'+(i+1)));
     assert.ok(keys.every(k=>k&&k!==demo));
    }
    const state=P.state();assert.equal(A.stats().figures,false);
    assert.equal(state.id,p.id);assert.ok(!state.trackError,state.trackError||'error');
    assert.ok(Math.abs(state.t-t)<.01,'time '+state.t+' / '+t);
    assert.ok(ep07.cam.position.toArray().every(Number.isFinite));
    assert.ok(R.info.render.calls&&R.info.render.triangles);
    console.log('DRAW',p.id,p.shot,p.title,state.t.toFixed(1),R.info.render.triangles);
   }catch(error){console.error('FAIL',p.id,p.title,error.stack);errors.push(p.id)}
   finally{P.stop()}
  }
  console.log('SAMPLED',all.length,'MISSED',errors);assert.deepEqual(errors,[]);
 }
 for(const id of [1,2,3,4,5,6]){
  const p=P.list().find(row=>row.station===id&&row.shot==='receive');
  if(!p)throw Error('missing route '+id);
  let t=performance.now();if(id!==1)assert.ok(await A.prepareRoute(p.id,()=>true));
  const first=performance.now()-t;
  t=performance.now();assert.ok(await A.prepareRoute(p.id,()=>true));const again=performance.now()-t;
  signature(ep07.st[id-1],id);
  assert.ok(P.start(p.id));assert.equal(A.sleep(),false);
  P.seek(2);ep07.draw();
  assert.notDeepEqual(pixels,start);
  const at=P.state().t,before=JSON.stringify(ep07.getState());
  ep07.setCharactersVisible(false);ep07.draw();const empty=new Uint8ClampedArray(pixels);
  ep07.setCharactersVisible(true);ep07.draw();assert.notDeepEqual(pixels,empty);
  ep07.setCharactersVisible(false);ep07.draw();assert.ok(Buffer.from(pixels).equals(Buffer.from(empty)),'lost pure frame '+id);
  assert.equal(JSON.stringify(ep07.getState()),before);assert.equal(P.state().t,at);
  assert.ok(hiddenDraws>=2*id);
  console.log('CAST',id,'restored',hiddenDraws);


  assert.ok(R.info.render.calls>0&&R.info.render.triangles>0);
  console.log('route',id,p.id,p.title,'build',Math.round(first),'revisit',again.toFixed(2),'calls',R.info.render.calls,'stats',JSON.stringify(A.stats()));
  P.stop();
 }
 assert.deepEqual(A.stats().loaded,[1,2,3,4,5,6]);assert.equal(A.stats().failed,0);
 console.log('PASS',P.list().length,'tracks',A.stats());process.exit(0)
 }catch(e){fail(e)}
},125)
function signature(s,id){
 const crypto=require('node:crypto');
 for(const [g,o,face] of [[s.up,s.A,'A'],[s.dn,s.B,'B']]){
  const h=crypto.createHash('sha256'),t=crypto.createHash('sha256');let n=0,points=0,hits=0;
  const add=a=>{if(a?.buffer)h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))};
  g.updateWorldMatrix(true,true);
  g.traverse(o=>{if(!o.isMesh)return;n++;add(new Float64Array(o.matrixWorld.elements));add(o.instanceMatrix?.array);
   for(let k of Object.keys(o.geometry.attributes).sort())add(o.geometry.attributes[k].array);
   add(o.geometry.index?.array);points+=o.geometry.attributes.position?.count||0});
  for(let x=-30;x<=30;x+=.75)for(let z=19;z<=120;z+=.75){
   const y=o.surfaceHeight(x,z);if(Number.isFinite(y))hits++; t.update(String(y)+'|');
  }
  console.log('HASH',id,face,n,points,h.digest('hex'),hits,t.digest('hex'))
 }
}
