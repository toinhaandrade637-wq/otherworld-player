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



// Near section camera, same S2->S3, inspect the exact visible meshes that
// separate camera from the ACTUAL cast head/chest while in the water.
const ray=new T.Raycaster(),camera=new T.PerspectiveCamera(55,1.6,.08,2600),result={frames:0,actors:0,points:0,visible:0,bothHidden:0,outside:0,hits:{},examples:[],maxCandidateMeshes:0},region=new T.Box3(V(2.5,-6,6.3),V(6.3,4.8,15.3));
let meshes=[],lastStage='',inv,oldShip;
function refreshCandidates(){ship.updateWorldMatrix(true,true);inv=ship.matrixWorld.clone().invert();meshes=[];ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||o.material?.depthWrite===false)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));if(bb.intersectsBox(region))meshes.push({o,bb});});result.maxCandidateMeshes=Math.max(result.maxCandidateMeshes,meshes.length);}
for(let i=6300;i<=10800;i++){
 const t=i/30,q=C.sample(t);assert(q?.ok,q?.blocked);
 if(q.stage!=='voyage-watergate'||!q.rows.some(r=>r.airborne))continue;
 C.apply(q);refreshCandidates();camera.position.copy(q.eye);camera.quaternion.copy(q.quaternion);camera.up.copy(q.up);camera.fov=q.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 result.frames++;
 for(const r of q.rows.filter(r=>r.airborne)){
  const g=Q.ppl.find(o=>o.name===r.id),n=Q.castFactory.native(g),chest=g.getObjectByName('chest');
  const pts=[n.head.getWorldPosition(V()),chest.getWorldPosition(V())];let one=false;result.actors++;
  for(const p of pts){const dist=p.distanceTo(q.eye),bb=new T.Box3().setFromPoints([ship.worldToLocal(q.eye.clone()),ship.worldToLocal(p.clone())]),dir=p.clone().sub(q.eye).normalize();
   ray.set(q.eye,dir);ray.near=.08;ray.far=dist-.08;const hit=ray.intersectObjects(meshes.filter(m=>m.bb.intersectsBox(bb)).map(m=>m.o),false)[0],ndc=p.clone().project(camera),inside=Math.abs(ndc.x)<=1&&Math.abs(ndc.y)<=1&&ndc.z>=-1&&ndc.z<=1;
   result.points++;if(inside&&!hit){result.visible++;one=true;}else{if(!inside)result.outside++;if(hit)result.hits[hit.object.name]=(result.hits[hit.object.name]||0)+1;if(result.examples.length<12)result.examples.push({t,id:r.id,part:p===pts[0]?'head':'chest',ndc:ndc.toArray(),hit:hit?.object.name??null});}
  }
  if(!one)result.bothHidden++;
 }
}
console.log('VISIBILITY',JSON.stringify(result));assert(result.actors>500);C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
