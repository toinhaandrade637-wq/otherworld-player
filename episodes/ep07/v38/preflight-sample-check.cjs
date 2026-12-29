global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



vm.runInThisContext(fs.readFileSync('src/preflight-sample-v40.js','utf8'),{filename:'preflight-sample-v40.js'});

setTimeout(()=>{
 const a=require('node:assert/strict'),Q=window.Q,T=THREE;
 Q.game.seek(0,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.ship.updateMatrixWorld(true);
 const keys=Array.from({length:6},(_,i)=>Q.ship.getObjectByName('ship.key_'+(i+1))),before=keys.map(k=>({uuid:k.uuid,parent:k.parent.uuid,pos:k.position.toArray(),vis:k.visible})),gameBefore=JSON.stringify(Q.game.currentState());
 const rail=EP07V61CanonicalHost.rail,routeBefore=JSON.stringify(rail.state.route),housingBefore=rail.housing.visible;
 const p=EP07PreflightSample.create(T,{shipObj:Q.shipObj,centralTransfer:Q.centralTransfer});a.ok(p.ok,p.reason);
 let frames=0,uuid=p.demo.uuid,phases=new Set(),maxStep=0,lastPos=null,gaps=0;
 for(let i=0;i<=90;i++){const t=i/30,s=p.sample(t);a.ok(s&&s.usesDemoKey&&s.instructionOnly&&s.noFormalMutation&&s.visibleTrack);a.equal(s.physicalCertified,false);a.ok(s.gateHit);a.equal(s.demoUUID,uuid);phases.add(s.phase);frames++;
  for(let q of s.routeGaps)gaps=Math.max(gaps,...q);
  if(t>=.72){let v=p.group.getWorldPosition(new T.Vector3());if(lastPos)maxStep=Math.max(maxStep,v.distanceTo(lastPos));lastPos=v;}
 }
 a.ok(p.status().complete&&p.status().showsWrongReturn);a.equal(JSON.stringify(Q.game.currentState()),gameBefore);
 // Backward scrub restores native sample key to route start, not to a new UUID.
 const replay=p.sample(1.0);a.equal(replay.demoUUID,uuid);a.equal(replay.showsWrongReturn,false);
 p.sample(3);p.dispose();
 a.equal(Q.ship.getObjectByName('ship.key_demo'),undefined);a.equal(JSON.stringify(rail.state.route),routeBefore);a.equal(rail.housing.visible,housingBefore);
 a.deepEqual(keys.map(k=>({uuid:k.uuid,parent:k.parent.uuid,pos:k.position.toArray(),vis:k.visible})),before);
 console.log(JSON.stringify({frames,phases:[...phases],demoUUID:uuid,railContactMaxM:gaps,maxCarriageStepM:maxStep,gameUntouched:true,allSixNativeKeysUnchanged:true,reverseScrub:true,actualWrongReturn:true,scope:'actual model and three-second technical teaching preview; not validated player slit, not formal scoring'}));process.exit(0);
},250);
