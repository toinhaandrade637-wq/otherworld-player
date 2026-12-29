/* Continue the same engineering Game/ledger/rig, after real S3 extraction.
 * No new original issuance, no copied keys, no replay select or score.
 * Candidate poses are checked on actual assets before clocked replay. */
module.exports=function transferK3({Q,T,V,assert,actual,cast,root,key,oldKey,ledger,first,second,retrieved}){
 const {C,opts,source,yaw,room,pose,nav,contact,armClear,frame,left,rowsFor}=retrieved,ship=Q.ship,stationId=3,n=cast.native(root),blade=oldKey.getObjectByName('Key.unique_cut_alloy'),oldUUID=oldKey.uuid,newUUID=key.uuid,scene=(()=>{let r=ship;while(r.parent)r=r.parent;return r;})();

 function safeOther(){const a=ledger.verify('K1');assert(a.ok&&a.storageSafe&&a.keyUUID===newUUID&&a.holderId===root.name&&key.parent===second.group);}
 function held(){const a=ledger.verify('K3');assert(a.ok&&a.keyUUID===oldUUID&&a.holderId===root.name&&a.hand==='R'&&oldKey.parent===n.handR.parent);safeOther();}
 held();const W=p=>room.group.localToWorld(V(...p)),A=W([0,0,0]),Y=W([0,1,0]).sub(A).normalize(),Z=W([0,0,1]).sub(A).normalize(),X=Y.clone().cross(Z).normalize(),desiredQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),ring=oldKey.getObjectByName('key.grip'),end=room.anchors.keySlot.getWorldPosition(V()).addScaledVector(Y,.117),rootQ=root.getWorldQuaternion(new T.Quaternion()),WP=p=>root.localToWorld(p.clone()),LP=p=>root.worldToLocal(p.clone()),QW=q=>rootQ.clone().multiply(q),lq=q=>rootQ.clone().invert().multiply(q),s0=LP(ring.getWorldPosition(V())),q0=lq(oldKey.getWorldQuaternion(new T.Quaternion())),s1=LP(end),q1=lq(desiredQ),smooth=u=>u*u*(3-2*u);
 const byId=new Map(Q.ppl.map(r=>[r.name,r]));
 const tickOthers=dt=>{actual.advance(dt);const t=actual.elapsed,q=C.sample(t);assert(q.ok);opts.hardware(q.hardware,q);for(const row of rowsFor(q,t)){if(row.id===root.name)continue;const r=byId.get(row.id);cast.update(r,{position:row.foot,layer:row.face,yaw:ship.rotation.y+row.yaw,kind:row.kind,time:row.gaitTime,amount:row.amount,visible:true,motionPosition:V(...row.local),motionFrame:ship.uuid});}safeOther();};
 function curvePoint(a,b,mid,u){const pts=[a,...mid,b],x=Math.min(pts.length-1-1e-10,u*(pts.length-1)),i=Math.floor(x);return pts[i].clone().lerp(pts[Math.min(i+1,pts.length-1)],smooth(x-i));}
 function approachArcs(actor,a,b){const aa=actor.worldToLocal(a.clone()),bb=actor.worldToLocal(b.clone()),mid=aa.clone().lerp(bb,.5);return [[],[actor.localToWorld(mid.clone().add(V(0,.12,-.075)))],[actor.localToWorld(mid.clone().add(V(0,.18,.04)))],[actor.localToWorld(mid.clone().add(V(.055,.13,-.08)))]];}
 const longRot=(a,b,u)=>{const B=b.clone();if(a.dot(B)>0)B.set(-B.x,-B.y,-B.z,-B.w);const t=Math.acos(Math.min(1,Math.max(-1,a.dot(B)))),s=Math.sin(t),p=Math.sin((1-u)*t)/s,q=Math.sin(u*t)/s;return new T.Quaternion(a.x*p+B.x*q,a.y*p+B.y*q,a.z*p+B.z*q,a.w*p+B.w*q).normalize();};
 const clip=new T.Box3(V(-1.15,.3,-.7),V(1.15,2.1,1.15)),body=[],arms=[],env=[],rp=n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)),lp=n.handL.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name));
 root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===oldKey)return;if(!rp.includes(o))body.push(o);if(/cuff|sleeve|palm|fingers|upper arm|forearm/.test(o.name))arms.push(o);});
 function collectEnv(actor,box){const inv=actor.matrixWorld.clone().invert(),out=[],seen=new Set();for(const g of [ship,Q.st[2].mg])g.traverseVisible(o=>{if(seen.has(o)||!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===actor||a===oldKey||/^orig:|^mirror:/.test(a.name)||/shadow|contact|director_only/.test(a.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(box)){out.push(o);seen.add(o);}});return out;}
 const envTest=EP07KeyLimbV40.create(T,{root,meshes:collectEnv(root,clip),clip,step:.075}),bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld));};
 function sourceClear(allowSkin=null,full=true){armClear(true);
  const bb=bounds(blade),K=EP07KeyLimbV40.create(T,{root,meshes:[blade],clip:bb.clone().expandByScalar(.007),step:.025});
  for(const o of body){if(!bounds(o).intersectsBox(bb))continue;const h=K.test(o).hits;if(h.length)throw Error('K3 body '+o.name+': '+JSON.stringify(h));}
  const k=envTest.test(blade).hits;if(k.length)throw Error('K3 actual environment '+JSON.stringify(k));
  if(full){const allow=Array.isArray(allowSkin)?allowSkin:allowSkin?[allowSkin]:[],E=allow.length?EP07KeyLimbV40.create(T,{root,meshes:collectEnv(root,clip),clip,step:.075}):envTest;
   for(const o of arms)for(const h of E.test(o).hits){const a=allow.find(x=>h.uuid===x.mesh.uuid);if(a&&lp.includes(o)){const m=a.test.measure(o);if(Math.max(m.maxPenetration,m.reversePenetration)<=.0025)continue;}throw Error('source real limb '+o.name+': '+JSON.stringify(h));}
  }
 }
 function poseKey(P,Qk,pole=null,L=left,full=true){const wq=QW(Qk),p=WP(P).sub(ring.position.clone().applyQuaternion(wq)),H=new T.Matrix4().compose(p,wq,V(1,1,1)).multiply(frame.clone().invert()),point=n.handR.position.clone().applyMatrix4(H),worldQ=new T.Quaternion();H.decompose(V(),worldQ,V());EP07NativeGraspV41.solve(T,cast,root,{...pose,handTargetsWorld:{L:L.point,R:point}},{L,R:{point,worldQ,curl:1.05,elbowPole:pole}});held();sourceClear(null,full);assert(oldKey.getWorldPosition(V()).distanceTo(p)<.003&&oldKey.getWorldQuaternion(new T.Quaternion()).angleTo(wq)<.012);}
 let selected=null;
 const candidates=[{p:[-.25,1.14,.22],long:true},{p:[-.25,1.14,.28],long:true},{p:[-.27,1.24,.28],long:true},{p:[-.15,1.35,.27],long:true}];
 const def=V(-.96,-.76,-.36).normalize(),poles=[null,V(-1,-.6,1).normalize(),V(-1,-.1,.5).normalize(),V(-1,-.6,-1).normalize()];
 function path(c,doClock=false){const P=V(...c.p);let f=0;function part(P0,Q0,P1,Q1,N,long=false,pole=null){for(let i=1;i<=N;i++){const u=smooth(i/N),p= pole?def.clone().lerp(pole,Math.sin(Math.PI*u)).normalize():null;poseKey(P0.clone().lerp(P1,u),long?longRot(Q0,Q1,u):Q0.clone().slerp(Q1,u),p,left,true);f++;if(doClock)tickOthers(.010);}}
  poseKey(s0,q0);part(s0,q0,P,q0,doClock?50:30,false);part(P,q0,P,q1,doClock?100:60,c.long,c.pole);part(P,q1,s1,q1,doClock?80:50,false);return f;
 }
 for(const c of candidates){for(const pole of poles){const a={...c,pole};try{path(a,false);selected=a;break;}catch(e){console.log('S3_K3_PREP_CANDIDATE_REJECT',JSON.stringify({p:c.p,pole:pole?.toArray()||null,reason:String(e).slice(0,750)}));}}
  if(selected)break;}
 assert(selected,'no whole physical recovered-key preparation path');const prepFrames=path(selected,true);console.log('S3_K3_REAL_SOURCE_PREP',JSON.stringify({clock:actual.elapsed,prepFrames,selected:{p:selected.p,long:selected.long,pole:selected.pole?.toArray()||null},sameKey:oldUUID,holder:root.name,rig:root.uuid}));
 assert(actual.elapsed<368.5,'source prep exceeded early receiving window');
 while(actual.elapsed<366.45-1e-7)tickOthers(Math.min(.02,366.45-actual.elapsed));
 const receiver=byId.get('orig:zhou'),mirror=byId.get('mirror:zhou'),q=C.sample(actual.elapsed),rr=rowsFor(q,actual.elapsed).find(x=>x.id===receiver.name),mr=rowsFor(q,actual.elapsed).find(x=>x.id===mirror.name);
 assert(rr.face==='lower'&&mr.face==='upper');assert(receiver.getWorldPosition(V()).distanceTo(rr.foot)<.008&&mirror.getWorldPosition(V()).distanceTo(mr.foot)<.008);
 const grips=EP07RecipientGripsV41.install(T,{ship:Q.shipObj,transfer:Q.centralTransfer});
 function receiverGrip(actor,row,circuit){
  const hw=grips.get(row.face,circuit),knob=hw.knob,test=EP07KeyContactV40.create(T,knob),nr=cast.native(actor),base=actor.getWorldPosition(V()),ay=actor.rotation.y,start={point:nr.handL.getWorldPosition(V()),worldQ:nr.handL.parent.getWorldQuaternion(new T.Quaternion()),curl:nr.foldL.rotation.x},parts=[],skin=nr.handL.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name)),cl=new T.Box3(V(-1.15,0,-.75),V(1.15,2.0,1.0)),opt={position:base,yaw:ay,layer:row.face,kind:'hold',time:195,force:true,visible:true};
  actor.traverseVisible(o=>{if(o.isMesh&&/cuff|sleeve|palm|fingers|upper arm|forearm/.test(o.name))parts.push(o);});
  const E=EP07KeyLimbV40.create(T,{root:actor,meshes:collectEnv(actor,cl),clip:cl,step:.075});
  function clear(L,u){EP07NativeGraspV41.solve(T,cast,actor,{...opt,amount:u,handTargetsWorld:{L:L.point}},{L});for(const o of parts)for(const h of E.test(o).hits){if(h.uuid===knob.uuid&&skin.includes(o)){const m=test.measure(o);if(Math.max(m.maxPenetration,m.reversePenetration)<=.0025)continue;}throw Error('actual recipient '+o.name+' '+JSON.stringify(h));}}
  function pth(L,arc,clock){for(let j=0;j<=60;j++){const u=j/60,a={point:curvePoint(start.point,L.point,arc,u),worldQ:start.worldQ.clone().slerp(L.worldQ,smooth(u)),curl:u<.70?T.MathUtils.lerp(start.curl,.18,smooth(Math.min(1,u/.25))):T.MathUtils.lerp(.18,L.curl,smooth((u-.70)/.30))};clear(a,smooth(u));if(clock)actual.advance(.010);}assert(test.hand(nr,'L').ok&&cast.contactError(actor,hw.anchor.getWorldPosition(V()),'L')<=.035);}
  let chosen=null;for(const angle of [0,15,30,45,60,-15,-30,-45,90,120,150,-150,-90]){const L=EP07NativeGraspV41.cylinder(T,knob,{angle});for(const arc of approachArcs(actor,start.point,L.point)){try{pth(L,arc,false);chosen={L,angle,arc};break;}catch(e){if(angle===0&&arc.length===0)console.log('S3_RECEIVER_GRIP_REJECT',actor.name,String(e).slice(0,900));}}if(chosen)break;}
  assert(chosen,'no native recipient grip '+actor.name);pth(chosen.L,chosen.arc,true);console.log('S3_REAL_RECIPIENT_GRIP',JSON.stringify({id:actor.name,face:row.face,angle:chosen.angle,actualFoot:ship.worldToLocal(base.clone()).toArray(),knob:knob.uuid}));return{hw,knob,test};
 }
 const rw=receiverGrip(receiver,rr,'original'),mw=receiverGrip(mirror,mr,'mirror');
 held();safeOther();assert(rw.test.hand(cast.native(receiver),'L').ok&&mw.test.hand(cast.native(mirror),'L').ok);console.log('S3_V47_TWO_RECEIVER_GRIPS_READY',JSON.stringify({clock:actual.elapsed,source:ledger.verify('K3').keyUUID,K1:ledger.verify('K1').keyUUID,formal:false}));
};
