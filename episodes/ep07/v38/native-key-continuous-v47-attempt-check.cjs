global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,loadStation,tableKeys,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



for(const f of ['actual-shuttle.js','key-custody-contact-v40.js','key-custody-sweep-v40.js','key-custody-limb-v40.js','key-custody-v40.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-ledger-v42.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-k2-transaction-v43.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/native-key-keeper-v44.js','utf8'));
setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),stationId=Number(process.argv[2]||1),sourceFace=process.argv[3]||'upper',route=process.argv[4]||'up',who=process.argv[5]||'original',visit=Number(process.argv[6]||1),mode=process.argv[7]||'normal',pair=EP07Game.PAIRS[stationId-1],dockOffset=(stationId-1)*180+(visit-1)*1080,sourceSign=sourceFace==='upper'?1:-1,sourceHand=sourceSign===1?'R':'L',holderHand=sourceSign===1?'L':'R',circuit=sourceSign===1?'original':'mirror',keyId='K'+stationId,actual=new EP07Game({auto:false,variant:'v3'});actual.advance(dockOffset+(mode==='late'?23:mode==='stored'?6.45:8));
 Q.selectStation(stationId,true);Q.syncWorld(actual.currentState(),0);const ship=Q.ship,room=Q.darkboxes[sourceSign===1?0:1],cast=Q.castFactory,sender=Q.ppl.find(o=>o.name==='orig:'+pair[0]),key=Q.tableKeys.find(k=>k.name==='ship.key_'+stationId),blade=key.getObjectByName('Key.unique_cut_alloy');
 let scene=ship;while(scene.parent)scene=scene.parent;
 const L=room.group.worldToLocal(room.anchors.keySlot.getWorldPosition(V())).add(V(0,.117,0)),W=p=>room.group.localToWorld(V(...p)),A=W([0,0,0]),foot=W([Number(process.env.SOURCE_X??(sourceSign===1?-.12:-.20)),0,Number(process.env.SOURCE_Z??.60)]),yaw=Math.atan2(A.x-W([0,0,.67]).x,A.z-W([0,0,.67]).z)+Number(process.env.SOURCE_YAW??(sourceSign===1?0:-.30)),Y=W([0,1,0]).sub(A).normalize(),Z=W([0,0,1]).sub(A).normalize(),X=Y.clone().cross(Z).normalize(),worldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),q=ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ);
 // Isolated real physical initial grasp. Not a claimed full-world key issuance.
 ship.attach(key);key.quaternion.copy(q);key.position.copy(ship.worldToLocal(room.group.localToWorld(L))).sub(key.getObjectByName('key.grip').position.clone().multiply(key.scale).applyQuaternion(q));key.visible=true;key.updateWorldMatrix(true,true);
 const native=cast.native(sender),R=EP07NativeGraspV41.plate(T,key,{theta:sourceSign*Math.PI/2}),sg=room.parts.handles[1].getObjectByName('physical_grip_knob_1'),H=EP07NativeGraspV41.cylinder(T,sg,sourceSign===1?{}:{sx:1,angle:0,rad:-.026,along:.068,curl:1.35});
 const opt={position:foot,yaw,layer:sourceFace,kind:'hold',hand:sourceHand,handTargetsWorld:{[sourceHand]:R.point,[holderHand]:H.point},time:188,force:true,visible:true};
 EP07NativeGraspV41.solve(T,cast,sender,opt,{[sourceHand]:R,[holderHand]:H});
 const ledger=EP07NativeKeyLedgerV42.create(T,{keys:Q.tableKeys,actors:Q.ppl,cast,Game:EP07Game,scene});assert(ledger.issue(keyId,sender.name,sourceHand),'native source fixture contact');
 const recipient=Q.ppl.find(o=>o.name===(who==='original'?'orig:'+pair[1]:'mirror:'+pair[1])),other=Q.ppl.find(o=>o.name===(who==='original'?'mirror:'+pair[1]:'orig:'+pair[1])),grips=EP07RecipientGripsV41.install(T,{ship:Q.shipObj,transfer:Q.centralTransfer});
 const face=route==='up'?'upper':'lower',otherFace=route==='up'?'lower':'upper',h=face==='upper'?1.25:-2.45,sgn=face==='upper'?1:-1;
 function atWindow(r,layer,circuit){const hw=grips.get(layer,circuit),a=ship.worldToLocal(hw.anchor.getWorldPosition(V())),base=layer==='upper'?1.258:-2.458,f=ship.localToWorld(V(a.x,base,a.z+.44)),fw=ship.localToWorld(V(a.x,base,a.z)),y=Math.atan2(fw.x-f.x,fw.z-f.z),p=EP07NativeGraspV41.cylinder(T,hw.knob,{angle:r.name==='orig:aye'?15:0});
  EP07NativeGraspV41.solve(T,cast,r,{position:f,yaw:y,layer,kind:'hold',hand:'L',handTargetsWorld:{L:p.point},force:true,visible:true,time:188},{L:p});return {hw,f,y};}
 const rf=atWindow(recipient,face,circuit),of=atWindow(other,otherFace,circuit==='original'?'mirror':'original');
 const byId=new Map([[sender.name,{face:sourceFace,rig:sender}],[recipient.name,{face,rig:recipient}],[other.name,{face:otherFace,rig:other}]]);
 const readActor=id=>{const r=byId.get(id);if(!r)return null;return{id,rigUUID:r.rig.uuid,face:r.face,position:r.rig.getWorldPosition(V()).toArray()};}
 // Actual native station support provider, no hand-authored booleans. Source
 // uses real ship colliders, receiver uses actual island bank/solid meshes.
 const free=EP07FreeShipNav.create(T,Q.shipObj,sourceSign===1?'A':'B',{darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort()});
 const bank={};for(let layer of ['upper','lower']){const S=Q.st[stationId-1],g=S[layer==='upper'?'A':'B'].group,local=layer==='upper'?1.25:-2.45,fromShip=p=>g.worldToLocal(ship.localToWorld(V(...p))),a=fromShip([.05,local,7]),b=fromShip([1.96,local,9]),bounds=[Math.min(a.x,b.x)-3,Math.max(a.x,b.x)+3,Math.min(a.z,b.z)-3,Math.max(a.z,b.z)+3],extra=[S.m[layer].bank,...S.m[layer].pieces,S.m.shipHardware,Q.getReceiving().group,Q.getShort().group].filter(Boolean);bank[layer]={g,nav:EP07IslandNav.create(T,g,{minHeight:g.worldToLocal(V(0,0,0)).y+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:extra,bounds})};}
 const sourceClip=new T.Box3(V(-3.75,sourceSign===1?1.275:-4.45,5.10),V(-1.45,sourceSign===1?3.35:-2.475,6.95)),sourceObs=[],sourceBody=[];
 ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let n=o;n;n=n.parent)if(n===key||n===sg||/shadow|director_only_independent_slides/.test(n.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(sourceClip))sourceObs.push(o);});
 sender.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!/shadow|sleeve|cuff|palm|fingers|arm/i.test(o.name)&&!(/arm|forearm/i.test(o.parent?.name)))sourceBody.push(o);});
 const bodyAudit=EP07KeyLimbV40.create(T,{root:ship,meshes:sourceObs,clip:sourceClip,step:.12});let bodyProof=null;
 function verifyBody(row,rig){const p=rig.getWorldPosition(V());if(rig===sender){const q=ship.worldToLocal(p.clone()),w=EP07Walk.vec(...p.toArray()),hit=free.nav.support(w,sourceFace,'ship',.25);if(!bodyProof){const hits=sourceBody.flatMap(o=>bodyAudit.test(o).hits);bodyProof={hits,foot:q.toArray(),support:!!hit,navObstruction:free.nav.obstructed(w,sourceFace)};console.log('SOURCE_BODY',JSON.stringify(bodyProof));}return !!hit&&!bodyProof.hits.length&&Math.abs(hit.p.y-q.y)<.035;}const b=bank[row.face],q=b.g.worldToLocal(p.clone()),r=b.nav.legal(q.x,q.y,q.z,true);return r.ok&&Math.abs(r.position[1]-q.y)<.035;}
 const bodyChecks=[...byId.keys()].map(id=>({id,supported:verifyBody(readActor(id),byId.get(id).rig)}));console.log('BODY',bodyChecks);assert(bodyChecks.every(x=>x.supported),'actual supported source and receiver body');
 let wall=0,prev=null,stats={frames:0,sweptSamples:0,maxStep:0,hits:[]},audit=null;
 function auditMotion({key,flow,previous,current,dt,stage}){stats.frames++;stats.maxStep=Math.max(stats.maxStep,previous.distanceTo(current));
   if(!audit){const clip=new T.Box3(V(-3.8,-5.0,4.8),V(1.3,3.55,8.9)),obs=[];for(const group of [ship,Q.st[stationId-1].mg,carriedKeeper?.group].filter(Boolean))group.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let n=o;n;n=n.parent)if(n===key||n===flow.shuttle.group||/contact|shadow|director_only_independent_slides/.test(n.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});audit=EP07KeyCustodySweepV40.create(T,{root:ship,obstacles:obs,clip,step:.12});}
   const h=audit.query(blade,prev,.0004);prev=h.now;stats.sweptSamples++;if(h.hits.length){const details=h.hits.map(x=>{const o=scene.getObjectByProperty('uuid',x.meshUUID),m=ship.matrixWorld.clone().invert().multiply(o.matrixWorld),box=o.geometry.boundingBox.clone().applyMatrix4(m),bb=blade.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(blade.matrixWorld));return {...x,geometry:o.geometry.type,meshBox:[box.min.toArray(),box.max.toArray()],keyBox:[bb.min.toArray(),bb.max.toArray()],keyPosition:ship.worldToLocal(key.getWorldPosition(V())).toArray(),keyQuat:key.getWorldQuaternion(new T.Quaternion()).toArray(),staticHit:audit.query(blade,null,0).hits};});stats.hits.push({stage,phase:flow.status().phase,elapsed:flow.status().elapsed,hits:details});return false;}return previous.distanceTo(current)<.07;}
 let carriedKeeper=null;
 if(mode==='stored'){
  assert.equal(stationId,1);assert.equal(recipient.name,'orig:aye');const oldKey=Q.tableKeys.find(k=>k.name==='ship.key_3'),n=cast.native(recipient),hw=rf.hw,hold=EP07NativeGraspV41.cylinder(T,hw.knob,{angle:15}),keeper=EP07NativeKeyKeeperV44.install(T,{rig:recipient,side:'right'}),target=keeper.alignPose(oldKey),oldP=target.position.clone().addScaledVector(V(0,1,0).transformDirection(keeper.group.matrixWorld),.13),oldQ=target.quaternion;
  ship.attach(oldKey);oldKey.quaternion.copy(ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(oldQ));oldKey.position.copy(ship.worldToLocal(oldP.clone()));oldKey.visible=true;oldKey.updateWorldMatrix(true,true);
  const P=EP07NativeGraspV41.plate(T,oldKey);EP07NativeGraspV41.solve(T,cast,recipient,{position:rf.f,yaw:rf.y,layer:face,kind:'hold',hand:'R',handTargetsWorld:{L:hold.point,R:P.point},force:true,visible:true,time:188},{L:hold,R:P});assert(ledger.issue('K3',recipient.name,'R'),'actual existing right-hand key must contact physical palm');assert(ledger.verify('K3').ok&&ledger.handOccupied(recipient.name,'R')&&ledger.inventoryValid(keyId));
  assert(ledger.handOccupied(recipient.name,'R'));assert(!ledger.issue('K3',recipient.name,'L'));assert(!ledger.retrieve('K3',recipient.name,'R'));
  console.log('PREEXISTING_NATIVE_CONFLICT',JSON.stringify({actualOldKey:oldKey.uuid,actualNewKey:key.uuid,rig:recipient.uuid,oldHand:ledger.verify('K3').actualHandContact,gameplay:false}));

  // Precondition setup: K3 is physically issued and secured before the
  // measured active receipt. The script does not specify its initial
  // issuance time. This bounded native pose sequence is isolated, not
  // gameplay time, and must not be described as the canonical first call.
  const oldBlade=oldKey.getObjectByName('Key.unique_cut_alloy'),oldContact=EP07KeyContactV40.create(T,oldBlade),heldLocal=new T.Matrix4().compose(oldKey.position,oldKey.quaternion,oldKey.scale),getTarget=dy=>{const t=keeper.alignPose(oldKey);return{position:t.position.clone().addScaledVector(V(0,1,0).transformDirection(keeper.group.matrixWorld),dy),quaternion:t.quaternion};},ob=[];
  recipient.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===oldKey||a.name==='actual captive pin travel')return;if(/palm$|fingers$/.test(o.name)||/hand\.[RL]$/.test(o.parent?.name))return;ob.push(o);});
  const ka=EP07KeyCustodySweepV40.create(T,{root:recipient,obstacles:ob,clip:new T.Box3(V(-.50,.50,-.40),V(.50,1.60,.70)),step:.06});let kp=ka.pose(oldBlade);
  for(let i=0;i<=130;i++){const t=i/130,dy=.13*(1-t*t*(3-2*t)),d=getTarget(dy),K=new T.Matrix4().compose(d.position,d.quaternion,V(1,1,1)),H=K.clone().multiply(heldLocal.clone().invert()),point=n.handR.position.clone().applyMatrix4(H),hq=new T.Quaternion();H.decompose(V(),hq,V());EP07NativeGraspV41.solve(T,cast,recipient,{position:rf.f,yaw:rf.y,layer:face,kind:'hold',hand:'R',handTargetsWorld:{L:hold.point,R:point},force:true,visible:true,time:188},{L:hold,R:{point,worldQ:hq,curl:1.05}});
   assert(oldKey.getWorldPosition(V()).distanceTo(d.position)<.003&&oldKey.getWorldQuaternion(new T.Quaternion()).angleTo(d.quaternion)<.012&&oldContact.hand(n,'R').ok&&ledger.verify('K3').ok,'native old key must retain continuous physical grasp');const k=ka.query(oldBlade,kp,.0002);kp=k.now;const w=keeper.seat(oldKey),hits=k.hits.filter(q=>q.mesh!=='actual closed keeper fabric bottom'||dy>.001||!w||w.minY<-.1085);assert(!hits.length,JSON.stringify(hits));}
  const pa=EP07KeyCustodySweepV40.create(T,{root:keeper.group,obstacles:[oldBlade],clip:new T.Box3(V(-.10,-.13,-.10),V(.10,.08,.10)),step:.015}),pm=[],last=new Map();keeper.group.traverse(o=>{if(o.isMesh&&/actual 6mm pin|actual 24mm retaining toggle/.test(o.name))pm.push(o);});
  assert(ledger.beginStow('K3',recipient.name,keeper),'actual original seated in unlocked keeper');assert(ledger.restingWitness('K3').ok&&!ledger.verify('K3').ok);
  const clearHand=n.handR.getWorldPosition(V()),clearQ=n.handR.parent.getWorldQuaternion(new T.Quaternion()),clearEnd=clearHand.clone().addScaledVector(V(0,0,1).transformDirection(keeper.group.matrixWorld),.14),fixtureObs=[];keeper.group.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;for(let x=o;x;x=x.parent)if(x===oldKey)return;fixtureObs.push(o);});
  const handAudit=EP07KeyLimbV40.create(T,{root:keeper.group,meshes:fixtureObs,clip:new T.Box3(V(-.16,-.18,-.16),V(.16,.20,.20)),step:.025}),handParts=()=>n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name));
  for(let j=0;j<=100;j++){const t=j/100,point=clearHand.clone().lerp(clearEnd,t),curl=1.05+(.18-1.05)*t;EP07NativeGraspV41.solve(T,cast,recipient,{position:rf.f,yaw:rf.y,layer:face,kind:'hold',hand:'R',handTargetsWorld:{L:hold.point,R:point},force:true,visible:true,time:188},{L:hold,R:{point,worldQ:clearQ,curl}});assert(ledger.restingWitness('K3').ok);for(const o of handParts()){const r=oldContact.measure(o);assert(Math.max(r.maxPenetration,r.reversePenetration)<=.0025);assert(!handAudit.test(o).hits.length,'actual released hand intersects keeper');}

  }
  for(let i=0;i<=100;i++){assert(ledger.restingStep('K3',recipient.name,i/100));for(const o of pm){const h=pa.query(o,last.get(o.uuid)||null,.0001);last.set(o.uuid,h.now);assert(!h.hits.length,JSON.stringify(h.hits));}}
  assert(ledger.finishStow('K3',recipient.name));assert(ledger.verify('K3').storageSafe&&ledger.inventoryValid(keyId)&&!ledger.handOccupied(recipient.name,'R'));carriedKeeper=keeper;atWindow(recipient,face,circuit);assert(ledger.verify('K3').ok);
  console.log('STORED_REAL_CONFLICT_RESOLVED',JSON.stringify({keyUUID:key.uuid,oldUUID:oldKey.uuid,keeper:keeper.group.uuid,stored:ledger.verify('K3'),clock:actual.elapsed}));
 }
 const controller=EP07NativeK2TransactionV43.create(T,{game:actual,ship:Q.shipObj,transfer:Q.centralTransfer,rooms:Q.darkboxes,actors:Q.ppl,cast,ledger,key,station:Q.st[stationId-1],readActor,verifyBody,auditMotion,wallClock:()=>wall,requireAllInventory:mode==='strict-missing'});
 // Real selector sphere contact is demanded before game.select. This fixture
 // chooses input route independent of which named person occupies the face.
 assert(!controller.select().ok);assert(!controller.push().ok);
 const lever=room.parts.selector,knob=room.anchors.selector,dir=W([0,0,1]).sub(W([0,0,0])).normalize(),rh=cast.handWorld(sender,sourceHand).clone(),rq=native[sourceHand==='L'?'handL':'handR'].parent.getWorldQuaternion(new T.Quaternion());lever.rotation.x=0;room.group.updateWorldMatrix(true,true);
 let offset=.072,touched=null,turnSamples=0;
 function poseTouch(){let tryOffsets=[offset];for(let d=.001;d<=.025;d+=.001)tryOffsets.push(offset+d,offset-d);
  for(let off of tryOffsets){const p=knob.getWorldPosition(V()).addScaledVector(dir,off);EP07NativeGraspV41.solve(T,cast,sender,{...opt,handTargetsWorld:{[holderHand]:p,[sourceHand]:rh}},{[sourceHand]:{point:rh,worldQ:rq,curl:1.05}});ledger.maintain(keyId);const w=controller.selectorTouch();if(w.ok){offset=off;touched={off,w};return;}}}
 poseTouch();assert(touched,'actual palm or finger selector contact missing');
 if(mode==='strict-missing'){wall+=.01;const before=ledger.verify(keyId),r=controller.turnSelector(sender.name,route,poseTouch);assert(!r.ok&&r.code==='selector_input_unavailable');assert(actual.actorState('original').selectedRoute==null);assert.equal(actual.currentState().keysCount,0);assert(!actual.windowAttemptUsed('original'));assert(ledger.verify(keyId).ok&&ledger.verify(keyId).keyUUID===before.keyUUID);console.log('STRICT_MISSING_ORIGINALS_DENIED',JSON.stringify({r,requireAll:controller.snapshot().requiresAllInventory,rows:ledger.rows(),formal:false}));process.exit(0);}
 for(let i=0;i<100;i++){wall+=.010;const r=controller.turnSelector(sender.name,route,poseTouch);assert(r.ok,JSON.stringify(r));turnSamples++;if(r.code==='physical_detent_selected')break;}
 assert.equal(actual.actorState('original').selectedRoute,route);console.log('SELECT_TOUCH',JSON.stringify({turnSamples,offset,touched,clock:actual.elapsed}));
  // Now user releases selector and grasps independent source handle. Key
 // stays in exactly the already-issued original hand.
 EP07NativeGraspV41.solve(T,cast,sender,opt,{[sourceHand]:{point:rh,worldQ:rq,curl:1.05},[holderHand]:H});assert(ledger.maintain(keyId));
 const result=controller.push();console.log('START',result,controller.snapshot());assert(result.ok,'actual native begin refused');
 const phases=[];let old=null;
 for(let i=0;i<4000;i++){wall+=.005;const r=controller.tick((mode==='release'&&i>200||mode==='postreceipt-release'&&controller.snapshot().phase==='accepted-clearing')?{sourceHeld:false,receiverHeld:true}:{sourceHeld:true,receiverHeld:true}),s=controller.snapshot();if(s.phase!==old){phases.push({phase:s.phase,time:s.clock,elapsed:s.elapsed,receipt:s.receipt?.code});old=s.phase;}if(!r.ok||['accepted','returned'].includes(s.phase))break;}
 const final=controller.snapshot();console.log('RESULT',JSON.stringify({stationId,visit,sourceFace,route,who,mode,final,phases,stats,keys:actual.currentState().keysCount,held:ledger.verify(keyId),audit:audit?.stats()}));
 if(!['normal','postreceipt-release','stored'].includes(mode)){assert.equal(actual.currentState().keysCount,0);assert.equal(actual.windowAttemptUsed('original'),false);assert.equal(final.phase,'blocked-return-required');}
 else if(who==='original'){assert.equal(final.phase,'accepted');assert.equal(actual.currentState().keysCount,1);assert(ledger.verify(keyId).ok);assert.equal(ledger.verify(keyId).holderId,recipient.name);if(mode==='stored')assert(ledger.verify('K3').ok&&ledger.verify('K3').phase==='stowed'&&ledger.handOccupied(recipient.name,'R'));}
 else{assert.equal(final.phase,'returned');assert.equal(actual.currentState().keysCount,0);assert.equal(actual.locks[stationId-1],final.receipt.lockUntil);const ev=actual.currentState().events.find(e=>e.type==='wrong');assert(ev&&Math.abs(ev.lockUntil-ev.time-90)<1e-6);assert(ledger.verify(keyId).ok);assert.equal(ledger.verify(keyId).holderId,sender.name);}
 if(mode==='stored') {
 const knobContact=EP07KeyContactV40.create(T,rf.hw.knob),root=recipient,n=cast.native(root),oldKey=Q.tableKeys.find(k=>k.name==='ship.key_3'),first=carriedKeeper,second=EP07NativeKeyKeeperV44.install(T,{rig:root,side:'left'}),contact=EP07KeyContactV40.create(T,blade);
 assert(second&&first!==second,'independent physical second keeper missing');assert(first.occupied===oldKey&&ledger.verify('K3').storageSafe,'same actual K3 retained');
 const heldLocal=new T.Matrix4().compose(key.position,key.quaternion,key.scale),W=p=>root.localToWorld(V(...p)),localP=p=>root.worldToLocal(p.clone()),Qw=root.getWorldQuaternion(new T.Quaternion()),Ql=q=>Qw.clone().invert().multiply(q),worldQ=q=>Qw.clone().multiply(q),lgr=EP07NativeGraspV41.cylinder(T,rf.hw.knob,{angle:15});
 const s0=localP(key.getObjectByName('key.grip').getWorldPosition(V())),q0=Ql(key.getWorldQuaternion(new T.Quaternion())),s1=localP(second.group.getWorldPosition(V())),q1=Ql(second.group.getWorldQuaternion(new T.Quaternion())),left0=localP(n.handL.getWorldPosition(V())),leftQ0=Ql(n.handL.parent.getWorldQuaternion(new T.Quaternion()));
 // Query hull near the real recipient location, including all outlet hardware and bank.
 const env=[],allEnv=new Set(),box=new T.Box3(V(-1.5,-.05,-.8),V(1.5,2.1,1.0)),rInv=root.matrixWorld.clone().invert();
 for(const g of [ship,Q.st[0].mg])g.traverseVisible(o=>{if(allEnv.has(o)||!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let p=o;p;p=p.parent)if(p===root||p===key||p===oldKey||/contact|shadow|director_only_independent_slides/.test(p.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(rInv.clone().multiply(o.matrixWorld));if(!b.intersectsBox(box))return;allEnv.add(o);env.push(o);});
 const envTest=EP07KeyLimbV40.create(T,{root,meshes:env,clip:box,step:.09}),keyParts=()=>root.children,bodyParts=[],handParts=[],sceneObs=[];
 root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let p=o;p;p=p.parent)if(p===key)return;if(/shadow/.test(o.name))return;if(/palm$|fingers$/.test(o.name)&&o.parent===n.handR.parent){handParts.push(o);return;}bodyParts.push(o);});
 const limbs=bodyParts.filter(o=>/cuff|sleeve|palm|fingers|upper arm|forearm/.test(o.name)).concat(handParts),S=(p,q)=>{const pos=W(p.toArray()).sub(key.getObjectByName('key.grip').position.clone().applyQuaternion(worldQ(q))),K=new T.Matrix4().compose(pos,worldQ(q),V(1,1,1)),H=K.clone().multiply(heldLocal.clone().invert()),point=n.handR.position.clone().applyMatrix4(H),hq=new T.Quaternion();H.decompose(V(),hq,V());return{point,worldQ:hq,curl:1.05,desired:pos,q:worldQ(q)};};
 const keeperObs=bodyParts.filter(o=>{for(let x=o;x;x=x.parent)if(x===first.group||x===second.group)return true;return false;}),keeperTest=EP07KeyLimbV40.create(T,{root,meshes:keeperObs,clip:box,step:.025});
 let f=0,maxStep=0,maxAngle=0,prevP=key.getWorldPosition(V()),prevQ=key.getWorldQuaternion(new T.Quaternion()),maxHandPen=0,realChecks=0;
 function poseHeld(ring,q,left=left0,lq=leftQ0,lc=1.35,allowBottom=false,pole=null){
   const h=S(ring,q),lt=W(left.toArray()),opt={position:rf.f,yaw:rf.y,layer:face,kind:'hold',hand:'R',handTargetsWorld:{L:lt,R:h.point},force:true,visible:true,time:195};
   EP07NativeGraspV41.solve(T,cast,root,opt,{L:{point:lt,worldQ:worldQ(lq),curl:lc},R:{...h,elbowPole:pole}});
   const now=key.getWorldPosition(V()),nowQ=key.getWorldQuaternion(new T.Quaternion()),err=now.distanceTo(h.desired),angle=nowQ.angleTo(h.q),v=ledger.verify('K1'),old=ledger.verify('K3');
   const dynKeyTest=EP07KeyLimbV40.create(T,{root,meshes:[blade],clip:box,step:.025}),hits=[],bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld));},keyB=bounds(blade);
   for(const o of bodyParts){if(!bounds(o).intersectsBox(keyB))continue;let hi=dynKeyTest.test(o).hits;for(const a of hi){if(allowBottom&&o.name==='actual closed keeper fabric bottom'&&o.parent===second.group&&second.seat(key)?.minY>=-.1085)continue;hits.push({...a,obstacle:o.name,parent:o.parent?.name});}}
   for(const a of envTest.test(blade).hits)hits.push({...a,obstacle:'environment'});
   // Both hand/arm surfaces vs actual hull; allow the established L grip on its physical knob.
   for(const o of limbs){for(const a of envTest.test(o).hits){if(a.uuid===rf.hw.knob.uuid&&/L palm|L fingers/.test(o.name)&&lc>.2){const m=knobContact.measure(o);if(Math.max(m.maxPenetration,m.reversePenetration)<=.0025)continue;} if(f===0)console.log('INITIAL_LIMB_ENV',o.name,a.name);hits.push({...a,obstacle:o.name});}}
   for(const o of limbs){for(const a of keeperTest.test(o).hits)hits.push({...a,obstacle:o.name,kind:'limb-vs-personal-fixture'});}
   maxHandPen=Math.max(maxHandPen,...handParts.flatMap(o=>{const m=contact.measure(o);return[m.maxPenetration,m.reversePenetration]}));
   maxStep=Math.max(maxStep,now.distanceTo(prevP));maxAngle=Math.max(maxAngle,nowQ.angleTo(prevQ));prevP=now;prevQ=nowQ;realChecks++;
   if(hits.length||err>.003||angle>.012||!v.ok||!old.ok){console.log('DUAL_FAIL',JSON.stringify({f,ring:ring.toArray(),q:q.toArray(),left:left.toArray(),err,angle,contact:v.ok,old:old.ok,hits:hits.slice(0,8)}));throw Error('actual dual-key stow path blocked');}f++;wall+=.018;controller.tick();assert(actual.elapsed<dockOffset+30,'post-receipt storage missed dock');
 }
 console.log('DUAL_TARGETS',JSON.stringify({s0:s0.toArray(),q0:q0.toArray(),s1:s1.toArray(),q1:q1.toArray(),left0:left0.toArray(),leftQ0:leftQ0.toArray(),env:env.length,body:bodyParts.length,limbs:limbs.length}));
 poseHeld(s0,q0);
 const leftNormal=V(Math.cos(Math.PI/12),0,Math.sin(Math.PI/12)).transformDirection(rf.hw.knob.matrixWorld).transformDirection(root.matrixWorld.clone().invert()),
 leftClear=left0.clone().addScaledVector(leftNormal,.10),leftEnd=V(.24,.87,.15),smooth=t=>t*t*(3-2*t);
 const rotate=V(.02,1.36,.24),lift=V(-.27,1.30,.34),above=s1.clone().add(V(0,.13,0).applyQuaternion(q1)),approach=above.clone().add(V(0,0,.13));
 const longSlerp=(a,b,u)=>{const B=b.clone();if(a.dot(B)>0)B.set(-B.x,-B.y,-B.z,-B.w);const t=Math.acos(Math.min(1,Math.max(-1,a.dot(B)))),s=Math.sin(t),p=Math.sin((1-u)*t)/s,q=Math.sin(u*t)/s;return new T.Quaternion(a.x*p+B.x*q,a.y*p+B.y*q,a.z*p+B.z*q,a.w*p+B.w*q).normalize();};
 const defaultPole=V(-.96,-.76,-.36).normalize(),insertionPole=V(-1,-.6,1).normalize();
 const path=(p,q,l,lc,n,ap,aq,al,alc,allowBottom=false,long=false,inserting=false)=>{for(let i=1;i<=n;i++){const u=smooth(i/n),pole=inserting?defaultPole.clone().lerp(insertionPole,smooth(Math.min(1,u/.27))).normalize():null;poseHeld(p.clone().lerp(ap,u),long?longSlerp(q,aq,u):q.clone().slerp(aq,u),l.clone().lerp(al,u),leftQ0,lc+(alc-lc)*u,allowBottom&&i>=n-1,pole);}};
 path(s0,q0,left0,1.35,28,s0,q0,leftClear,.2);
 path(s0,q0,leftClear,.2,42,lift,q0,leftEnd,.2);
 path(lift,q0,leftEnd,.2,30,rotate,q0,leftEnd,.2);
 path(rotate,q0,leftEnd,.2,100,rotate,q1,leftEnd,.2,false,true);
 path(rotate,q1,leftEnd,.2,35,approach,q1,leftEnd,.2);
 path(approach,q1,leftEnd,.2,25,above,q1,leftEnd,.2);
 path(above,q1,leftEnd,.2,42,s1,q1,leftEnd,.2,true,false,true);
 console.log('DUAL_REACHED_SECOND_KEEPER',JSON.stringify({f,maxStep,maxAngle,maxHandPen,seat:second.seat(key)}));
 assert(ledger.beginStow('K1',recipient.name,second),'same accepted K1 rests on second real pocket bottom');
 assert(ledger.restingWitness('K1').ok&&!ledger.verify('K1').ok&&!ledger.inventoryValid());
 // Release from the ring, with real hands and both fixture meshes. Clock
 // continues; open sleeve is not valid inventory, and actor cannot walk.
 const releaseP=n.handR.getWorldPosition(V()),releaseQ=n.handR.parent.getWorldQuaternion(new T.Quaternion()),releaseEnd=releaseP.clone().addScaledVector(V(0,0,1).transformDirection(second.group.matrixWorld),.14),rightReleaseParts=n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)),relLeft={point:W(leftEnd.toArray()),worldQ:worldQ(leftQ0),curl:.2};
 const allFixture=keeperObs.filter(o=>{for(let x=o;x;x=x.parent)if(x===key)return false;return true;}),fixture=EP07KeyLimbV40.create(T,{root,meshes:allFixture,clip:box,step:.025});
 for(let i=0;i<=50;i++){const t=smooth(i/50),point=releaseP.clone().lerp(releaseEnd,t),curl=1.05+(.18-1.05)*t;EP07NativeGraspV41.solve(T,cast,recipient,{position:rf.f,yaw:rf.y,layer:face,kind:'hold',hand:'R',handTargetsWorld:{L:relLeft.point,R:point},force:true,visible:true,time:195},{L:relLeft,R:{point,worldQ:releaseQ,curl,elbowPole:insertionPole}});
  assert(ledger.restingWitness('K1').ok&&ledger.verify('K3').storageSafe);
  for(const o of rightReleaseParts){const h=contact.measure(o);assert(Math.max(h.maxPenetration,h.reversePenetration)<=.0025,'skin moved through K1 during release');assert(!fixture.test(o).hits.length,'released hand crosses actual keeper');}
  for(const o of limbs){const c=fixture.test(o).hits;if(c.length)throw Error('released sleeve or hand crosses physical pocket: '+JSON.stringify({i,part:o.name,hits:c}));for(const h of envTest.test(o).hits)throw Error('real environment collision during release: '+o.name+' / '+h.name);}
  wall+=.018;controller.tick();}
 // Pin travels through actual ring; both arm meshes must remain clear.
 assert(!ledger.restingStep('K1',recipient.name,.5),'skipping pin stroke must be refused');
 for(let i=0;i<=100;i++){assert(ledger.restingStep('K1',recipient.name,i/100),'actual captive pin/arms at frame '+i);wall+=.010;controller.tick();}
 assert(ledger.finishStow('K1',recipient.name));
 assert(!ledger.retrieve('K1',recipient.name,'R')&&!ledger.beginUnseal('K1','orig:chen'));
 assert(ledger.verify('K1').ok&&ledger.verify('K1').storageSafe&&ledger.verify('K3').ok&&ledger.verify('K3').storageSafe&&ledger.inventoryValid());
 assert(!ledger.handOccupied(recipient.name,'R')&&!ledger.handOccupied(recipient.name,'L'));
 assert.equal(actual.currentState().keysCount,1);assert.equal(ledger.verify('K1').keyUUID,key.uuid);assert.equal(ledger.verify('K3').keyUUID,oldKey.uuid);
 console.log('SAME_RIG_TWO_ORIGINALS_SECURE',JSON.stringify({clock:actual.elapsed,key1:ledger.verify('K1'),key3:ledger.verify('K3'),rig:recipient.uuid,keeper1:second.group.uuid,keeper3:first.group.uuid,handR:ledger.handOccupied(recipient.name,'R'),handL:ledger.handOccupied(recipient.name,'L'),formal:false,canonical:false}));

 audit=null;prev=null;if(typeof global.gc==='function')global.gc();
 const voyage=require('./native-key-double-voyage-v47.js')({Q,T,V,assert,actual,controller,cast,root,key,oldKey,ledger,first,second,rf,face,insertionPole,limbs,envTest});
 const retrieved=require('./native-key-next-station-v47.js')({Q,T,V,assert,actual,cast,root,key,oldKey,ledger,first,second,voyage});
 require('./native-key-next-transfer-v47-attempt.js')({Q,T,V,assert,actual,cast,root,key,oldKey,ledger,first,second,retrieved});

 }

 process.exit(0);
},500);
