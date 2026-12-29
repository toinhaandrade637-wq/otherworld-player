process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,getShort:()=>shipReceiverTongue61,loadStation,centralTransfer,camKey:()=>camKey,crewWindow61,getShort:()=>shipReceiverTongue61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



setTimeout(()=>{try{
for(const f of ['voyage-interval-v42','voyage-white-route-data-v42','voyage-white-v42','voyage-dock-route-data-v42','voyage-series-v42'])vm.runInThisContext(fs.readFileSync('src/'+f+'.js','utf8'),{filename:f});
const T=THREE,V=(...p)=>new T.Vector3(...p),assert=require('node:assert/strict'),ship=Q.shipObj.group;
Q.selectStation(1,true);Q.game.seek(0,{replay:true});Q.syncWorld(Q.game.currentState(),0);
const opening=EP07OpeningSequence.create(T,{station:Q.st[0],shipObj:Q.shipObj,actors:Q.ppl,castFactory:Q.castFactory,centralTransfer:Q.centralTransfer,setSampleHardware(on,u=-7,cell=1){Q.crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of Q.darkboxes)d.parts.cell.setCellEntry(on?cell:1);}});
assert(opening.ok,opening.reason);opening.start();const ready=opening.sample(opening.duration);opening.applyActors(ready,true);const actual=opening.state().t0Roster;assert(actual?.length===12);opening.dispose();
const before=JSON.stringify(Q.game.currentState());let dockWas=-1,hardwareErrors=[],renderFrames=0;
const hw=(h,q)=>{
 const st=Q.st[h.station-1];if(h.dock){if(!st.loaded)Q.loadStation(h.station);const u=h.local,dp=Math.max(0,Math.min(1,u/3.8,(30-u)/3.5));st.m.passenger.setAuthorized(false);st.m.update({variant:'v3',station:h.station,activeStation:h.station,docked:true,dockProgress:dp,visit:h.visit,elapsed:h.elapsed,route:'lower',active:true},h.elapsed);Q.crewWindow61({elapsed:h.elapsed,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',h.station,u);dockWas=h.station;}
 else{if(dockWas>0){const S=Q.st[dockWas-1];S.m.update({variant:'v3',station:dockWas,activeStation:dockWas,docked:false,dockProgress:0,visit:1,elapsed:h.elapsed,route:'lower',active:false},h.elapsed);dockWas=-1;}
  Q.crewWindow61({elapsed:-15+2*h.wing,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',0,30);if(!h.watergateOwnsDoor)Q.shipObj.animation.setPassengerGateProgress(h.door);}
 for(const d of Q.darkboxes)d.parts.cell.setCellEntry(h.cell);renderFrames++;
};
const opts={shipObj:Q.shipObj,whiteObj:Q.whiteObj,actors:Q.ppl,castFactory:Q.castFactory,poseAt:t=>Q.shipPos({elapsed:t,variant:'v3'}),hardware:hw,whiteTick:t=>Q.whiteBoarding.tick(t,{solved:true,sourceSelected:true}),whiteConnected:()=>Q.whiteBoarding.connected,whiteGrips:()=>Q.whiteBoarding.grips,startRows:actual};
assert(!EP07VoyageSeriesV42.create(T,{...opts,startRows:actual.map((r,i)=>i?r:{...r,local:[0,1,0]})}).ok);
const C=EP07VoyageSeriesV42.create(T,opts);assert(C.ok,C.reason);C.start();




// Conservative screen bounds for every visible mesh of both actual actors.
// We project per-mesh local AABB corners (not a guessed humanoid capsule)
// at 55 degrees and use exact perspective scaling for alternative FOVs.
// This does not assert the resulting renders have been observed.
const camera=new T.PerspectiveCamera(55,1.6,.08,2600),fovs=[55,60,64,65,66,68,70,72,74,76],counts=Object.fromEntries(fovs.map(f=>[f,{actorInside:0,pairInside:0}])),res={frames:0,actorFrames:0,meshBounds:0,maxX:0,maxY:0,largest:[]},cache=new WeakSet(),k=Math.tan(55*Math.PI/360),scale=f=>k/Math.tan(f*Math.PI/360);
for(let i=0;i<=49500;i++){
 const t=i/30,q=C.sample(t);assert(q?.ok,q?.blocked);
 if(q.stage!=='voyage-watergate'||!q.rows.some(r=>r.airborne))continue;
 C.apply(q);camera.position.copy(q.eye);camera.quaternion.copy(q.quaternion);camera.up.copy(q.up);camera.fov=55;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);res.frames++;
 let pairMax=0;
 for(const r of q.rows.filter(r=>r.airborne)){
  const g=Q.ppl.find(o=>o.name===r.id);g.updateWorldMatrix(true,true);let frameX=0,frameY=0;res.actorFrames++;
  g.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;const G=o.geometry;
   if(!cache.has(G)||/articulated|dynamic/.test(o.name)||!G.boundingBox){G.computeBoundingBox();cache.add(G);}
   const B=G.boundingBox;if(!B)return;res.meshBounds++;
   for(const x of [B.min.x,B.max.x])for(const y of [B.min.y,B.max.y])for(const z of [B.min.z,B.max.z]){
    const ndc=o.localToWorld(V(x,y,z)).project(camera);if(ndc.z< -1||ndc.z>1)continue;frameX=Math.max(frameX,Math.abs(ndc.x));frameY=Math.max(frameY,Math.abs(ndc.y));
   }
  });
  const m=Math.max(frameX,frameY);pairMax=Math.max(pairMax,m);res.maxX=Math.max(res.maxX,frameX);res.maxY=Math.max(res.maxY,frameY);if(m>1){res.largest.push({t,id:r.id,frameX,frameY});}for(const f of fovs)if(m*scale(f)<=1)counts[f].actorInside++;
 }
 for(const f of fovs)if(pairMax*scale(f)<=1)counts[f].pairInside++;
}
res.largest=res.largest.sort((a,b)=>Math.max(b.frameX,b.frameY)-Math.max(a.frameX,a.frameY)).slice(0,10);res.exactMinFov=T.MathUtils.radToDeg(2*Math.atan(k*Math.max(res.maxX,res.maxY)));res.margin5PercentFov=T.MathUtils.radToDeg(2*Math.atan(k*Math.max(res.maxX,res.maxY)/.95));res.margin10PercentFov=T.MathUtils.radToDeg(2*Math.atan(k*Math.max(res.maxX,res.maxY)/.90));console.log('FOV',JSON.stringify({...res,counts}));C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
