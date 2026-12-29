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
 // Legal alternate inventory fixture: genuine K3, same orig Aye rig, already
 // issued. Not a recreation of the unrevealed key-rack issuance time.
 for(const f of ['voyage-interval-v42','voyage-white-route-data-v42','voyage-white-v42','voyage-dock-route-data-v42','voyage-series-v42'])require('./src/'+f+'.js');
 Q.selectStation(2,true);Q.game.seek(180,{replay:true});Q.syncWorld(Q.game.currentState(),0);
 const opts={shipObj:Q.shipObj,whiteObj:Q.whiteObj,actors:Q.ppl,castFactory:cast,poseAt:t=>Q.shipPos({elapsed:t,variant:'v3'}),explicitDirectorFixture:true,hardware:(h,q)=>{Q.crewWindow61({elapsed:-15+2*h.wing,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',0,30);if(!h.watergateOwnsDoor)Q.shipObj.animation.setPassengerGateProgress(h.door);for(const d of Q.darkboxes)d.parts.cell.setCellEntry(h.cell);},whiteTick:()=>{},whiteConnected:()=>false};
 const C=EP07VoyageSeriesV42.create(T,opts);assert(C.ok,C.reason);C.start();let q=C.sample(180);C.apply(q);const start=q.rows.find(r=>r.id===actor.name);assert(start.face===face);const actualFoot=start.foot.clone(),yaw=ship.rotation.y+start.yaw;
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
 const clip=new T.Box3(V(-.50,.50,-.40),V(.50,1.60,.70)),keyAudit=EP07KeyCustodySweepV40.create(T,{root,obstacles:obs,clip,step:.06}),startPose=keyAudit.pose(blade);let prev=startPose,old=key.getWorldPosition(V()),maxStep=0,prevDy=Infinity,prevMinimum=null,supportFalsePositives=0;
 function moveHeld(dy){const dest=getTarget(dy),K=new T.Matrix4().compose(dest.position,dest.quaternion,V(1,1,1)),L=new T.Matrix4().compose(held.p,held.q,held.s),H=K.clone().multiply(L.invert()),mark=n.handR,point=mark.position.clone().applyMatrix4(H),q=new T.Quaternion();H.decompose(V(),q,V());EP07NativeGraspV41.solve(T,cast,actor,{...opt,handTargetWorld:point},{R:{point,worldQ:q,curl:1.05}});const actual=key.getWorldPosition(V()),error=actual.distanceTo(dest.position),ang=key.getWorldQuaternion(new T.Quaternion()).angleTo(dest.quaternion);maxStep=Math.max(maxStep,actual.distanceTo(old));old=actual;const w=test.hand(n,'R'),h=keyAudit.query(blade,prev,.0002);prev=h.now;poses.push({dy,error,ang,contact:w.ok,hits:h.hits});const seat=keeper.seat(key),away=seat&&dy>prevDy&&prevMinimum>=-.1082&&seat.minY>prevMinimum&&ang<.0001;const unintended=h.hits.filter(q=>{if(q.mesh!=='actual closed keeper fabric bottom')return true;if(dy<=.001&&seat&&seat.minY>=-.1085)return false;if(away){const floor=r.getObjectByName('actual closed keeper fabric bottom'),exact=EP07KeyLimbV40.create(T,{root:r,meshes:[floor],step:.015}).test(blade);if(!exact.hits.length){supportFalsePositives++;return false;}}return true;});prevDy=dy;prevMinimum=seat?.minY??null;return error<.003&&ang<.012&&w.ok&&!unintended.length;}
 for(let i=0;i<=130;i++){const t=i/130,d=.13*(1-t*t*(3-2*t));if(!moveHeld(d)){console.log('POSE_FAIL',JSON.stringify(poses.at(-1)));throw Error('native insertion not continuous/clear');}}
 const seat=keeper.seat(key);console.log('SEAT',JSON.stringify(seat));assert(seat.ok,'actual key ring seat invalid');
 // New safe storage: rest original on actual sheath bottom, verify
 // no live inventory, withdraw actual skin, then close actual retaining pin.
 assert(ledger.beginStow('K3',actor.name,keeper));assert(ledger.restingWitness('K3').ok&&!ledger.verify('K3').ok&&!ledger.inventoryValid(null));
 assert(!ledger.beginUnseal('K3',actor.name));assert(!ledger.restingStep('K3','orig:chen',.01));
 const point=n.handR.getWorldPosition(V()),quat=n.handR.parent.getWorldQuaternion(new T.Quaternion()),front=V(0,0,1).transformDirection(r.matrixWorld),clearPoint=point.clone().addScaledVector(front,.14),parts=()=>n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)),fixed=[];r.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;for(let x=o;x;x=x.parent)if(x===key)return;fixed.push(o);});
 const handClear=()=>{const a=EP07KeyLimbV40.create(T,{root:r,meshes:fixed,clip:new T.Box3(V(-.16,-.18,-.16),V(.16,.2,.20)),step:.035}),hits=parts().flatMap(o=>a.test(o).hits.map(h=>({...h,part:o.name}))),pen=Math.max(...parts().flatMap(o=>{const m=test.measure(o);return[m.maxPenetration,m.reversePenetration]}));return {hits,pen};};
 let challenge=false,last=0;for(let j=1;j<=30;j++){if(!ledger.restingStep('K3',actor.name,j/100)){challenge=true;break;}last=j/100;}
 assert.equal(keeper.progress,last);for(let j=Math.round(last*100)-1;j>=0;j--)assert(ledger.restingStep('K3',actor.name,j/100));
 // Moving the actor during unsecured resting invalidates the transaction.
 const origFoot=actor.position.clone();actor.position.x+=.01;actor.updateWorldMatrix(true,true);assert(!ledger.restingWitness('K3').ok&&!ledger.restingStep('K3',actor.name,.01));actor.position.copy(origFoot);actor.updateWorldMatrix(true,true);assert(ledger.restingWitness('K3').ok);
 function moveHand(t){const target=point.clone().lerp(clearPoint,t),curl=1.05+(.18-1.05)*t;EP07NativeGraspV41.solve(T,cast,actor,{...opt,handTargetWorld:target},{R:{point:target,worldQ:quat,curl}});const q=handClear();if(q.hits.length||q.pen>.0025){console.log('HAND_PATH_FAIL',JSON.stringify({face,t,...q}));throw Error('actual key keeper hand path blocked');}assert(ledger.restingWitness('K3').ok);}
 for(let j=0;j<=100;j++)moveHand(j/100);assert(!test.hand(n,'R').ok);
 const pinAudit=EP07KeyCustodySweepV40.create(T,{root:r,obstacles:[blade],clip:new T.Box3(V(-.1,-.13,-.1),V(.1,.08,.1)),step:.015}),lastp=new Map(),pinMeshes=[];r.traverse(o=>{if(o.isMesh&&/actual 6mm pin|actual 24mm retaining toggle/.test(o.name))pinMeshes.push(o);});
 function checkPin(){for(const o of pinMeshes){const p=pinAudit.query(o,lastp.get(o.uuid)||null,.0001);lastp.set(o.uuid,p.now);assert(!p.hits.length,'actual pin geometry hits alloy');}}
 for(let j=0;j<=100;j++){assert(ledger.restingStep('K3',actor.name,j/100));checkPin();}
 assert(ledger.finishStow('K3',actor.name)&&ledger.verify('K3').storageSafe);const stored=ledger.verify('K3');assert(!ledger.handOccupied(actor.name,'R'));assert(!ledger.retrieve('K3',actor.name,'R'));

 // No reparent, reissue, teleport or copy of the native key after secure
 // stowage. Advance S2 through underway pair flip into original's S3 cabin.
 const keyMatrix=key.matrix.clone(),partFilter=o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return false;for(let a=o;a;a=a.parent)if(a===key||a===r)return false;return true;};
 const hardwareParts=[];r.traverseVisible(o=>{if(o.isMesh&&/actual (?:6mm pin|24mm retaining toggle|(?:left|right|rear|front) textile sheath wall|closed keeper fabric bottom|pin bearing mount web|keeper support web)/.test(o.name))hardwareParts.push(o);});
 const clothing=[];actor.traverseVisible(o=>{if(partFilter(o))clothing.push(o);});let prevFace=face,faceSwitches=0,stageFrames={},maxKeyStep=0,lastKey=null,collisions=[],exactTests=0,sameKeyChecks=0,visibleChecks=0;
 const bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(r.matrixWorld.clone().invert().multiply(o.matrixWorld));};
 for(let i=0;i<=5400;i++){
  const t=180+i/30;q=C.sample(t);assert(q?.ok,q?.blocked);const row=q.rows.find(x=>x.id===actor.name);
  if(i%6===0)C.apply(q);else if(row.quaternion){cast.update(actor,{position:row.foot,kind:row.kind,time:row.kind==='walk'?row.gaitTime:q.t,amount:row.amount??1,force:row.airborne,visible:true,layer:row.face,yaw:0,motionPosition:V(...row.local),motionFrame:ship.uuid});actor.quaternion.copy(row.quaternion);actor.updateWorldMatrix(true,true);}
  else cast.update(actor,{position:row.foot,layer:row.face,yaw:ship.rotation.y+row.yaw,kind:row.kind,time:row.gaitTime,amount:row.amount,visible:true,motionPosition:V(...row.local),motionFrame:ship.uuid});
  actor.updateWorldMatrix(true,true);
  const v=ledger.verify('K3');assert(v.ok&&v.storageSafe&&v.keyUUID===stored.keyUUID&&v.holderId===actor.name&&key.parent===r&&key.visible,'stored key custody lost at '+t);sameKeyChecks++;
  if(row.face!==prevFace){faceSwitches++;prevFace=row.face;}stageFrames[q.stage]=(stageFrames[q.stage]||0)+1;
  const k=ship.worldToLocal(key.getWorldPosition(V()));if(lastKey)maxKeyStep=Math.max(maxKeyStep,k.distanceTo(lastKey));lastKey=k;
  const solids=[blade,...hardwareParts],kb=new T.Box3();for(const o of solids)kb.union(bounds(o));const against=clothing.filter(o=>o.visible&&bounds(o).intersectsBox(kb)&&/sleeve|cuff|palm|fingers|hand/.test(o.name));
  if(against.length){const audit=EP07KeyLimbV40.create(T,{root:r,meshes:solids,clip:kb.clone().expandByScalar(.006),step:.03});for(const o of against){exactTests++;const result=audit.test(o);if(result.hits.length){collisions.push({t,stage:q.stage,kind:row.kind,part:o.name,hits:result.hits});if(collisions.length>20)break;}}}
  if(collisions.length>20)break;
 }
 console.log('CARRY_V46',JSON.stringify({fixture:'isolated native issuance and storage, real S2->S3 block',sameKeyChecks,faceSwitches,lastFace:prevFace,stageFrames,maxKeyStep,collisions,exactTests,storageSafe:ledger.verify('K3').storageSafe,formal:false}));assert(!collisions.length);assert(sameKeyChecks===5401&&faceSwitches===1&&prevFace==='upper');C.dispose();process.exit(0);
},500);
