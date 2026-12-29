/* Engineering-only continuation of the same physical double-key receipt fixture.
 * Same Game, same ledger, two originals, same Aye rig. No canonical first-call
 * assertion or all-roster formal gate. Explicit actual route & inventory checks. */
module.exports=function continueDouble({Q,T,V,assert,actual,controller,cast,root,key,oldKey,ledger,first,second,rf,face,insertionPole,limbs,envTest}){
 const ship=Q.ship,n=cast.native(root),stored={K1:ledger.verify('K1'),K3:ledger.verify('K3')};
 for(const f of ['voyage-interval-v42','voyage-white-route-data-v42','voyage-white-v42','voyage-dock-route-data-v42','voyage-series-v42'])require('./src/'+f+'.js');
 // Load the next real station only when it is actually reached. Do not
 // retain all construction indexes before the first departure.
 const opts={shipObj:Q.shipObj,whiteObj:Q.whiteObj,actors:Q.ppl,castFactory:cast,poseAt:t=>Q.shipPos({elapsed:t,variant:'v3'}),explicitDirectorFixture:true,hardware:(h,q)=>{
  const st=actual.currentState(),t=h.elapsed,local=h.dock?h.local:(t%180),cur=h.station;
  if(h.dock){if(cur>=2&&cur<=3&&!Q.st[cur-1].loaded)Q.loadStation(cur);Q.crewWindow61({...st,elapsed:t},true);Q.getShort()?.update('v3',cur,local);
   for(let i=0;i<3;i++){const a=Q.st[i],active=i+1===cur;if(!a?.loaded)continue;a.mooring?.update(active,local);a.m.passenger?.setAuthorized?.(active);
    a.m.update?.({...st,activeStation:cur,station:cur,dockProgress:active?Math.min(1,local/3.8,(30-local)/3.5):0,active,route:st.correctRoute==='up'?'upper':'lower',selected:null,locked:false,solved:!!st.solved[i],keyProgress:0,evidence:0},t);
   }
  }else{Q.crewWindow61({elapsed:-15+2*h.wing,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',0,30);}
  if(!h.watergateOwnsDoor)Q.shipObj.animation.setPassengerGateProgress(h.door);
  for(const d of Q.darkboxes)d.parts.cell.setCellEntry(h.cell);
 },whiteTick:()=>{},whiteConnected:()=>false};
 const C=EP07VoyageSeriesV42.create(T,opts);assert(C.ok,C.reason);C.start();
 let t=actual.elapsed,q=C.sample(t),row=q.rows.find(r=>r.id===root.name);
 const p0=root.getWorldPosition(V()),yaw0=root.rotation.y;
 assert(row.rigUUID===root.uuid&&row.face===face&&row.foot.distanceTo(p0)<.008,'actual receiver foot mismatches continuous dock route '+JSON.stringify({current:ship.worldToLocal(p0.clone()).toArray(),planned:row.local,delta:row.foot.distanceTo(p0)}));
 // Close the pose boundary physically instead of snapping the hand from
 // just-released pocket to the walking/idle rest pose. An intermediate
 // collision or a late departure blocks the continuation.
 const getHand=s=>{const h=n[s==='R'?'handR':'handL'];return {point:h.getWorldPosition(V()),worldQ:h.parent.getWorldQuaternion(new T.Quaternion()),curl:n[s==='R'?'foldR':'foldL'].rotation.x};};
 const initial={L:getHand('L'),R:getHand('R')},idle={position:p0.clone(),yaw:yaw0,layer:face,kind:'idle',time:195,force:true,visible:true};
 cast.update(root,idle);const target={L:getHand('L'),R:getHand('R')};
 const smooth=u=>u*u*(3-2*u),neutralPole=V(-.31,-.103,-1).normalize();
 const keeperGeometry=[];for(const keeper of [first,second])keeper.group.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position)keeperGeometry.push(o);});
 const clip=new T.Box3(V(-.75,.45,-.35),V(.75,1.7,.85));
 function verifyStores(){for(const [id,k,keeper] of [['K1',key,second],['K3',oldKey,first]]){const w=ledger.verify(id);assert(w.ok&&w.storageSafe&&w.keyUUID===stored[id].keyUUID&&w.rigUUID===root.uuid&&k.parent===keeper.group&&k.visible,'actual key custody lost at '+actual.elapsed);}}
 function resetPose(){EP07NativeGraspV41.solve(T,cast,root,{...idle,kind:'hold',amount:1,handTargetsWorld:{L:initial.L.point,R:initial.R.point}},{L:initial.L,R:{...initial.R,elbowPole:insertionPole}});verifyStores();}
 const path=(a,b,points,u)=>{const arr=[a,...points,b],x=Math.min(arr.length-1-1e-10,u*(arr.length-1)),i=Math.floor(x);return arr[i].clone().lerp(arr[Math.min(i+1,arr.length-1)],smooth(x-i));};
 function poseIdle(u,points){
  const hands={};for(const h of ['L','R'])hands[h]={point:path(initial[h].point,target[h].point,points[h],u),worldQ:initial[h].worldQ.clone().slerp(target[h].worldQ,u),curl:T.MathUtils.lerp(initial[h].curl,target[h].curl,u)};
  if(u<1)hands.R.elbowPole=insertionPole.clone().lerp(neutralPole,u).normalize();
  EP07NativeGraspV41.solve(T,cast,root,{...idle,kind:'hold',amount:1-u,handTargetsWorld:{L:hands.L.point,R:hands.R.point}},hands);verifyStores();
  const fixtureAudit=EP07KeyLimbV40.create(T,{root,meshes:keeperGeometry,clip,step:.035});
  for(const limb of limbs){const f=fixtureAudit.test(limb).hits,e=envTest.test(limb).hits;if(f.length||e.length)return {part:limb.name,fixture:f,environment:e};}
  return null;
 }
 // Rehearse actual native pose candidates without changing the clock, score
 // or ledger. This is explicit path planning, not hidden gameplay. Then
 // restore the exact accepted start pose and replay only a fully clear path.
 const P=p=>root.localToWorld(V(...p)),choices=[
  {L:[P([.28,.91,.32])],R:[P([.04,1.22,.42]),P([-.30,1.18,.33]),P([-.29,.95,.22])]},
  {L:[],R:[]},
  {L:[P([.26,.92,.27])],R:[P([.02,1.13,.39]),P([-.26,1.02,.32])]},
  {L:[P([.27,.97,.33])],R:[P([.08,1.13,.42]),P([-.34,1.1,.31]),P([-.33,.88,.20])]}
 ];
 let selected=null;for(const points of choices){resetPose();let failure=null;for(let i=0;i<=60;i++){const h=poseIdle(i/60,points);if(h){failure={i,h};break;}}if(!failure){selected=points;break;}console.log('IDLE_BLEND_REJECT',JSON.stringify(failure));}
 assert(selected,'none of the actual post-receipt hand-to-walk paths cleared both stored originals and hull');resetPose();
 for(let i=0;i<=60;i++){const h=poseIdle(i/60,selected);assert(!h,'replayed stationary departure preparation failed');actual.advance(.016);t=actual.elapsed;}
 assert(t<24.50,'secure two original keys were too late for real dock withdrawal');
 // Same Aye native rig with exact key attachments, from actual receiving
 // stance through retreat, dock departure, both voyage intervals and
 // Aye's S2→S3 real water-surface rotation. Other unissued keys are outside
 // this fixture; no all-inventory formal gate.
 const clothing=[];root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===first.group||a===second.group)return;clothing.push(o);});
 let prev=root.getWorldPosition(V()),prevLocal=ship.worldToLocal(prev.clone()),lastFace=face,faceSwitches=0,total=0,checks=0,stageFrames={},maxStep=0,collisions=[],maxRelativeStep=0;
 const cachedBounds=new WeakMap();
 function bounds(o,keeper){const g=o.geometry,v=g.attributes.position.version;if(!g.boundingBox||cachedBounds.get(g)!==v){g.computeBoundingBox();cachedBounds.set(g,v);}return g.boundingBox.clone().applyMatrix4(keeper.group.matrixWorld.clone().invert().multiply(o.matrixWorld));}
 const start=t,frames=Math.ceil((360-start)*30);
 for(let i=0;i<=frames;i++){const next=Math.min(360,start+i/30);if(next>actual.elapsed)actual.advance(next-actual.elapsed);q=C.sample(next);assert(q?.ok,q?.blocked);row=q.rows.find(r=>r.id===root.name);
  // The tracked actual holder is sampled every 30 Hz. Other twelve
  // roles follow the same certified route, updated at 5 Hz outside this
  // local two-key custody audit; the user-facing route remains unmodified.
  if(i%6===0||i===frames)C.apply(q);
  else {
   // Physical bridge/door hardware still updates on every native sample.
   // Only non-inventory actors' animation updates are decimated.
   if(q.hardware)opts.hardware(q.hardware.dock?q.hardware:{...q.hardware,dock:false,station:q.station,visit:q.visit,elapsed:next},q);
  }
  if(i%6!==0&&i!==frames&&row.quaternion){cast.update(root,{position:row.foot,kind:row.kind,time:row.kind==='walk'?row.gaitTime:q.t,amount:row.amount??1,force:row.airborne,visible:true,layer:row.face,yaw:0,motionPosition:V(...row.local),motionFrame:ship.uuid});root.quaternion.copy(row.quaternion);}
  else if(i%6!==0&&i!==frames)cast.update(root,{position:row.foot,layer:row.face,yaw:ship.rotation.y+row.yaw,kind:row.kind,time:row.gaitTime,amount:row.amount,visible:true,motionPosition:V(...row.local),motionFrame:ship.uuid});
  root.updateWorldMatrix(true,true);assert(row.rigUUID===root.uuid);
  const worldP=root.getWorldPosition(V()),localP=ship.worldToLocal(worldP.clone());maxStep=Math.max(maxStep,worldP.distanceTo(prev));maxRelativeStep=Math.max(maxRelativeStep,localP.distanceTo(prevLocal));prev=worldP;prevLocal=localP;
  assert(worldP.distanceTo(row.foot)<.015,'actual root missed validated route '+next);if(row.face!==lastFace){faceSwitches++;lastFace=row.face;}
  verifyStores();total++;stageFrames[q.stage]=(stageFrames[q.stage]||0)+1;
  for(const [id,k,keeper] of [['K1',key,second],['K3',oldKey,first]]){const blade=k.getObjectByName('Key.unique_cut_alloy'),bb=bounds(blade,keeper),near=clothing.filter(o=>o.visible&&bounds(o,keeper).intersectsBox(bb));if(near.length){const test=EP07KeyLimbV40.create(T,{root:keeper.group,meshes:[blade],clip:bb.clone().expandByScalar(.006),step:.025});
    for(const limb of near){checks++;const h=test.test(limb).hits;if(h.length)collisions.push({id,at:next,stage:q.stage,part:limb.name,hits:h});}
   }
   const parts=[];keeper.group.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position)parts.push(o);});
   const groupB=new T.Box3();for(const o of parts)groupB.union(bounds(o,keeper));
   const close=limbs.filter(o=>o.visible&&bounds(o,keeper).intersectsBox(groupB));
   if(close.length){const audit=EP07KeyLimbV40.create(T,{root:keeper.group,meshes:parts,clip:groupB.clone().expandByScalar(.006),step:.025});for(const o of close){checks++;const h=audit.test(o).hits;if(h.length)collisions.push({id,at:next,stage:q.stage,part:o.name,kind:'keeper-vs-limb',hits:h});}}
  }
  if(i%300===0){if(typeof global.gc==='function')global.gc();console.log('V47_VOYAGE_PROGRESS',JSON.stringify({i,clock:actual.elapsed,checks,stage:q.stage,heap:Math.round(process.memoryUsage().heapUsed/1048576)}));}
  if(collisions.length){console.log('DOUBLE_CARRY_FAIL',JSON.stringify({total,collisions:collisions.slice(0,4)}));throw Error('same-rig two-key voyage hit actual clothing');}
 }
 assert.equal(faceSwitches,1);assert.equal(lastFace,'upper');assert.equal(actual.currentState().keysCount,1);
 console.log('SAME_LEDGER_TWO_KEYS_VOYAGE',JSON.stringify({start,end:actual.elapsed,total,checks,faceSwitches,lastFace,maxStep,maxRelativeStep,stageFrames,rows:[ledger.verify('K1'),ledger.verify('K3')],sameRig:root.uuid,formal:false,canonical:false}));
 return {C,q,row,opts};
};
