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

vm.runInThisContext(fs.readFileSync('src/native-key-keeper-v44.js','utf8'));vm.runInThisContext(fs.readFileSync('src/native-key-rack-v45.js','utf8'));
setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...x)=>new T.Vector3(...x),ship=Q.ship,cast=Q.castFactory;Q.selectStation(1,true);Q.syncWorld(Q.game.currentState(),0);
 for(const k of Q.tableKeys)k.visible=true;let scene=ship;while(scene.parent)scene=scene.parent;
 const ledger=EP07NativeKeyLedgerV42.create(T,{keys:Q.tableKeys,actors:Q.ppl,cast,Game:EP07Game,scene}),hero=ship.getObjectByName('ship.upper.aft_key_station'),free=EP07FreeShipNav.create(T,Q.shipObj,'A',{darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort()});
 const ids=EP07Game.PAIRS.map(p=>'orig:'+p[0]),results=[],stows=[],footOffsets=[.15,0,0,0,0,-.15],dzOffsets=[-.50,-.50,-.50,-.50,-.50,-.50];
 const key=i=>Q.tableKeys.find(k=>k.userData.keyIndex===i+1),actor=i=>Q.ppl.find(o=>o.name===ids[i]);
 const pose=(a,opt,R)=>EP07NativeGraspV41.solve(T,cast,a,{...opt,handTargetWorld:R.point},{R:R});
 const w=()=>ship.getWorldQuaternion(new T.Quaternion()),qmul=(q,p)=>q.clone().multiply(p);
 const allMeshes=root=>{const out=[];root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&!o.isInstancedMesh)out.push(o)});return out;};
 const below=(o,p)=>{for(let a=o;a;a=a.parent)if(a===p)return true;return false;};
 const body=a=>allMeshes(a).filter(o=>/arm|sleeve|cuff|palm|fingers|jacket/i.test(o.name));
 const use=(i)=>process.argv[2]==null||process.argv[2]==='all'||+process.argv[2]===i+1;
 let allowed=true;const rack=EP07NativeRackV45.create(T,{shipObj:Q.shipObj,actors:Q.ppl,keys:Q.tableKeys,cast,ledger,allowed:()=>allowed,verifyBody:(a)=>{const p=a.getWorldPosition(V()),w=EP07Walk.vec(...p.toArray()),q=free.nav.support(w,'upper','ship',.25);return !!q&&!free.nav.obstructed(w,'upper',.25,free.actor.height)&&Math.abs(q.p.y-ship.worldToLocal(p.clone()).y)<.035;}});
 assert(rack,'actual six key rack witness absent');

 const queued=process.argv[2]==='all'||process.argv[2]==null,queueX=[-17.70,-17.00,-16.30,-15.60,-14.90,-14.20],walkRecords=[];
 const rigs=ids.map((id,i)=>actor(i));
 function worldFromLegal(x,z){const l=free.legalLocal(x,z);if(!l.ok||l.frame!=='ship')return null;const pos=ship.localToWorld(V(l.foot.x,l.foot.y,l.foot.z));if(free.nav.obstructed(EP07Walk.vec(...pos.toArray()),'upper',free.actor.radius,free.actor.height))return null;return pos;}
 if(queued)for(let i=0;i<6;i++){const foot=worldFromLegal(queueX[i],1.55);assert(foot,'real initial queue stand not supported');cast.update(rigs[i],{position:foot,yaw:ship.rotation.y,layer:'upper',kind:'idle',time:0,force:true,visible:true});}
 function othersClear(a,p){return rigs.every(o=>o===a||Math.hypot(p.x-o.getWorldPosition(V()).x,p.z-o.getWorldPosition(V()).z)>.55);}
 function travel(a,goal,kid=null){const start=a.getWorldPosition(V()),s=ship.worldToLocal(start.clone()),g=ship.worldToLocal(goal.clone()),legal=(x,z)=>{const q=worldFromLegal(x,z);return q&&othersClear(a,q)?q:null;};assert(legal(s.x,s.z)&&legal(g.x,g.z),'queue route endpoint blocked');
  const step=.10,ix=x=>Math.round((x+18.0)/step),iz=z=>Math.round((z-.50)/step),X=i=>-18+i*step,Z=j=>.50+j*step,k=(i,j)=>i+'|'+j,dist=(x,z,q)=>Math.hypot(q.x-x,q.z-z);
  const sx=ix(s.x),sz=iz(s.z),gx=ix(g.x),gz=iz(g.z),points=[],todo=[],seen=new Map(),neigh=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  function edge(x,z,u,v){const d=Math.hypot(u-x,v-z),N=Math.max(1,Math.ceil(d/.020));for(let i=1;i<=N;i++)if(!legal(x+(u-x)*i/N,z+(v-z)*i/N))return false;return true;}
  for(let i=sx-2;i<=sx+2;i++)for(let j=sz-2;j<=sz+2;j++){if(i<0||i>55||j<0||j>35)continue;if(edge(s.x,s.z,X(i),Z(j))){const id=k(i,j);seen.set(id,null);todo.push([i,j]);}}
  let end=null;
  for(let at=0;at<todo.length&&!end;at++){const [i,j]=todo[at];if(dist(X(i),Z(j),g)<.20&&edge(X(i),Z(j),g.x,g.z)){end=[i,j];break;}for(let [di,dj]of neigh){const u=i+di,v=j+dj,id=k(u,v);if(u<0||u>55||v<0||v>35||seen.has(id)||!edge(X(i),Z(j),X(u),Z(v)))continue;seen.set(id,[i,j]);todo.push([u,v]);}}
  assert(end,'actual legal route absent '+a.name+' '+JSON.stringify({s:s.toArray(),g:g.toArray(),nodes:todo.length}));for(let q=end;q;q=seen.get(k(...q)))points.push([X(q[0]),Z(q[1])]);points.reverse();points.push([g.x,g.z]);
  const sm=[[s.x,s.z]];for(let i=0;i<points.length;){let n=points.length-1;while(n>i&&!edge(sm.at(-1)[0],sm.at(-1)[1],points[n][0],points[n][1]))n--;sm.push(points[n]);i=n+1;}
  assert(free.spawnAtWorld(start).ok);let frames=0,turnFrames=0,min=Infinity,walked=0,maxStep=0,prev=start.clone(),yaw=a.rotation.y;
  function set(pos,wanted,kind){let d=Math.atan2(Math.sin(wanted-yaw),Math.cos(wanted-yaw)),N=Math.max(1,Math.ceil(Math.abs(d)/.06));for(let j=1;j<=N;j++){let v=yaw+d*j/N;cast.update(a,{position:pos,yaw:v,layer:'upper',kind:kind==='walk'&&j===N?'walk':'idle',time:(frames+turnFrames)/60,amount:kind==='walk'?1:0,force:true,visible:true});if(kid)assert(ledger.verify(kid).ok,'actual stowed key lost during validated path');assert(othersClear(a,pos));turnFrames++;}yaw=wanted;}
  for(let i=1;i<sm.length;i++){const goal=ship.localToWorld(V(sm[i][0],g.y,sm[i][1]));for(let j=0;j<1000;j++){const p=free.worldPose().position,d=V(goal.x-p.x,0,goal.z-p.z),len=d.length();if(len<.0008)break;const l=Math.min(.025,len),wanted=Math.atan2(d.x,d.z);if(Math.abs(Math.atan2(Math.sin(wanted-yaw),Math.cos(wanted-yaw)))>.07)set(p,wanted,'idle');const dir=d.normalize();if(!free.nav.move(free.actor.id,dir.x,dir.z,l/free.nav.speed)){console.log('WALK_FAIL',a.name,ship.worldToLocal(p.clone()).toArray(),ship.worldToLocal(goal.clone()).toArray(),free.position,sm,dir.toArray(),l,free.nav.support(EP07Walk.vec(p.x+dir.x*l,p.y,p.z+dir.z*l),'upper','ship',.25),free.nav.obstructed(EP07Walk.vec(p.x+dir.x*l,p.y,p.z+dir.z*l),'upper',free.actor.radius,free.actor.height));throw Error('native movement blocked');}const next=free.worldPose().position;assert(othersClear(a,next));maxStep=Math.max(maxStep,next.distanceTo(prev));walked+=next.distanceTo(prev);prev=next.clone();frames++;set(next,wanted,'walk');for(const o of rigs)if(o!==a){let q=o.getWorldPosition(V());min=Math.min(min,Math.hypot(q.x-next.x,q.z-next.z));}}
  }
  const actual=free.worldPose().position;assert(actual.distanceTo(goal)<.002,'native final work stance mismatch');walkRecords.push({actor:a.name,from:start.toArray(),to:actual.toArray(),frames,turnFrames,minimumSeparation:min,maxStep,walked,keyID:kid,fixture:true});return actual;
 }

 for(let i=0;i<6;i++){if(!use(i))continue;const K=key(i),a=actor(i),id=ids[i],kid='K'+(i+1),blade=K.getObjectByName('Key.unique_cut_alloy'),ring=K.getObjectByName('key.grip'),n=cast.native(a),home=K.getWorldPosition(V()),homeQ=K.getWorldQuaternion(new T.Quaternion()),local=ship.worldToLocal(home.clone()),lockBox=new T.Box3(local.clone().add(V(-1,-.9,-1.2)),local.clone().add(V(1,1.1,.8))),ob=allMeshes(hero).filter(o=>!below(o,K)),audit=EP07KeyLimbV40.create(T,{root:ship,meshes:ob,clip:lockBox,step:.05}),test=EP07KeyContactV40.create(T,blade),f=free.legalLocal(local.x+footOffsets[i],local.z+dzOffsets[i]);assert(f.ok,JSON.stringify(f));let p=worldFromLegal(local.x+footOffsets[i],local.z+dzOffsets[i]);assert(p,'native stand support under actual capsule');if(queued)p=travel(a,p);const yaw=Math.atan2(ring.getWorldPosition(V()).x-p.x,ring.getWorldPosition(V()).z-p.z),opt={position:p,yaw,layer:'upper',kind:'hold',hand:'R',force:true,visible:true,time:0};let start=null;
 for(const side of [1,-1]){const R=EP07NativeGraspV41.plate(T,K,{flip:side===1?0:Math.PI,offset:[0,0,side*.006]});pose(a,opt,R);const q=test.hand(n,'R'),hits=body(a).flatMap(o=>audit.test(o).hits.map(h=>({...h,limb:o.name})));if(q.ok&&!hits.length){start=R;break;}console.log('START_REJECT',kid,side,q.ok,JSON.stringify(hits));}
 assert(start,'actual hand cannot initially grip rack key '+kid);
 if(process.argv.includes('--approach')){
  cast.update(a,{...opt,kind:'idle',handTargetWorld:null});
  const from=n.handR.getWorldPosition(V()),q0=n.handR.parent.getWorldQuaternion(new T.Quaternion()),UP=V(0,1,0),FR=V(0,0,-1).transformDirection(ship.matrixWorld),high=start.point.clone().addScaledVector(UP,.105),near=high.clone().addScaledVector(FR,.10);
  let approaches=0,prior=from.clone();
  function reachSegment(P0,P1,Q0,Q1,c0,c1){const N=Math.max(20,Math.ceil(P0.distanceTo(P1)/.003));for(let j=1;j<=N;j++){const t=j/N,d=P0.clone().lerp(P1,t),theta=Q0.clone().slerp(Q1,t),curl=c0+(c1-c0)*t;pose(a,opt,{point:d,worldQ:theta,curl});const at=n.handR.getWorldPosition(V()),err=at.distanceTo(d);const hits=body(a).flatMap(o=>audit.test(o).hits.map(h=>({...h,limb:o.name})));const hand=n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)).map(o=>({part:o.name,w:test.measure(o)})),pen=Math.max(...hand.flatMap(o=>[o.w.maxPenetration,o.w.reversePenetration]));if(err>.012||hits.length||pen>.0025||at.distanceTo(prior)>.010){console.log('APPROACH_FAIL',JSON.stringify({kid,j,N,err,hits,pen,point:d.toArray(),prior:prior.toArray(),actual:at.toArray()}));throw Error('actual approach hand movement not clear');}prior=at;approaches++;}}
  reachSegment(from,near,q0,start.worldQ,.2,.65);reachSegment(near,high,start.worldQ,start.worldQ,.65,.65);reachSegment(high,start.point,start.worldQ,start.worldQ,.65,start.curl);
  assert(test.hand(n,'R').ok);console.log('APPROACH',kid,approaches);
 }
 const initialHits=audit.test(blade).hits;console.log('START',kid,a.uuid,K.uuid,JSON.stringify(initialHits));assert(initialHits.every(h=>h.name==='actual key cradle bearing shelf'),'initial key has unintended rack collision');
 assert(!rack.begin(kid,'mirror:'+id.slice(5),'R').ok);allowed=false;assert(!rack.begin(kid,id,'R').ok);allowed=true;const opened=rack.begin(kid,id,'R');assert(opened.ok,JSON.stringify(opened));assert(!rack.begin(kid,id,'R').ok,'same key cannot issue twice');
 const H=new T.Matrix4().compose(K.position,K.quaternion,K.scale),last=K.getWorldPosition(V());let maxStep=0,frames=0;const failures=[];
 function move(d,Q=homeQ,opt2=opt,kind='withdraw'){
   const M=new T.Matrix4().compose(d,Q,V(1,1,1)),hand=M.clone().multiply(H.clone().invert()),target=n.handR.position.clone().applyMatrix4(hand),q=new T.Quaternion();hand.decompose(V(),q,V());pose(a,opt2,{point:target,worldQ:q,curl:start.curl});const actual=K.getWorldPosition(V()),err=actual.distanceTo(d),ang=K.getWorldQuaternion(new T.Quaternion()).angleTo(Q),delta=actual.distanceTo(last);maxStep=Math.max(maxStep,delta);last.copy(actual);const hits=[...audit.test(blade).hits,...body(a).flatMap(o=>audit.test(o).hits.map(h=>({...h,limb:o.name})))].filter(h=>!(kind==='lift'&&frames===0&&h.name==='actual key cradle bearing shelf'&&!h.limb));const entry={id:kid,frames,kind,err,ang,delta,hits};if(err>.003||ang>.012||!ledger.verify(kid).ok||hits.length){failures.push(entry);console.log('MOVE_FAIL',JSON.stringify(entry));return false;}if((kind==='lift'&&frames>0)||kind==='withdraw'){const w=rack.sample(kid,id,'R',.010);assert(w.ok,JSON.stringify(w));}frames++;return true;
 }
 const UP=V(0,1,0),FR=V(0,0,-1).transformDirection(ship.matrixWorld),out=home.clone().addScaledVector(UP,.038),clear=out.clone().addScaledVector(FR,.18);
 for(let j=0;j<=38;j++)assert(move(home.clone().lerp(out,j/38),homeQ,opt,'lift'),'actual cradle vertical exit');
 for(let j=1;j<=120;j++)assert(move(out.clone().lerp(clear,j/120),homeQ,opt,'withdraw'),'actual cradle outward exit');
 assert(rack.snapshot().find(r=>r.id===kid).phase==='released');results.push({rack:rack.snapshot().find(r=>r.id===kid),key:kid,uuid:K.uuid,source:id,grip:ledger.verify(kid),frames,maxStep});
 // Each prior original key remains in its actual holder. This fixture starts
 // each actor on a legal work stance; not claimed a full continuous approach.
 console.log('PICKUP',JSON.stringify(results.at(-1)));
 // Candidate actual continuous transfer to the same original actor's
 // visible jacket keeper. Never teleport the key or substitute an object.
 if(process.argv.includes('--stow')||process.argv[2]==null||process.argv[2]==='all'){
  const keeper=EP07NativeKeyKeeperV44.install(T,{rig:a,side:'right'});assert(keeper,'actual original jacket attachment unavailable');
  const root=keeper.group,poseTarget=dy=>{const t=keeper.alignPose(K),u=V(0,1,0).transformDirection(root.matrixWorld);return{p:t.position.clone().addScaledVector(u,dy),q:t.quaternion};};
  const begin=K.getWorldPosition(V()),beginQ=K.getWorldQuaternion(new T.Quaternion());let bodyFrames=0,maxArmError=0;
  function selfClear(kind,dy){
   const obs2=allMeshes(a).filter(o=>!below(o,K)&&!below(o,n.handR.parent)&&!o.name.includes('actual captive pin travel'));
   // Remove the moving lock group from the blade pass only; its actual
   // pin/toggle collisions are checked by a separate bounded sweep below.
   const filtered=obs2.filter(o=>{for(let x=o;x;x=x.parent)if(x.name==='actual captive pin travel')return false;return true;});
   if(!blade.geometry.boundingBox)blade.geometry.computeBoundingBox();const inv=a.matrixWorld.clone().invert(),B=blade.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(blade.matrixWorld)).expandByScalar(.002);
   const q=EP07KeyLimbV40.create(T,{root:a,meshes:[blade],clip:B,step:.035}),hits=[];
   for(const o of filtered){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(!o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(B))continue;for(const h of q.test(o).hits)if(!(dy===0&&o.name==='actual closed keeper fabric bottom'))hits.push({...h,limb:o.name});}
   if(hits.length){console.log('SELF_HIT',kid,kind,dy,JSON.stringify(hits));return false;}bodyFrames++;return true;
  }
  let v=poseTarget(.13);
  // Lift vertically in front of the chest first, then approach the keeper.
  const mid=begin.clone();mid.y=Math.max(mid.y,v.p.y+.04);
  for(let j=1;j<=Math.ceil(begin.distanceTo(mid)/.002);j++){const N=Math.ceil(begin.distanceTo(mid)/.002);assert(move(begin.clone().lerp(mid,j/N),beginQ,opt,'carry-lift'));assert(selfClear('carry-lift',.13));}
  const before=K.getWorldPosition(V()),qr=K.getWorldQuaternion(new T.Quaternion());v=poseTarget(.13);
  const N=Math.max(100,Math.ceil(before.distanceTo(v.p)/.002));for(let j=1;j<=N;j++){const t=j/N,d=poseTarget(.13);assert(move(before.clone().lerp(d.p,t),qr.clone().slerp(d.q,t),opt,'carry-align'));assert(selfClear('carry-align',.13));}
  for(let j=1;j<=130;j++){const dy=.13*(1-j/130);v=poseTarget(dy);assert(move(v.p,v.q,opt,'keeper-insert'));assert(selfClear('keeper-insert',dy));}
  const seat=keeper.seat(K);assert(seat.ok,JSON.stringify(seat));const pa=EP07KeyCustodySweepV40.create(T,{root,obstacles:[blade],clip:new T.Box3(V(-.1,-.13,-.1),V(.1,.08,.1)),step:.015}),pinMeshes=[],lastPin=new Map();root.traverse(o=>{if(o.isMesh&&/actual 6mm pin|actual 24mm retaining toggle/.test(o.name))pinMeshes.push(o);});
  // A second independent check found a real old PALM collision during
  // lockStep(0.21). Never mark that old lock sequence inventory-safe. Seat
  // the actual key on the holder floor, open the grip and retract the hand;
  // pin closure happens only with actual visible hands/limbs out of its path.
  assert(ledger.beginStow(kid,id,keeper),'actual key could not rest in open keeper');
  assert(ledger.restingWitness(kid).ok&&!ledger.verify(kid).ok&&!ledger.inventoryValid(null));assert(!ledger.retrieve(kid,'orig:wrong','R'));
  const originalHand=n.handR.getWorldPosition(V()),originalQ=n.handR.parent.getWorldQuaternion(new T.Quaternion()),front=V(0,0,1).transformDirection(root.matrixWorld),withdrawTo=originalHand.clone().addScaledVector(front,.14),keeperMeshes=allMeshes(root).filter(o=>!below(o,K)),handAudit=EP07KeyLimbV40.create(T,{root,meshes:keeperMeshes,clip:new T.Box3(V(-.16,-.18,-.16),V(.16,.20,.20)),step:.025});
  let retractFrames=0,blockedHandClose=false,oldProgress=0;
  for(let j=1;j<=30;j++){if(!ledger.restingStep(kid,id,j/100)){blockedHandClose=true;break;}oldProgress=j/100;}
  if(blockedHandClose){assert(keeper.progress===oldProgress,'failed pin step changed actual latch');for(let j=Math.round(oldProgress*100)-1;j>=0;j--)assert(ledger.restingStep(kid,id,j/100));}
  else{for(let j=29;j>=0;j--)assert(ledger.restingStep(kid,id,j/100));}
  // No closure while still held was counted. The regression is explicitly
  // logged if this native character has a palm conflict.
  console.log('HOLDING_HAND_LOCK_CHALLENGE',kid,blockedHandClose,oldProgress);
  const handParts=()=>allMeshes(n.handR.parent),measureHand=()=>n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)).map(o=>({part:o.name,w:test.measure(o)}));
  for(let j=0;j<=100;j++){const t=j/100,d=originalHand.clone().lerp(withdrawTo,t),curl=start.curl+(0.18-start.curl)*t;pose(a,opt,{point:d,worldQ:originalQ,curl});const hits=handParts().flatMap(o=>handAudit.test(o).hits.map(h=>({...h,part:o.name}))),pen=Math.max(...measureHand().flatMap(o=>[o.w.maxPenetration,o.w.reversePenetration]));assert(ledger.restingWitness(kid).ok,'actual resting original moved before pin closure');if(hits.length||pen>.0025){console.log('HAND_CLEAR_FAIL',JSON.stringify({kid,j,hits,pen}));throw Error('native hand did not leave the physical sheath cleanly');}retractFrames++;}
  assert(!test.hand(n,'R').ok,'hand still gripping during physical pin closure');
  for(let j=0;j<=100;j++){assert(ledger.restingStep(kid,id,j/100),'actual pin closure under clear hand failed');for(const o of pinMeshes){const k=pa.query(o,lastPin.get(o.uuid)||null,.0001);lastPin.set(o.uuid,k.now);assert(!k.hits.length,'physical retaining pin collided with original blade');}}
  assert(ledger.finishStow(kid,id));assert(ledger.verify(kid).ok&&ledger.verify(kid).storageSafe===true);assert(!ledger.handOccupied(id,'R'));
  cast.update(a,{...opt,kind:'idle',handTargetWorld:null});assert(ledger.verify(kid).ok);stows.push({key:kid,uuid:K.uuid,rigUUID:a.uuid,seat,bodyFrames,retractFrames,blockedHandClose,pinSamples:pinMeshes.length*101,frames,maxStep,stored:ledger.verify(kid)});
  console.log('STORED_RACK_KEY',JSON.stringify(stows.at(-1)));if(queued){const parking=worldFromLegal(queueX[i],.70);assert(parking,'real parking support absent');travel(a,parking,kid);}
 }

 }
 if(process.argv[2]==null||process.argv[2]==='all'){assert(rack.inventoryReady(),'six-key actual rack-release and custody not complete');assert.equal(new Set(ledger.rows().map(q=>q.keyUUID)).size,6);const key0=key(0),rig0=rigs[0],ownerParent=rig0.parent;key0.visible=false;assert(!ledger.inventoryValid(null,{requireAll:true}),'hidden true key cannot satisfy strict all inventory');key0.visible=true;assert(ledger.inventoryValid(null,{requireAll:true}));ownerParent.remove(rig0);assert(!ledger.verify('K1').ok,'detached original rig cannot satisfy stowed custody');ownerParent.add(rig0);rig0.updateWorldMatrix(true,true);assert(ledger.inventoryValid(null,{requireAll:true}));console.log('ALL_SIX_ORIGINALS',JSON.stringify({rows:ledger.rows(),results,stows,walkRecords,rack:rack.snapshot(),negative:{hidden:true,detachedRig:true},formal:false}));}process.exit(0);
},500);