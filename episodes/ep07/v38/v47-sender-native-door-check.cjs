process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,getShort:()=>shipReceiverTongue61,loadStation,centralTransfer,recipientGrips41,camKey:()=>camKey,crewWindow61,getShort:()=>shipReceiverTongue61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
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



if(!globalThis.EP07KeyLimbV40)vm.runInThisContext(fs.readFileSync('src/key-custody-limb-v40.js','utf8'));
const report={poseFrames:0,nearDoorFrames:0,capsuleMin:Infinity,doorClosedAttempts:0,exactBodyTests:0,bodyHits:[],senderEndpoints:[],doorHits:[],maxEndpointError:0};
const rooms=Q.darkboxes,cellMesh=rooms.map(d=>{const a=[];d.parts.cell.room.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&/window_cell_(?:opaque_shoulder_partition|entry_return_baffle|door_panel)/.test(o.name))a.push(o);});return a;});
const localBox=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld));};
const boxRegion=new T.Box3(V(-3.85,-4.8,3.45),V(-1.05,3.65,4.48));
for(let i=0;i<=49500;i++){const t=i/30,q=C.sample(t);assert(q?.ok,q?.blocked);report.poseFrames++;
 if(t%180===0){for(const r of q.rows.filter(x=>x.stationRole==='sender')){const room=rooms[r.face==='lower'?1:0],local=room.group.worldToLocal(r.foot.clone()),err=local.distanceTo(V(0,0,.67));report.maxEndpointError=Math.max(report.maxEndpointError,err);report.senderEndpoints.push({t,id:r.id,face:r.face,local:local.toArray(),err});}}
 const near=q.rows.filter(r=>r.frame!=='white'&&r.local[0]>=-3.85&&r.local[0]<=-1.05&&r.local[2]>=3.48&&r.local[2]<=4.48);
 if(!near.length)continue;
 for(const d of rooms)d.parts.cell.setCellEntry(q.hardware?.cell??1);ship.updateWorldMatrix(true,true);
 const parties=cellMesh.map(parts=>parts.map(o=>({o,b:localBox(o)})));
 for(const r of near){const fi=r.face==='lower'?1:0,door=parties[fi].find(x=>x.o.name==='window_cell_door_panel'),p=V(...r.local);
  report.nearDoorFrames++;const box=door.b,dist=Math.hypot(p.x-T.MathUtils.clamp(p.x,box.min.x,box.max.x),p.z-T.MathUtils.clamp(p.z,box.min.z,box.max.z));
  report.capsuleMin=Math.min(report.capsuleMin,dist);
  if((q.hardware?.cell??1)<.001)report.doorClosedAttempts++;
  if(dist<.244)report.doorHits.push({t,id:r.id,stage:q.stage,cell:q.hardware?.cell,dist,p:p.toArray()});
  const rig=Q.ppl.find(g=>g.name===r.id);if(r.quaternion){Q.castFactory.update(rig,{position:r.foot,layer:r.face,yaw:0,kind:r.kind,time:r.gaitTime??q.t,amount:r.amount??1,visible:true,force:r.airborne});rig.quaternion.copy(r.quaternion);rig.updateWorldMatrix(true,true);}
  else Q.castFactory.update(rig,{position:r.foot,yaw:ship.rotation.y+r.yaw,layer:r.face,kind:r.kind,time:r.gaitTime,amount:r.amount,visible:true,motionPosition:p,motionFrame:ship.uuid});
  const parts=[];rig.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;const b=localBox(o);if(!parties[fi].some(x=>x.b.intersectsBox(b)))return;parts.push(o);});
  if(parts.length){const audit=EP07KeyLimbV40.create(T,{root:ship,meshes:cellMesh[fi],clip:boxRegion,step:.08});for(const o of parts){report.exactBodyTests++;const h=audit.test(o);if(h.hits.length&&report.bodyHits.length<80)report.bodyHits.push({t,id:r.id,kind:r.kind,part:o.name,hits:h.hits});}}
 }
}
console.log('SENDER',JSON.stringify(report));assert(report.senderEndpoints.length===16&&report.maxEndpointError<1e-6);assert(report.doorHits.length===0);C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
