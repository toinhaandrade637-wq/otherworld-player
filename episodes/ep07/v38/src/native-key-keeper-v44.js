/* Visible personal key scabbard + actual captive pin through alloy ring.
 * Creative prop support per script's personal pocket handling. It never
 * clones, scales, hides, or teleports keys; an actual grip and slot geometry
 * must be proved independently by the ledger. No full formal certification.
 */
(function(G){'use strict';
const installed=new WeakMap();
function install(T,{rig,side='right'}={}){
 if(!rig?.isObject3D||!['right','left'].includes(side))return null;
 let record=installed.get(rig);if(!record){record=new Map();installed.set(rig,record);}if(record.has(side))return record.get(side);
 const chest=rig.getObjectByName('chest'),jacket=chest?.children.find(o=>o.isMesh&&/\/jacket$/.test(o.name));
 if(!chest||!jacket)return null;
 chest.updateWorldMatrix(true,true);const V=(...x)=>new T.Vector3(...x),S=chest.getWorldScale(V()),sg=side==='right'?-1:1;
 // Actual coat surface, not a guessed storage transform. A woven mounting
 // backplate bears on the real torso at this ray hit; metres stay uniform
 // even though native character rigs differ in height.
 const ray=new T.Raycaster(chest.localToWorld(V(sg*.080,.145,.55)),V(0,0,-1).transformDirection(chest.matrixWorld),.001,.70),hit=ray.intersectObject(jacket,false)[0];if(!hit)return null;
 const mount=chest.worldToLocal(hit.point.clone()),g=new T.Group();g.name='EP07 actual personal key keeper '+side;g.position.copy(mount).add(V(0,0,.052/S.z));g.scale.set(1/S.x,1/S.y,1/S.z);chest.add(g);
 const mat=new T.MeshStandardMaterial({name:'key keeper dark woven canvas',color:0x39464a,roughness:.91,metalness:0}),
 seam=new T.MeshStandardMaterial({name:'key keeper heather woven webbing',color:0x687074,roughness:.93}),
 steel=new T.MeshStandardMaterial({name:'actual keeper captive brushed steel pin',color:0x81918d,roughness:.48,metalness:.75}),
 liner=new T.MeshStandardMaterial({name:'key keeper dense lining',color:0x2c3637,roughness:.88});
 const mesh=(geo,m,p,n,parent=g)=>{const o=new T.Mesh(geo,m);o.name=n;o.position.copy(V(...p));o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const box=(d,p,m,n,parent=g)=>mesh(new T.BoxGeometry(...d),m,p,n,parent);
 // Open hollow bottomed scabbard: it is not a filled decorative box.
 const backing=box([.088,.151,.009],[0,-.045,-.047],mat,'actual woven keeper backplate contacting jacket');
 for(const x of [-.039,.039])box([.010,.151,.014],[x,-.044,-.044],seam,'actual stitched keeper edge');
 const walls=[box([.006,.058,.027],[-.038,-.079,-.001],mat,'actual left textile sheath wall'),box([.006,.058,.027],[.038,-.079,-.001],mat,'actual right textile sheath wall'),
  box([.070,.058,.005],[0,-.079,-.013],liner,'actual rear textile sheath wall'),box([.070,.058,.005],[0,-.079,.013],mat,'actual front textile sheath wall'),
  box([.082,.006,.030],[0,-.111,-.001],liner,'actual closed keeper fabric bottom')];
 // Actual ring lock. Spring pin advances through the key hole, then its
 // distal bar turns outside the key face so the ring cannot slide back off.
 // Four real transfer webs carry the scabbard to the jacket backing.
 for(const x of [-.034,.034])for(const y of [-.057,-.098])box([.007,.011,.032],[x,y,-.029],seam,'actual keeper support web');
 const bed=mesh(new T.LatheGeometry([[.0035,-.010],[.010,-.010],[.010,.010],[.0035,.010],[.0035,-.010]].map(p=>new T.Vector2(...p)),20),steel,[0,0,-.017],'actual open-bore spring pin bearing');
 bed.rotation.x=Math.PI/2;for(const x of [-.010,.010])box([.007,.020,.024],[x,0,-.032],steel,'actual pin bearing mount web');
 const slide=new T.Group();slide.name='actual captive pin travel';g.add(slide);
 const pin=mesh(new T.CylinderGeometry(.003,.003,.032,16),steel,[0,0,-.016],'actual 6mm pin',slide);pin.rotation.x=Math.PI/2;
 const pivot=new T.Group();pivot.name='actual distal keeper toggle pivot';slide.add(pivot);
 const bar=mesh(new T.CylinderGeometry(.002,.002,.024,16),steel,[0,0,0],'actual 24mm retaining toggle',pivot);
 let progress=0,occupied=null,boundKey=null,resting=false;const seatCache=new WeakMap();
 function pose(q){q=Math.max(0,Math.min(1,q));const travel=Math.min(1,q/.68),turn=Math.max(0,(q-.68)/.32);slide.position.z=-.017+.035*travel; pivot.rotation.x=Math.PI/2*(1-turn);g.updateWorldMatrix(true,true);progress=q;return q;}
 pose(0);
 function seat(key){if(!key?.isObject3D)return null;const blade=key.getObjectByName('Key.unique_cut_alloy'),ring=key.getObjectByName('key.grip');if(!blade?.isMesh||!ring)return null;
  g.updateWorldMatrix(true,true);key.updateWorldMatrix(true,true);const Q=g.getWorldQuaternion(new T.Quaternion()),K=key.getWorldQuaternion(new T.Quaternion()),r=g.worldToLocal(ring.getWorldPosition(V())),scale=key.getWorldScale(V());const mat=g.matrixWorld.clone().invert().multiply(blade.matrixWorld),a=blade.geometry.attributes.position,gs=g.getWorldScale(V());
  // Once securely carried, the same meter-rigid key and keeper translate
  // and rotate together. The expensive bore rays are geometrically
  // invariant only when the exact native relative matrices, ring location,
  // local geometry version and physical scales are unchanged.
  const angle=K.angleTo(Q),meterRigid=gs.distanceTo(V(1,1,1))<.0001&&scale.distanceTo(V(1,1,1))<.0001,cache=seatCache.get(key);
  if(meterRigid&&cache&&cache.blade===blade&&cache.geo===blade.geometry&&a.version===cache.version&&r.distanceTo(cache.r)<1e-8&&Math.abs(angle-cache.angle)<1e-8&&mat.elements.every((v,i)=>Math.abs(v-cache.m[i])<1e-8))return cache.result;
  let minY=Infinity,out=0,inside=0;
  for(let i=0;i<a.count;i++){const p=V().fromBufferAttribute(a,i).applyMatrix4(mat);minY=Math.min(minY,p.y);if(p.y<-.036){inside++;if(Math.abs(p.x)>.034||p.z<-.010||p.z>.010||p.y<-.1085)out++;}}
  // Ray through the actual alloy ring bore; surrounding annulus must exist.
  const testRay=new T.Raycaster(),D=V(0,0,1).transformDirection(g.matrixWorld);let boreHits=0,annulusHits=0;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;for(const [r,ann] of [[.0036,false],[.012,true]]){const O=g.localToWorld(V(r*Math.cos(a),r*Math.sin(a),-.012));testRay.set(O,D);testRay.near=.000001;testRay.far=.030;const h=testRay.intersectObject(blade,false).length>0;if(h&&ann)annulusHits++;if(h&&!ann)boreHits++;}}
  const result=Object.freeze({ok:r.length()<.0015&&angle<.018&&scale.distanceTo(V(1,1,1))<.001&&inside>0&&out===0&&minY>=-.1085&&minY<=-.105&&boreHits===0&&annulusHits>=10,ringError:r.length(),angle,minY,inside,out,boreHits,annulusHits,actualSlotUUID:g.uuid,alloyUUID:blade.uuid});
  if(meterRigid)seatCache.set(key,{blade,geo:blade.geometry,version:a.version,r:r.clone(),angle,m:mat.elements.slice(),result});
  return result;
 }
 function alignPose(key){const q=g.getWorldQuaternion(new T.Quaternion()),r=key.getObjectByName('key.grip');if(!r)return null;const point=g.getWorldPosition(V()),p=point.clone().sub(r.position.clone().applyQuaternion(q));return{position:p,quaternion:q,ring:point};}
 function lockStep(key,q){if(!Number.isFinite(q)||q<0||q>1)return false;const w=seat(key);if(!w?.ok||occupied&&occupied!==key||boundKey&&boundKey!==key||q<progress-1e-8||q-progress>.10)return false;if(q>1e-8)boundKey=key;pose(q);return true;}
 function closeWitness(key){const w=seat(key);return {ok:boundKey===key&&progress>=1-1e-8&&!!w?.ok&&pivot.rotation.x<.001&&slide.position.z>.017,actual:true,slotUUID:g.uuid,pinUUID:pin.uuid,toggleUUID:bar.uuid,closed:progress>=1-1e-8,seat:w};}
 // Occupancy and ledger ownership are one synchronous transaction. A failed
 // physical reparent/witness must never reserve a sleeve or release its pin.
 function admit(key,commit){if(occupied||!closeWitness(key).ok||typeof commit!=='function')return false;occupied=key;let ok=false;try{ok=commit()===true;}catch{}if(!ok)occupied=null;return ok;}
 function unlockStep(key,q){if(!Number.isFinite(q)||q<0||q>1)return false;if(occupied!==key||boundKey!==key||q>progress+1e-8||progress-q>.10)return false;pose(q);return true;}
 // A closed-but-not-committed capture belongs to that exact ring. The same
 // holder may abort it in bounded reverse steps while retaining actual grip.
 function abortCaptureStep(key,q,physicalHand){if(!Number.isFinite(q)||q<0||q>1)return false;if(occupied||boundKey!==key||!seat(key)?.ok||typeof physicalHand!=='function'||physicalHand()!==true||q>progress+1e-8||progress-q>.10)return false;pose(q);if(progress<=1e-8)boundKey=null;return true;}
 // V45: the blade is first resting on the actual bottom with the
 // keeper open. Only then may the holding hand leave the ring. The
 // incomplete custody state is deliberately never accepted as inventory.
 function restWitness(key){const w=seat(key);return{ok:occupied===key&&boundKey===key&&resting&&w?.ok&&Math.abs(w.minY+.108)<=.00025,actual:true,slotUUID:g.uuid,seat:w};}
 function beginRest(key,commit){const w=seat(key);if(occupied||boundKey||progress>1e-8||!w?.ok||Math.abs(w.minY+.108)>.00025||typeof commit!=='function')return false;
  occupied=boundKey=key;resting=true;let ok=false;try{ok=commit()===true;}catch{}if(!ok){occupied=boundKey=null;resting=false;}return ok;}
 function beginUnseal(key,commit){if(occupied!==key||boundKey!==key||resting||!closeWitness(key).ok||typeof commit!=='function')return false;resting=true;let ok=false;try{ok=commit()===true;}catch{}if(!ok)resting=false;return ok;}
 function pinClear(key){
  if(!G.EP07KeyLimbV40)return false;const blade=key.getObjectByName('Key.unique_cut_alloy'),B=new T.Box3(V(-.10,-.13,-.10),V(.10,.12,.11)),test=G.EP07KeyLimbV40.create(T,{root:g,meshes:[pin,bar],clip:B,step:.015});
  const hits=test.test(blade).hits;if(hits.length)return false;
  const inv=g.matrixWorld.clone().invert();let clear=true;rig.traverseVisible(o=>{if(!clear||!o.isMesh||!o.geometry?.attributes?.position||!/palm|fingers|cuff|sleeve|forearm|arm/i.test(o.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(!o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(B))return;if(test.test(o).hits.length)clear=false;});return clear;
 }
 function restingStep(key,q){if(!Number.isFinite(q)||q<0||q>1||Math.abs(q-progress)>.010001||!restWitness(key).ok)return false;
  const before=progress;try{pose(q);if(restWitness(key).ok&&pinClear(key))return true;}catch{}pose(before);return false;}
 function finishRest(key,commit){if(!restWitness(key).ok||!closeWitness(key).ok||!pinClear(key)||typeof commit!=='function')return false;resting=false;let ok=false;try{ok=commit()===true;}catch{}if(!ok)resting=true;return ok;}
 function release(key,commit){if(occupied!==key||progress>1e-8||typeof commit!=='function')return false;let ok=false;try{ok=commit()===true;}catch{}if(ok){occupied=null;boundKey=null;resting=false;}return ok;}
 const api=Object.freeze({rig,group:g,backing,walls,seat,alignPose,lockStep,closeWitness,admit,unlockStep,abortCaptureStep,release,restWitness,beginRest,beginUnseal,restingStep,finishRest,pinClear,get resting(){return resting;},get pendingKey(){return occupied?null:boundKey;},get progress(){return progress;},get occupied(){return occupied;},physicallyCertified:false});record.set(side,api);return api;
}
G.EP07NativeKeyKeeperV44={install};if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeKeyKeeperV44;
})(typeof window!=='undefined'?window:globalThis);
