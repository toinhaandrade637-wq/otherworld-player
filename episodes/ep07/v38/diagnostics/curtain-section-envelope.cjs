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
 let wall=0,stats={frames:0,sweptSamples:0,maxStep:0,hits:[]},audit=null,last=-Infinity,lastPhase='',samples=0,sections=0;
 const envs={},perMesh={},extent={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
 const z0=7.0275,z1=7.0725,limit=.66;
 function boxUpdate(b,x,y,meta){if(!b.n)b.n=0;b.n++;if(x<b.minX){b.minX=x;b.minXAt=meta;}if(x>b.maxX){b.maxX=x;b.maxXAt=meta;}if(y<b.minY){b.minY=y;b.minYAt=meta;}if(y>b.maxY){b.maxY=y;b.maxYAt=meta;}}
 function make(){return {minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity,n:0}}
 function record(p,meta){const face=p.y>-.6?'upper':'lower',sg=face==='upper'?1:-1,base=sg>0?1.25:-2.45,y=sg*(p.y-base);if(Math.abs(p.x)>limit||y<.88||y>1.80)return;const circuit=p.x<0?'negative':'positive',dx=p.x-(p.x<0?-.45:.45);let k=face+'|'+circuit;envs[k]??=make();boxUpdate(envs[k],dx,y,meta);let m=k+'|'+meta.object;perMesh[m]??=make();boxUpdate(perMesh[m],dx,y,meta);boxUpdate(extent,dx,y,meta);}
 function auditMotion({key,flow,previous,current,dt,stage}){
  stats.frames++;stats.maxStep=Math.max(stats.maxStep,previous.distanceTo(current));const st=flow.status(),t=st.elapsed,phase=st.phase;
  if(t-last<.0049&&phase===lastPhase)return previous.distanceTo(current)<.07;last=t;lastPhase=phase;samples++;
  const inv=ship.matrixWorld.clone().invert(),mov=new Map();
  for(let g of [flow.shuttle.group,key,recipient,other])g?.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!/shadow|decal|outline/i.test(o.name))mov.set(o.uuid,o)});
  for(let o of mov.values()){
   o.updateWorldMatrix(true,false);const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
   const M=inv.clone().multiply(o.matrixWorld),bb=g.boundingBox.clone().applyMatrix4(M);if(bb.max.z<z0||bb.min.z>z1||bb.max.x<-limit||bb.min.x>limit||bb.max.y<-4.25||bb.min.y>3.10)continue;
   const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,meta={object:o.name||o.parent?.name,t,phase,xpose:o.getWorldPosition(V()).toArray()};
   const v=i=>V().fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);
   for(let i=0;i<n;i+=3){const a=v(i),b=v(i+1),c=v(i+2),tri=[a,b,c];if(Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1)continue;sections++;
    for(let j=0;j<3;j++){const A=tri[j],B=tri[(j+1)%3];if(A.z>=z0&&A.z<=z1)record(A,meta);for(let z of [z0,z1])if((A.z-z)*(B.z-z)<0){const f=(z-A.z)/(B.z-A.z);record(A.clone().lerp(B,f),meta);}}
   }
  }
  return previous.distanceTo(current)<.07;
 }
 process.on('exit',()=>console.log('CURTAIN_ENVELOPE_DIAGNOSTIC',JSON.stringify({route,who,frames:stats.frames,samples,sections,extent,envs,perMesh,note:'actual native geometry at sampled states, diagnostic aperture sizing only, not swept collision or formal pass'})));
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
 const final=controller.snapshot();console.log('DIAGNOSTIC_ACTION_END',JSON.stringify({phase:final.phase,phases,mode,route,who,actualNativeOwner:ledger.verify('K2').holderId}));
 if(!['normal','postreceipt-release'].includes(mode)){assert.equal(actual.currentState().keysCount,0);assert.equal(actual.windowAttemptUsed('original'),false);assert.equal(final.phase,'blocked-return-required');}
 else if(who==='original'){assert.equal(final.phase,'accepted');assert.equal(actual.currentState().keysCount,1);assert(ledger.verify('K2').ok);assert.equal(ledger.verify('K2').holderId,recipient.name);}
 else{assert.equal(final.phase,'returned');assert.equal(actual.currentState().keysCount,0);assert.equal(actual.locks[1],final.receipt.lockUntil);const ev=actual.currentState().events.find(e=>e.type==='wrong');assert(ev&&Math.abs(ev.lockUntil-ev.time-90)<1e-6);assert(ledger.verify('K2').ok);assert.equal(ledger.verify('K2').holderId,sender.name);}
 process.exit(0);
},500);
