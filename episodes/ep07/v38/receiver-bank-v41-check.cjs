global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
const T=THREE,V=(...v)=>new T.Vector3(...v),report={routes:0,steps:0,failures:[]};for(const id of [1,2,3,4,5,6]){
 Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);const S=Q.st[id-1],ship=Q.ship;ship.updateWorldMatrix(true,true);
 for(const face of ['A','B']){const layer=face==='A'?'upper':'lower',h=face==='A'?1.25:-2.45,group=S[face].group,fromShip=p=>group.worldToLocal(ship.localToWorld(V(...p))),key=id+face;
  const A=fromShip([.05,h,23]),B=fromShip([.05,h,8.0]),bounds=[Math.min(A.x,B.x)-3,Math.max(A.x,B.x)+3,Math.min(A.z,B.z)-2,Math.max(A.z,B.z)+2],extras=[S.m[layer].bank,...S.m[layer].pieces,S.m.shipHardware,Q.getReceiving().group].filter(Boolean);if(Q.getShort().group.visible)extras.push(Q.getShort().group);
  const N=EP07IslandNav.create(T,group,{minHeight:group.worldToLocal(V(0,0,0)).y+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:extras,bounds});
  const start=N.spawn(A.x,A.z,A.y);
  if(!start.ok){report.failures.push({key,start});continue;}
  const points=[[.05,h,21.8],[.05,h,20.65],[.05,h,9.0],[.05,h,7.90],[1.96,h,7.90],[.05,h,7.90],[.05,h,20.65],[.05,h,23]];
  let ok=true;
  for(const p of points){const dest=fromShip(p);let j=0;for(;j<1000;j++){const q=N.position,dx=dest.x-q[0],dz=dest.z-q[2],dist=Math.hypot(dx,dz);if(dist<.015)break;const r=N.move(dx*Math.min(.055,dist)/dist,dz*Math.min(.055,dist)/dist);if(!r.ok){report.failures.push({key,p,q,why:r.blocked});ok=false;break;}report.steps++;}if(!ok||j>=1000){ok=false;break;}}
  if(ok)report.routes++;
  console.log(JSON.stringify({key,ok,steps:report.steps,failures:report.failures.filter(x=>x.key===key)}));
 }
}
console.log(JSON.stringify(report));process.exit(report.failures.length?1:0)
},10)
