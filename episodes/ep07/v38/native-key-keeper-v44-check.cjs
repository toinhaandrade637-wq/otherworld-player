global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,tableKeys,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



for(const f of ['actual-shuttle.js','key-custody-contact-v40.js','key-custody-sweep-v40.js','key-custody-limb-v40.js','key-custody-v40.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-ledger-v42.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-k2-transaction-v43.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-keeper-v44.js','utf8'));
setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),face=process.argv[2]||'upper',sgn=face==='upper'?1:-1,actor=Q.ppl.find(o=>o.name==='orig:aye'),cast=Q.castFactory,key=Q.tableKeys.find(k=>k.name==='ship.key_3'),blade=key.getObjectByName('Key.unique_cut_alloy'),ship=Q.ship,hand='R';
 Q.selectStation(1,true);Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),0);const actualFoot=ship.localToWorld(V(...Q.shipObj.anchors[face+'Corridor'])),yaw=ship.rotation.y;
 const opt={position:actualFoot,yaw,layer:face,kind:'hold',hand:'R',time:10,force:true,visible:true};cast.update(actor,opt);const keeper=EP07NativeKeyKeeperV44.install(T,{rig:actor,side:'right'});assert(keeper,'actual jacket attachment missing');
 let scene=ship;while(scene.parent)scene=scene.parent;const ledger=EP07NativeKeyLedgerV42.create(T,{keys:Q.tableKeys,actors:Q.ppl,cast,Game:EP07Game,scene});
 const getTarget=(dy)=>{const p=keeper.alignPose(key),u=V(0,1,0).transformDirection(keeper.group.matrixWorld);return{position:p.position.clone().addScaledVector(u,dy),quaternion:p.quaternion};};
 const initial=getTarget(.13);ship.attach(key);key.position.copy(ship.worldToLocal(initial.position.clone()));key.quaternion.copy(ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(initial.quaternion));key.visible=true;key.updateWorldMatrix(true,true);
 const P=EP07NativeGraspV41.plate(T,key),n=cast.native(actor);EP07NativeGraspV41.solve(T,cast,actor,{...opt,handTargetWorld:P.point},{R:P});assert(ledger.issue('K3',actor.name,'R'),'actual original native right grip not established');assert(ledger.handOccupied(actor.name,'R'));assert(!ledger.stow('K3',actor.name,keeper),'unseated key cannot store');
 const held={p:key.position.clone(),q:key.quaternion.clone(),s:key.scale.clone(),parent:key.parent},test=EP07KeyContactV40.create(T,blade),locks=[],poses=[],r=keeper.group,root=actor,obs=[],handObs=[];
 // Complete visible shell/walls and actual actor clothing. Exclude only
 // intended hand contact when testing the key itself.
 actor.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===key||a.name==='actual captive pin travel')return;if(/palm$|fingers$/.test(o.name)||/hand\.[RL]$/.test(o.parent?.name))return;obs.push(o);});
 // Native triangle obstacles from the actual physical keeper and coat.
 const clip=new T.Box3(V(-.50,.50,-.40),V(.50,1.60,.70)),keyAudit=EP07KeyCustodySweepV40.create(T,{root,obstacles:obs,clip,step:.06}),startPose=keyAudit.pose(blade);let prev=startPose,old=key.getWorldPosition(V()),maxStep=0;
 function moveHeld(dy){const dest=getTarget(dy),K=new T.Matrix4().compose(dest.position,dest.quaternion,V(1,1,1)),L=new T.Matrix4().compose(held.p,held.q,held.s),H=K.clone().multiply(L.invert()),mark=n.handR,point=mark.position.clone().applyMatrix4(H),q=new T.Quaternion();H.decompose(V(),q,V());EP07NativeGraspV41.solve(T,cast,actor,{...opt,handTargetWorld:point},{R:{point,worldQ:q,curl:1.05}});const actual=key.getWorldPosition(V()),error=actual.distanceTo(dest.position),ang=key.getWorldQuaternion(new T.Quaternion()).angleTo(dest.quaternion);maxStep=Math.max(maxStep,actual.distanceTo(old));old=actual;const w=test.hand(n,'R'),h=keyAudit.query(blade,prev,.0002);prev=h.now;poses.push({dy,error,ang,contact:w.ok,hits:h.hits});const seat=keeper.seat(key),unintended=h.hits.filter(q=>q.mesh!=='actual closed keeper fabric bottom'||dy>.001||!seat||seat.minY<-.1085);return error<.003&&ang<.012&&w.ok&&!unintended.length;}
 for(let i=0;i<=130;i++){const t=i/130,d=.13*(1-t*t*(3-2*t));if(!moveHeld(d)){console.log('POSE_FAIL',JSON.stringify(poses.at(-1)));throw Error('native insertion not continuous/clear');}}
 const seat=keeper.seat(key);console.log('SEAT',JSON.stringify(seat));assert(seat.ok,'actual key ring seat invalid');
 // Check the actual pin/toggle geometry while it enters the real bore.
 const pinObs=[blade],pinAudit=EP07KeyCustodySweepV40.create(T,{root:keeper.group,obstacles:pinObs,clip:new T.Box3(V(-.10,-.13,-.10),V(.10,.08,.10)),step:.015}),last=new Map(),pinMeshes=[];keeper.group.traverse(o=>{if(o.isMesh&&/actual 6mm pin|actual 24mm retaining toggle/.test(o.name))pinMeshes.push(o);});
 for(let i=0;i<=100;i++){assert(keeper.lockStep(key,i/100));for(const o of pinMeshes){const h=pinAudit.query(o,last.get(o.uuid)||null,.0001);last.set(o.uuid,h.now);if(h.hits.length){console.log('PIN_HIT',i,o.name,h.hits);throw Error('actual pin geometry hits alloy');}}locks.push(i);}
 // Inject true partial mutation, then throw: the same key must return to
 // the exact native hand transform, and the keeper must not remain occupied.
 const initialHandParent=key.parent,beforeStow=key.matrixWorld.clone(),oldAttach=keeper.group.attach;keeper.group.attach=function(k){oldAttach.call(this,k);throw Error('fault after actual keeper reparent');};
 assert(!ledger.stow('K3',actor.name,keeper),'injected partial stow must fail');keeper.group.attach=oldAttach;key.updateWorldMatrix(true,true);assert.equal(key.parent,initialHandParent);assert.equal(keeper.occupied,null);assert(ledger.verify('K3').ok&&ledger.handOccupied(actor.name,'R'));assert(Math.max(...key.matrixWorld.elements.map((v,i)=>Math.abs(v-beforeStow.elements[i])))<1e-8);
 // If a failed capture is canceled rather than retried, only the same
 // physical holder may step that actual closed pin back out of the ring.
 assert(!ledger.abortStowStep('K3','orig:chen',keeper,.99));assert(!ledger.abortStowStep('K3',actor.name,keeper,0));assert.equal(keeper.pendingKey,key);
 for(let i=99;i>=0;i--){assert(ledger.abortStowStep('K3',actor.name,keeper,i/100));for(const o of pinMeshes){const h=pinAudit.query(o,last.get(o.uuid)||null,.0001);last.set(o.uuid,h.now);assert(!h.hits.length,JSON.stringify(h.hits));}}
 assert.equal(keeper.pendingKey,null);assert.equal(keeper.progress,0);assert(ledger.verify('K3').ok);
 for(let i=0;i<=100;i++){assert(keeper.lockStep(key,i/100));for(const o of pinMeshes){const h=pinAudit.query(o,last.get(o.uuid)||null,.0001);last.set(o.uuid,h.now);assert(!h.hits.length,JSON.stringify(h.hits));}}
 assert(ledger.stow('K3',actor.name,keeper),'actual physical stow failed');const stored=ledger.verify('K3');assert(stored.ok&&stored.phase==='stowed'&&!ledger.handOccupied(actor.name,'R'));assert.equal(key.parent,keeper.group);assert(!ledger.retrieve('K3',actor.name,'R'),'closed pin forbids retrieval');
 // Actual custody remains with same living body after releasing both hands.
 cast.update(actor,{...opt,kind:'idle',handTargetWorld:null});assert(ledger.verify('K3').ok,'carried pocket lost original object when hands freed');
 let walkSamples=0;
 if(process.argv[3]==='walk'){
  // Real corridor path, bounded 15mm foot increments, actual walk rig poses.
  const local=ship.worldToLocal(actualFoot.clone()),free=EP07FreeShipNav.create(T,Q.shipObj,face==='upper'?'A':'B',{darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort()});
  const sceneObs=[];ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||o.isInstancedMesh)return;for(let a=o;a;a=a.parent)if(a===actor||a===key||/shadow/.test(a.name))return;sceneObs.push(o)});
  const clipW=new T.Box3(local.clone().add(V(-.8,-2,-.8)),local.clone().add(V(1.6,2,.8))),envAudit=EP07KeyCustodySweepV40.create(T,{root:ship,obstacles:sceneObs,clip:clipW,step:.10});
  let walkPrev=envAudit.pose(blade);
  for(let i=1;i<=80;i++){const d=i<=40?i*.015:(80-i)*.015,q=local.clone().add(V(d,0,0)),w=ship.localToWorld(q.clone()),vec=EP07Walk.vec(...w.toArray());assert(free.nav.support(vec,face,'ship',.25));assert(!free.nav.obstructed(vec,face,.25,cast.profile(actor.name).height));cast.update(actor,{...opt,position:w,yaw:yaw+Math.PI/2,kind:'walk',time:10+i/30,stride:i/30,handTargetWorld:null});assert(ledger.verify('K3').ok);const h=envAudit.query(blade,i===1?null:walkPrev,.0003);assert(!h.hits.length,JSON.stringify(h.hits));walkPrev=h.now;
   const limbs=[];actor.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&/sleeve|cuff|palm|fingers|arm/i.test(o.name))limbs.push(o);});const a=EP07KeyCustodySweepV40.create(T,{root:actor,obstacles:limbs,clip:new T.Box3(V(-.5,.5,-.5),V(.5,1.6,.7)),step:.05}),c=a.query(blade,null,.0002);assert(!c.hits.length,'actual carried key touches walking limb '+JSON.stringify(c.hits));walkSamples++;
  }
  cast.update(actor,{...opt,kind:'idle',handTargetWorld:null});assert(ledger.verify('K3').ok);
 }

 // Grip again at exact current actual key, not a virtual target; only then
 // release pin and transfer original object back to actual hand parent.
 cast.update(actor,opt);const p=EP07NativeGraspV41.plate(T,key);EP07NativeGraspV41.solve(T,cast,actor,{...opt,handTargetWorld:p.point},{R:p});assert(test.hand(n,'R').ok);for(let i=100;i>=0;i--)assert(keeper.unlockStep(key,i/100));assert(!ledger.retrieve('K3','orig:chen','R'));
 const beforeRetrieve=key.matrixWorld.clone(),actualHand=n.handR.parent,oldHandAttach=actualHand.attach;actualHand.attach=function(k){oldHandAttach.call(this,k);throw Error('fault after real hand reparent');};assert(!ledger.retrieve('K3',actor.name,'R'),'failed retrieval must not change ownership');actualHand.attach=oldHandAttach;key.updateWorldMatrix(true,true);assert.equal(keeper.occupied,key);assert.equal(key.parent,keeper.group);assert.equal(ledger.verify('K3').phase,'stowed');assert(!ledger.handOccupied(actor.name,'R'));assert(Math.max(...key.matrixWorld.elements.map((v,i)=>Math.abs(v-beforeRetrieve.elements[i])))<1e-8);
 assert(ledger.retrieve('K3',actor.name,'R'));assert(ledger.verify('K3').ok&&ledger.handOccupied(actor.name,'R'));
 console.log('KEEPER_RESULT',JSON.stringify({face,keyUUID:key.uuid,stored,after:ledger.verify('K3'),sameParent:ledger.verify('K3').rigUUID===actor.uuid,poses:poses.length,locks:locks.length,pinSamples:pinMeshes.length*(101+100+101),walkSamples,faultReparentRollback:2,failedCaptureAbortFrames:100,maxStep,physical:true,formal:false}));process.exit(0);
},500);
