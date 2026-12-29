process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh,tick38,pose38,run:()=>run38,markers:()=>trackGuideMarkers44(run38),custody:()=>keyCustody38};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}




setTimeout(()=>{
 const assert=require('node:assert/strict'),P=ep07.track38,p=P.list().find(x=>x.shot==='keycustody'),key=Q.ship.getObjectByName('ship.key_2'),uuid=key.uuid;
 assert.ok(P.start(p.id));P.speed(2);const seen=[];
 for(let n=0;n<80&&P.state().playing;n++){
  Q.tick38(.12);Q.syncWorld(Q.game.currentState(),0);Q.pose38();
  const r=Q.run(),x=ep07.keyCustodyStatus();
  assert.ok(!r.error,x.blocked||r.error);assert.equal(x.keyUUID,uuid);
  if(r.guideHold){seen.push({t:r.t,phase:x.phase,owner:x.nativeOwner,label:r.guideHold.label});let t=r.t;Q.tick38(.12);assert.equal(r.t,t);
   // This is CPU controller verification, not a GPU/presentation claim.
   r.guideHold.phase='shown';r.guideHold.until=0;}
 }
 assert.equal(seen.length,Q.markers().length);seen.forEach((x,i)=>assert.ok(Math.abs(x.t-Q.markers()[i].t)<1e-8));
 assert.equal(ep07.keyCustodyStatus().phase,'received');assert.equal(P.state().playing,false);console.log('NATIVE ACTUAL MARKERS',JSON.stringify(seen,null,2));P.stop();
 assert.ok(P.start(p.id));const x=Q.custody(),old=x.sample;
 x.sample=function(t,opts){if(t>=.20)return {phase:'blocked',elapsed:t,blocked:'injected custody fault for controller test'};return old(t,opts);};
 P.speed(2);Q.tick38(.12);Q.syncWorld(Q.game.currentState(),0);let r=Q.run();assert.equal(r.playing,false);assert.ok(r.error?.includes('injected'));const t=r.t;Q.tick38(.12);assert.equal(r.t,t);console.log('FAULT INJECTION PASS',t,r.error);process.exit(0)
},500);
