global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync(name==='mechanisms.js'&&process.env.EP07_MECHANISM_OVERRIDE?process.env.EP07_MECHANISM_OVERRIDE:'src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,tableKeys,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



for(const f of ['actual-shuttle.js','key-custody-contact-v40.js','key-custody-sweep-v40.js','key-custody-limb-v40.js','key-custody-v40.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-ledger-v42.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-k2-transaction-v43.js','utf8'));
setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),route=process.argv[2]||'up',who=process.argv[3]||'original',mode=process.argv[4]||'normal',actual=new EP07Game({auto:false,variant:'v3'});actual.advance(mode==='late'?203.0:188);
 Q.selectStation(2,true);Q.syncWorld(actual.currentState(),0);const ship=Q.ship,room=Q.darkboxes[0],cast=Q.castFactory,sender=Q.ppl.find(o=>o.name==='orig:zhou'),key=Q.tableKeys.find(k=>k.name==='ship.key_2'),blade=key.getObjectByName('Key.unique_cut_alloy');
 let scene=ship;while(scene.parent)scene=scene.parent;
 const L=room.group.worldToLocal(room.anchors.keySlot.getWorldPosition(V())).add(V(0,.117,0)),W=p=>room.group.localToWorld(V(...p)),A=W([0,0,0]),foot=W([-.12,0,.60]),yaw=Math.atan2(A.x-W([0,0,.67]).x,A.z-W([0,0,.67]).z),worldQ=room.group.getWorldQuaternion(new T.Quaternion()),q=ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ);
 // Isolated real physical initial grasp. Not a claimed full-world key issuance.
 ship.attach(key);key.quaternion.copy(q);key.position.copy(ship.worldToLocal(room.group.localToWorld(L))).sub(key.getObjectByName('key.grip').position.clone().multiply(key.scale).applyQuaternion(q));key.visible=true;key.updateWorldMatrix(true,true);
 const native=cast.native(sender),R=EP07NativeGraspV41.plate(T,key),sg=room.parts.handles[1].getObjectByName('physical_grip_knob_1'),H=EP07NativeGraspV41.cylinder(T,sg);
 const opt={position:foot,yaw,layer:'upper',kind:'hold',hand:'R',handTargetsWorld:{R:R.point,L:H.point},time:188,force:true,visible:true};
 EP07NativeGraspV41.solve(T,cast,sender,opt,{R,L:H});
 const ledger=EP07NativeKeyLedgerV42.create(T,{keys:Q.tableKeys,actors:Q.ppl,cast,Game:EP07Game,scene});assert(ledger.issue('K2','orig:zhou','R'),'native source fixture contact');
 const recipient=Q.ppl.find(o=>o.name===(who==='original'?'orig:cheng':'mirror:cheng')),other=Q.ppl.find(o=>o.name===(who==='original'?'mirror:cheng':'orig:cheng')),grips=EP07RecipientGripsV41.install(T,{ship:Q.shipObj,transfer:Q.centralTransfer});
 const face=route==='up'?'upper':'lower',otherFace=route==='up'?'lower':'upper',h=face==='upper'?1.25:-2.45,sgn=face==='upper'?1:-1;
 function atWindow(r,layer,circuit){const hw=grips.get(layer,circuit),a=ship.worldToLocal(hw.anchor.getWorldPosition(V())),base=layer==='upper'?1.258:-2.458,f=ship.localToWorld(V(a.x,base,a.z+.44)),fw=ship.localToWorld(V(a.x,base,a.z)),y=Math.atan2(fw.x-f.x,fw.z-f.z),p=EP07NativeGraspV41.cylinder(T,hw.knob,{angle:0});
  EP07NativeGraspV41.solve(T,cast,r,{position:f,yaw:y,layer,kind:'hold',hand:'L',handTargetsWorld:{L:p.point},force:true,visible:true,time:188},{L:p});return {hw,f,y};}
 const rf=atWindow(recipient,face,'original'),of=atWindow(other,otherFace,'mirror');
 const byId=new Map([[sender.name,{face:'upper',rig:sender}],[recipient.name,{face,rig:recipient}],[other.name,{face:otherFace,rig:other}]]);
 const readActor=id=>{const r=byId.get(id);if(!r)return null;return{id,rigUUID:r.rig.uuid,face:r.face,position:r.rig.getWorldPosition(V()).toArray()};}
 // Actual native station support provider, no hand-authored booleans. Source
 // uses real ship colliders, receiver uses actual island bank/solid meshes.
 const free=EP07FreeShipNav.create(T,Q.shipObj,'A',{darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort()});
 const bank={};for(let layer of ['upper','lower']){const S=Q.st[1],g=S[layer==='upper'?'A':'B'].group,local=layer==='upper'?1.25:-2.45,fromShip=p=>g.worldToLocal(ship.localToWorld(V(...p))),a=fromShip([.05,local,7]),b=fromShip([1.96,local,9]),bounds=[Math.min(a.x,b.x)-3,Math.max(a.x,b.x)+3,Math.min(a.z,b.z)-3,Math.max(a.z,b.z)+3],extra=[S.m[layer].bank,...S.m[layer].pieces,S.m.shipHardware,Q.getReceiving().group,Q.getShort().group].filter(Boolean);bank[layer]={g,nav:EP07IslandNav.create(T,g,{minHeight:g.worldToLocal(V(0,0,0)).y+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:extra,bounds})};}
 const sourceClip=new T.Box3(V(-3.75,1.275,5.10),V(-1.45,3.35,6.95)),sourceObs=[],sourceBody=[];
 ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let n=o;n;n=n.parent)if(n===key||n===sg||/shadow|director_only_independent_slides/.test(n.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(sourceClip))sourceObs.push(o);});
 sender.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!/shadow|sleeve|cuff|palm|fingers|arm/i.test(o.name)&&!(/arm|forearm/i.test(o.parent?.name)))sourceBody.push(o);});
 const bodyAudit=EP07KeyLimbV40.create(T,{root:ship,meshes:sourceObs,clip:sourceClip,step:.12});let bodyProof=null;
 function verifyBody(row,rig){const p=rig.getWorldPosition(V());if(rig===sender){const q=ship.worldToLocal(p.clone()),w=EP07Walk.vec(...p.toArray()),hit=free.nav.support(w,'upper','ship',.25);if(!bodyProof){const hits=sourceBody.flatMap(o=>bodyAudit.test(o).hits);bodyProof={hits,foot:q.toArray(),support:!!hit,navObstruction:free.nav.obstructed(w,'upper')};console.log('SOURCE_BODY',JSON.stringify(bodyProof));}return !!hit&&!bodyProof.hits.length&&Math.abs(hit.p.y-q.y)<.035;}const b=bank[row.face],q=b.g.worldToLocal(p.clone()),r=b.nav.legal(q.x,q.y,q.z,true);return r.ok&&Math.abs(r.position[1]-q.y)<.035;}
 const bodyChecks=[...byId.keys()].map(id=>({id,supported:verifyBody(readActor(id),byId.get(id).rig)}));console.log('BODY',bodyChecks);assert(bodyChecks.every(x=>x.supported),'actual supported source and receiver body');
 let wall=0,prev=null,stats={frames:0,sweptSamples:0,maxStep:0,hits:[]},audit=null;let curtainAudit=null,curtainExact=null;const cp=new Map();const cpStats={samples:0,casts:0,conservative:[],exact:[],groups:0};
 function actualCurtainAudit(key,flow){
   if(!curtainAudit){
    const roots=Q.st[1].mg.getObjectsByProperty('name','opaque accepting curtain with two physical neutral keyway cutouts');assert.equal(roots.length,2);assert(roots.every(o=>o.scale.y>=.999),'native output must deploy both actual curtains before the shutter');cpStats.groups=roots.length;
    const obs=[];for(let g of roots)g.traverseVisible(o=>{if(o.isMesh&&o.userData.physicalSlotCurtain)obs.push(o)});
    const clip=new T.Box3(V(-1.25,-4.6,6.65),V(1.25,3.5,7.35));curtainAudit=EP07KeyCustodySweepV40.create(T,{root:ship,obstacles:obs,clip,step:.08});curtainExact=EP07KeyLimbV40.create(T,{root:ship,meshes:obs,clip,step:.08});
   }
   cpStats.samples++;const mov=new Map();
   for(let g of [flow.shuttle.group,key])g?.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position)mov.set(o.uuid,o);});
   for(let r of [recipient,other])r.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;let chain='';for(let n=o;n&&n!==r;n=n.parent)chain+=' '+n.name;if(/palm|fingers|hand|forearm|arm\.|cuff|sleeve/i.test(chain))mov.set(o.uuid,o)});
   for(let o of mov.values()){
    const q=curtainAudit.query(o,cp.get(o.uuid),.0002);cp.set(o.uuid,q.now);cpStats.casts++;
    if(q.hits.length){const exact=curtainExact.test(o).hits,row={phase:flow.status().phase,t:flow.status().elapsed,moving:o.name,bound:q.bound,matched:q.hits.map(h=>h.mesh),actual:exact};cpStats.conservative.push(row);if(exact.length)cpStats.exact.push(row);if(cpStats.conservative.length<=8)console.log('CURTAIN_SWEEP_CANDIDATE',JSON.stringify(row));}
   }return true;
 }
 process.on('exit',()=>console.log('CURTAIN_SWEEP_SUMMARY',JSON.stringify({samples:cpStats.samples,casts:cpStats.casts,groups:cpStats.groups,conservative:cpStats.conservative.length,exact:cpStats.exact.length,first:cpStats.conservative.slice(0,4),stats:curtainAudit?.stats()})));
 function auditMotion({key,flow,previous,current,dt,stage}){stats.frames++;stats.maxStep=Math.max(stats.maxStep,previous.distanceTo(current));actualCurtainAudit(key,flow);
   if(!audit){const clip=new T.Box3(V(-3.8,-5.0,4.8),V(1.3,3.55,8.9)),obs=[];for(const group of [ship,Q.st[1].mg])group.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let n=o;n;n=n.parent)if(n===key||n===flow.shuttle.group||/contact|shadow|director_only_independent_slides/.test(n.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});audit=EP07KeyCustodySweepV40.create(T,{root:ship,obstacles:obs,clip,step:.12});}
   const h=audit.query(blade,prev,.0004);prev=h.now;stats.sweptSamples++;if(h.hits.length){const details=h.hits.map(x=>{const o=scene.getObjectByProperty('uuid',x.meshUUID),m=ship.matrixWorld.clone().invert().multiply(o.matrixWorld),box=o.geometry.boundingBox.clone().applyMatrix4(m),bb=blade.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(blade.matrixWorld));return {...x,geometry:o.geometry.type,meshBox:[box.min.toArray(),box.max.toArray()],keyBox:[bb.min.toArray(),bb.max.toArray()],keyPosition:ship.worldToLocal(key.getWorldPosition(V())).toArray(),keyQuat:key.getWorldQuaternion(new T.Quaternion()).toArray(),staticHit:audit.query(blade,null,0).hits};});stats.hits.push({stage,phase:flow.status().phase,elapsed:flow.status().elapsed,hits:details});return false;}return previous.distanceTo(current)<.07;}
 const controller=EP07NativeK2TransactionV43.create(T,{game:actual,ship:Q.shipObj,transfer:Q.centralTransfer,rooms:Q.darkboxes,actors:Q.ppl,cast,ledger,key,station:Q.st[1],readActor,verifyBody,auditMotion,wallClock:()=>wall});
 // Real selector sphere contact is demanded before game.select. This fixture
 // chooses input route independent of which named person occupies the face.
 assert(!controller.select().ok);assert(!controller.push().ok);
 const lever=room.parts.selector,knob=room.anchors.selector,dir=W([0,0,1]).sub(W([0,0,0])).normalize(),rh=cast.handWorld(sender,'R').clone(),rq=native.handR.parent.getWorldQuaternion(new T.Quaternion());lever.rotation.x=0;room.group.updateWorldMatrix(true,true);
 let offset=.072,touched=null,turnSamples=0;
 function poseTouch(){let tryOffsets=[offset];for(let d=.001;d<=.025;d+=.001)tryOffsets.push(offset+d,offset-d);
  for(let off of tryOffsets){const p=knob.getWorldPosition(V()).addScaledVector(dir,off);EP07NativeGraspV41.solve(T,cast,sender,{...opt,handTargetsWorld:{L:p,R:rh}},{R:{point:rh,worldQ:rq,curl:1.05}});ledger.maintain('K2');const w=controller.selectorTouch();if(w.ok){offset=off;touched={off,w};return;}}}
 poseTouch();assert(touched,'actual palm or finger selector contact missing');
 for(let i=0;i<100;i++){wall+=.010;const r=controller.turnSelector(sender.name,route,poseTouch);assert(r.ok,JSON.stringify(r));turnSamples++;if(r.code==='physical_detent_selected')break;}
 assert.equal(actual.actorState('original').selectedRoute,route);console.log('SELECT_TOUCH',JSON.stringify({turnSamples,offset,touched,clock:actual.elapsed}));
  // Now user releases selector and grasps independent source handle. Key
 // stays in exactly the already-issued original hand.
 EP07NativeGraspV41.solve(T,cast,sender,opt,{R:{point:rh,worldQ:rq,curl:1.05},L:H});assert(ledger.maintain('K2'));
 const result=controller.push();console.log('START',result,controller.snapshot());assert(result.ok,'actual native begin refused');
 const phases=[];let old=null;
 for(let i=0;i<4000;i++){wall+=.005;const r=controller.tick((mode==='release'&&i>200||mode==='postreceipt-release'&&controller.snapshot().phase==='accepted-clearing')?{sourceHeld:false,receiverHeld:true}:{sourceHeld:true,receiverHeld:true}),s=controller.snapshot();if(s.phase!==old){phases.push({phase:s.phase,time:s.clock,elapsed:s.elapsed,receipt:s.receipt?.code});old=s.phase;}if(!r.ok||['accepted','returned'].includes(s.phase))break;}
 const final=controller.snapshot();console.log('RESULT',JSON.stringify({route,who,mode,final,phases,stats,keys:actual.currentState().keysCount,held:ledger.verify('K2'),audit:audit?.stats()}));
 if(!['normal','postreceipt-release'].includes(mode)){assert.equal(actual.currentState().keysCount,0);assert.equal(actual.windowAttemptUsed('original'),false);assert.equal(final.phase,'blocked-return-required');}
 else if(who==='original'){assert.equal(final.phase,'accepted');assert.equal(actual.currentState().keysCount,1);assert(ledger.verify('K2').ok);assert.equal(ledger.verify('K2').holderId,recipient.name);}
 else{assert.equal(final.phase,'returned');assert.equal(actual.currentState().keysCount,0);assert.equal(actual.locks[1],final.receipt.lockUntil);const ev=actual.currentState().events.find(e=>e.type==='wrong');assert(ev&&Math.abs(ev.lockUntil-ev.time-90)<1e-6);assert(ledger.verify('K2').ok);assert.equal(ledger.verify('K2').holderId,sender.name);}
 process.exit(0);
},500);
