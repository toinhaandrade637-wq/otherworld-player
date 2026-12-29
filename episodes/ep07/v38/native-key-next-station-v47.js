/* Isolated continuation from the same Aye, ledger, and two actual carried
 * keys after an already measured S1→S3 route. Never awards a receipt by
 * inventory manipulation. This retrieves K3 only if the real lock opens
 * and the same original hand contacts and moves the original object. */
module.exports=function retrieveK3({Q,T,V,assert,actual,cast,root,key,oldKey,ledger,first,second,voyage}){
 const {C,opts}=voyage,ship=Q.ship,room=Q.darkboxes[0],n=cast.native(root),face='upper',oldId='K3',oldUUID=oldKey.uuid,receivedUUID=key.uuid;
 assert.equal(actual.currentState().station,3);assert(ledger.verify('K3').storageSafe&&ledger.verify('K1').storageSafe);
 const W=p=>room.group.localToWorld(V(...p)),A=W([0,0,0]),p0=root.getWorldPosition(V()),source=W([-.12,0,.60]),yaw=Math.atan2(A.x-W([0,0,.67]).x,A.z-W([0,0,.67]).z),yaw0=root.rotation.y;
 const nav=EP07FreeShipNav.create(T,Q.shipObj,'A',{darkboxes:Q.darkboxes,receiverStage:Q.getReceiving(),receiverShort:Q.getShort()});
 // S3 native endpoints were independently measured after this test's
 // voyage object had already started. At the start of the new stop the
 // receiving rigs have not yet departed their common old/new path origin.
 // Use the verified shorter tail for those two actual identities; no actor
 // jumps to the new window and no route is changed mid-approach.
 require('./s3-native-dock-overrides-test-v46.js');
 const RM=EP07ActorRouteMotion,corrected={};for(const [id,k] of [['orig:zhou','3-B-Original'],['mirror:zhou','3-A-Mirror']]){const route=RM.routeFromSamples(EP07VoyageDockRouteData[k]),timing=RM.timing(route.length,1.65,.25),f1=RM.sample(route,route.length,false,.86).yaw;corrected[id]={route,timing,f1};}
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);},angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(u);
 function rowsFor(q,t){const u=t-360;if(u<4.25||u>22.8)return q.rows;
  return q.rows.map(r=>{const c=corrected[r.id];if(!c)return r;const dt=Math.min(c.timing.duration,Math.max(0,u-4.25)),d=c.timing.measure(dt),sample=RM.sample(c.route,d,false,.86),workYaw=Math.PI,turnTime=Math.max(.24,1.5*Math.abs(Math.atan2(Math.sin(workYaw-c.f1),Math.cos(workYaw-c.f1)))/2.85),yaw=angle(sample.yaw,workYaw,1-(c.timing.duration-dt)/Math.min(c.timing.duration,turnTime)),walking=dt<c.timing.duration;
   return {...r,local:sample.position.slice(),foot:ship.localToWorld(V(...sample.position)),yaw,kind:walking?'walk':'idle',amount:walking?ease(c.timing.velocity(dt)/.35):1,gaitTime:d/1.1};
  });
 }

 function state(){const t=actual.elapsed,q=C.sample(t);assert(q.ok);opts.hardware(q.hardware,q);
  // Other native participants follow their already validated stop routes;
  // Aye is the sole rig currently under the physical inventory controller.
  for(const row of rowsFor(q,t)){if(row.id===root.name)continue;const r=Q.ppl.find(a=>a.name===row.id);cast.update(r,{position:row.foot,layer:row.face,yaw:ship.rotation.y+row.yaw,kind:row.kind,time:row.gaitTime,amount:row.amount,visible:true,motionPosition:V(...row.local),motionFrame:ship.uuid});}
 }
 function verifyBoth(){assert(ledger.verify('K1').ok&&ledger.verify('K1').storageSafe&&ledger.verify('K1').keyUUID===receivedUUID&&key.parent===second.group);}
 function verifyOld(){const w=ledger.verify('K3');assert(w.ok&&w.keyUUID===oldUUID&&w.rigUUID===root.uuid&&oldKey.parent===first.group&&w.storageSafe);}
 const smooth=u=>u*u*(3-2*u),getHand=h=>{const x=n[h==='R'?'handR':'handL'];return{point:x.getWorldPosition(V()),worldQ:x.parent.getWorldQuaternion(new T.Quaternion()),curl:n[h==='R'?'foldR':'foldL'].rotation.x};};
 // From the known source staging mark to the physical slot stance, on
 // actual support, same shoes and rig; never teleport to the test mark.
 assert(p0.distanceTo(source)<.25,'source route mark too far from actual slot stance');
 for(let i=1;i<=30;i++){const u=smooth(i/30),foot=p0.clone().lerp(source,u),dyaw=Math.atan2(Math.sin(yaw-yaw0),Math.cos(yaw-yaw0));
  cast.update(root,{position:foot,yaw:yaw0+dyaw*u,layer:face,kind:'walk',time:u*.25,amount:Math.sin(Math.PI*u)*.5,visible:true,force:true,motionPosition:ship.worldToLocal(foot.clone()),motionFrame:ship.uuid});
  const h=nav.nav.support(EP07Walk.vec(...foot.toArray()),face,'ship',.25);assert(h,'actual sender step lacks floor');verifyBoth();verifyOld();actual.advance(.016);state();
 }
 const oldBlade=oldKey.getObjectByName('Key.unique_cut_alloy'),contact=EP07KeyContactV40.create(T,oldBlade),pose={position:source,yaw,layer:face,kind:'hold',time:195,force:true,visible:true};
 const all=[];root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let x=o;x;x=x.parent)if(x===oldKey)return;all.push(o);});
 const arms=all.filter(o=>/cuff|sleeve|palm|fingers|upper arm|forearm/.test(o.name)),rp=n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name));
 const fixtureMeshes=[];for(const keeper of [first,second])keeper.group.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;for(let p=o;p;p=p.parent)if(p===oldKey)return;fixtureMeshes.push(o);});
 const clip=new T.Box3(V(-.75,.45,-.35),V(.75,1.73,.85)),bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld));};
 let sampled=0;
 function armClear(allowKeyContact=false){
  const F=EP07KeyLimbV40.create(T,{root,meshes:fixtureMeshes,clip,step:.025}),keyB=bounds(oldBlade),K=EP07KeyLimbV40.create(T,{root,meshes:[oldBlade],clip:keyB.clone().expandByScalar(.01),step:.025});
  for(const o of arms){const f=F.test(o).hits;assert(!f.length,'actual fixture collides '+o.name+' '+JSON.stringify(f));if(!bounds(o).intersectsBox(keyB))continue;const hits=K.test(o).hits;if(allowKeyContact&&rp.includes(o)){const p=contact.measure(o);assert(Math.max(p.maxPenetration,p.reversePenetration)<=.0025,'actual grip buries key');continue;}assert(!hits.length,'actual K3 collides '+o.name);}
  verifyBoth();sampled++;
 }
 // Real S3 cabin surfaces, not only the two pocket fixtures. The V46
 // left rest point was inside an actual steel/cabinet mesh at this stance;
 // hold it slightly higher and keep both actual arms clear during retrieval.
 const env=[],box=new T.Box3(V(-1.15,.3,-.7),V(1.15,2.1,1.15)),invRoot=root.matrixWorld.clone().invert(),seen=new Set();
 for(const group of [ship,Q.st[2].mg])group.traverseVisible(o=>{if(seen.has(o)||!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===root||/^orig:|^mirror:/.test(a.name)||/shadow|contact|director_only/.test(a.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(invRoot.clone().multiply(o.matrixWorld)).intersectsBox(box)){env.push(o);seen.add(o);}});
 const E=EP07KeyLimbV40.create(T,{root,meshes:env,clip:box,step:.075});
 function retrievalClear(sk=false){armClear(sk);const k=E.test(oldBlade).hits;assert(!k.length,'actual retrieved alloy hits cabin '+JSON.stringify(k));for(const o of arms){const h=E.test(o).hits;assert(!h.length,'actual S3 retrieval cabin collision '+o.name+' '+JSON.stringify(h));}}
 // Keep the forearms away from the pockets while changing body pose.

 const before={L:getHand('L'),R:getHand('R')},w=p=>root.localToWorld(V(...p));
 const stanceChoices=[
  {L:[.24,.96,.28],lmid:null,rmid:null},
  {L:[.24,.96,.28],lmid:[.26,1.13,.17],rmid:[-.24,1.15,.22]},
  {L:[.19,1.04,.22],lmid:[.24,1.12,.17],rmid:[-.26,1.16,.26]},
  {L:[.29,1.04,.28],lmid:[.31,1.14,.15],rmid:[-.29,1.13,.28]}
 ];
 function stepPoint(a,b,m,u){if(!m)return a.clone().lerp(b,u);return u<.5?a.clone().lerp(w(m),smooth(u*2)):w(m).lerp(b,smooth((u-.5)*2));}
 function resetHold(){EP07NativeGraspV41.solve(T,cast,root,{...pose,kind:'walk',time:.25,amount:0,handTargetsWorld:{L:before.L.point,R:before.R.point}},{L:before.L,R:before.R});verifyBoth();verifyOld();}
 function stance(c,clock){for(let i=1;i<=32;i++){const u=smooth(i/32);cast.update(root,{...pose,amount:u});const gr=EP07NativeGraspV41.plate(T,oldKey),safeR={point:gr.point.clone().addScaledVector(V(0,0,1).transformDirection(first.group.matrixWorld),.17),worldQ:gr.worldQ,curl:.18},L={point:stepPoint(before.L.point,w(c.L),c.lmid,u),worldQ:before.L.worldQ,curl:T.MathUtils.lerp(before.L.curl,.18,u)},R={point:stepPoint(before.R.point,safeR.point,c.rmid,u),worldQ:before.R.worldQ.clone().slerp(safeR.worldQ,u),curl:T.MathUtils.lerp(before.R.curl,.18,u)};
   EP07NativeGraspV41.solve(T,cast,root,{...pose,amount:u,handTargetsWorld:{L:L.point,R:R.point}},{L,R});retrievalClear();verifyOld();if(clock){actual.advance(.016);state();}}
 }
 let stancePath=null;for(const c of stanceChoices){resetHold();try{stance(c,false);stancePath=c;break;}catch(e){console.log('V47_S3_RETRIEVAL_STANCE_REJECT',JSON.stringify({choice:c,reason:String(e).slice(0,950)}));}}
 assert(stancePath,'no actual clear S3 retrieval stance');resetHold();sampled=0;stance(stancePath,true);console.log('V47_S3_RETRIEVAL_STANCE',JSON.stringify({clock:actual.elapsed,choice:stancePath}));
 assert(!ledger.retrieve('K3',root.name,'R'),'closed physical pin must block extraction');
 assert(ledger.beginUnseal('K3',root.name));assert(!ledger.restingStep('K3',root.name,.5));assert(!ledger.inventoryValid());
 for(let i=100;i>=0;i--){assert(ledger.restingStep('K3',root.name,i/100),'actual keeper pin cannot withdraw through hand or alloy');assert(ledger.restingWitness('K3').ok);verifyBoth();actual.advance(.010);state();}
 const g=EP07NativeGraspV41.plate(T,oldKey),start=getHand('R'),left=getHand('L');
 for(let i=0;i<=80;i++){const u=smooth(i/80),R={point:start.point.clone().lerp(g.point,u),worldQ:start.worldQ.clone().slerp(g.worldQ,u),curl:T.MathUtils.lerp(start.curl,1.05,u)};EP07NativeGraspV41.solve(T,cast,root,{...pose,handTargetsWorld:{L:left.point,R:R.point}},{L:left,R});retrievalClear(true);assert(ledger.restingWitness('K3').ok);actual.advance(.010);state();}
 assert(contact.hand(n,'R').ok&&ledger.retrieve('K3',root.name,'R'),'actual opened ring must be gripped and removed by owner');
 assert(ledger.verify('K3').ok&&ledger.verify('K3').keyUUID===oldUUID&&ledger.verify('K3').holderId===root.name&&oldKey.parent===n.handR.parent);
 const frame=new T.Matrix4().compose(oldKey.position,oldKey.quaternion,oldKey.scale),from=oldKey.getWorldPosition(V()),q=oldKey.getWorldQuaternion(new T.Quaternion()),lift=V(0,1,0).transformDirection(first.group.matrixWorld);
 for(let i=0;i<=80;i++){const u=smooth(i/80),P=from.clone().addScaledVector(lift,.13*u),H=new T.Matrix4().compose(P,q,V(1,1,1)).multiply(frame.clone().invert()),m=n.handR.position.clone().applyMatrix4(H),hq=new T.Quaternion();H.decompose(V(),hq,V());
  EP07NativeGraspV41.solve(T,cast,root,{...pose,handTargetsWorld:{L:left.point,R:m}},{L:left,R:{point:m,worldQ:hq,curl:1.05}});retrievalClear(true);assert(ledger.verify('K3').ok&&oldKey.getWorldPosition(V()).distanceTo(P)<.003,'actual extraction path unproven');actual.advance(.010);state();
 }
 assert(ledger.handOccupied(root.name,'R')&&!ledger.handOccupied(root.name,'L'));assert(first.occupied===null);
 console.log('SAME_ORIGINAL_K3_RETRIEVED_S3',JSON.stringify({clock:actual.elapsed,sampled,key3:ledger.verify('K3'),key1:ledger.verify('K1'),sameRig:root.uuid,formal:false,canonical:false}));
 return {C,opts,source,yaw,room,pose,nav,contact,armClear,frame,left,rowsFor};
};
