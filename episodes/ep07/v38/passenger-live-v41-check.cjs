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
const T=THREE,V=(...v)=>new T.Vector3(...v),report={routes:0,steps:0,seamErrors:[],failures:[],maxSeam:0};
const stIds=process.argv.slice(2).map(Number);const ids=stIds.length?stIds:[1,2,3,4,5,6];
for(const id of ids){Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);const S=Q.st[id-1],ship=Q.ship;
for(const face of ['A','B']) {
const key=id+face,layer=face==='B'?'lower':'upper',h=face==='B'?-2.45:1.25,lane=S.m.passenger[layer],group=S[face].group;
const options={darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort(),passenger:S.m.passenger,passengerFrame:S.mg};
const F=EP07FreeShipNav.create(T,Q.shipObj,face,options),I=EP07IslandNav,fromShip=p=>group.worldToLocal(ship.localToWorld(V(...p))),fromLane=p=>ship.worldToLocal(lane.group.localToWorld(V(...p)));
let a=fromLane([0,0,6.7]),b=fromLane([0,0,20.65+lane.extra]),c=fromLane([0,0,23.0+lane.extra]); const A=fromShip(a.toArray()),B=fromShip(b.toArray()),C=fromShip(c.toArray());
const seaY=group.worldToLocal(V(0,0,0)).y,bounds=[Math.min(A.x,C.x)-4,Math.max(A.x,C.x)+4,Math.min(A.z,C.z)-2,Math.max(A.z,C.z)+3];
const I0=I.create(T,group,{minHeight:seaY+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:[lane.group, S.m[layer].bank, Q.ship],bounds});
function move(nav,dest,label){let p=nav.position;for(let j=0;j<2000;j++){p=nav.position;const dx=dest[0]-p[0],dz=dest[2]-p[2],dist=Math.hypot(dx,dz);if(dist<.014)return true;let q=nav.move(dx*Math.min(.06,dist)/dist,dz*Math.min(.06,dist)/dist);if(!q.ok){report.failures.push({key,label,dest,p,blocked:q.blocked});return false;}report.steps++;}report.failures.push({key,label,code:'stuck'});return false;}
const room=Q.shipObj.anchors[face==='B'?'candidatePathLower':'candidatePathUpper'][4];let ok=F.spawn(room[0][0],room[0][2]).ok;
for(const p of [...room.slice(1,4),[3.75,h,2.25],[3.75,h,5.48],[3.85,h,6.53],a.toArray(),b.toArray()])if(ok)ok=move(F,p,'ship-out');
if(!ok){report.failures.push({key,code:'ship_out_failed'});continue;}
const foot=F.worldPose().position,local=group.worldToLocal(foot.clone()),legal=I0.legal(local.x,local.y,local.z,true);
if(!legal.ok||!I0.spawn(local.x,local.z,legal?.position?.[1]??local.y).ok){report.failures.push({key,code:'shore_entry',local:local.toArray(),legal});continue;}
report.maxSeam=Math.max(report.maxSeam,I0.worldPose().position.distanceTo(foot));
if(!move(I0,C.toArray(),'shore-working-bank'))continue;
if(!move(I0,A.toArray(),'shore-return'))continue;
const f2=I0.worldPose().position,F2=EP07FreeShipNav.create(T,Q.shipObj,face,options);if(!F2.spawnAtWorld(f2).ok){report.failures.push({key,code:'ship_return_seam',position:f2.toArray()});continue;}
report.maxSeam=Math.max(report.maxSeam,F2.worldPose().position.distanceTo(f2));
for(const p of [[3.85,h,6.53],[3.75,h,5.48],[3.75,h,2.25],...room.slice(0,4).reverse()])if(ok)ok=move(F2,p,'ship-return');
if(ok)report.routes++;
console.log(JSON.stringify({key,ok,steps:report.steps,maxSeam:report.maxSeam,failures:report.failures.filter(f=>f.key===key)}));
}
}
console.log(JSON.stringify(report));process.exit(report.failures.length?1:0);
},10)
