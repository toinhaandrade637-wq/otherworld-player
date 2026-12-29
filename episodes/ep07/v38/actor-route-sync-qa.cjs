global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{
const assert=require('node:assert/strict'),T=THREE,R=EP07ActorRouteMotion,dat=EP07ActorRouteData,ship=Q.ship;
const id=['aye','zhou','cheng','ji','chen','lin'];const report={samples:0,physicalDoorSamples:0,routeErrorMax:0,minDoorClearance:100,minSoleNearFloor:100,maxSoleNearFloor:-100,minSolePenetration:0,maxStep:0,failures:[]};
Q.selectStation(2,true); // preload actual next station and previous startup station.
for(let [from,to] of [[157.98,159.05],[230.05,231.3]]){
 let last=new Map();for(let t=from;t<=to;t+=1/30){
  Q.game.seek(t,{replay:true});let s=Q.game.currentState();Q.syncWorld(s,t);ship.updateWorldMatrix(true,true);let u=t-180;
  for(let f of ['A','B']){
   const lo=f==='B',role='zhou',g=Q.ppl.find(g=>g.name===(lo?'mirror:':'orig:')+role),route=R.routeFromSamples(dat['sender-'+f+'-'+id.indexOf(role)]),p=R.approach(route,u,-20,48,1.4,0,0);
   let foot=ship.worldToLocal(g.getWorldPosition(new T.Vector3()));let err=foot.distanceTo(new T.Vector3(...p.position));report.routeErrorMax=Math.max(report.routeErrorMax,err);
   if(err>.035)report.failures.push({t,f,code:'actor_not_using_true_route',err,foot:foot.toArray(),goal:p.position});
   let panel=Q.darkboxes[lo?1:0].parts.cell.entryLeaf.getObjectByName('window_cell_door_panel');panel.geometry.computeBoundingBox();const bb=panel.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(ship.matrixWorld.clone().invert(),panel.matrixWorld));
   let clearance=Math.hypot(foot.x-T.MathUtils.clamp(foot.x,bb.min.x,bb.max.x),foot.z-T.MathUtils.clamp(foot.z,bb.min.z,bb.max.z));
   if(foot.z>3.69&&foot.z<4.26){report.physicalDoorSamples++;report.minDoorClearance=Math.min(report.minDoorClearance,clearance);if(clearance<.25)report.failures.push({t,f,code:'real_door_capsule_intersection',clearance});}
   const rig=Q.castFactory.native(g),sole=[];
   for(let limb of [rig.footL,rig.footR]){
    const b=new T.Box3().setFromObject(limb),sign=lo?-1:1;sole.push(Math.min(sign*b.min.y,sign*b.max.y)-foot.y*sign);}
   report.minSoleNearFloor=Math.min(report.minSoleNearFloor,...sole);
   report.maxSoleNearFloor=Math.max(report.maxSoleNearFloor,Math.min(...sole));
   report.minSolePenetration=Math.min(report.minSolePenetration,...sole);
   if(last.has(f))report.maxStep=Math.max(report.maxStep,foot.distanceTo(last.get(f)));last.set(f,foot.clone());report.samples++;
  }
 }
}
console.log(JSON.stringify({...report,failures:report.failures.slice(0,8),failureCount:report.failures.length}));process.exit(report.failures.length?1:0)
},10)
